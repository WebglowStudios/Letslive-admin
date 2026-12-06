"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Filter, Eye, FileText, AlertTriangle, Plus } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { MicroTestingBanner } from "@/components/micro-bookings/MicroTestingBanner";
import { MicroVoucherModal, ServiceIcon } from "@/components/micro-bookings/MicroVoucherModal";
import {
  MicroBookingRecord,
  SERVICE_CONFIG,
  computeMicroFinancials,
  getServicesList,
  getTravellersList,
  loadPreviewMicroBookings,
  resetPreviewMicroBookings,
} from "@/components/micro-bookings/mockData";

const OP_STATUS_BADGE: Record<string, string> = {
  draft: "bg-slate-100 text-slate-600",
  confirmed: "bg-cyan-100 text-cyan-700",
  "voucher-issued": "bg-teal-100 text-teal-700",
  "in-progress": "bg-amber-100 text-amber-700",
  completed: "bg-emerald-100 text-emerald-700",
};

export default function MicroOpsPage() {
  const [bookings, setBookings] = useState<MicroBookingRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [pendingOnly, setPendingOnly] = useState(false);
  const [financePendingOnly, setFinancePendingOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [voucherTarget, setVoucherTarget] = useState<MicroBookingRecord | null>(null);

  useEffect(() => {
    setBookings(loadPreviewMicroBookings());
  }, []);

  const filtered = bookings.filter((b) => {
    const fin = computeMicroFinancials(b);
    if (statusFilter !== "all" && b.status !== statusFilter) return false;
    if (pendingOnly && fin.pending <= 0) return false;
    if (financePendingOnly && !fin.hasPendingApproval) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const hay = `${b.id} ${b.title} ${b.guestName} ${b.vendorName} ${fin.primaryRef}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const pendingApprovalsCount = bookings.filter((b) => computeMicroFinancials(b).hasPendingApproval).length;
  const pendingReceivableCount = bookings.filter((b) => computeMicroFinancials(b).pending > 0).length;

  return (
    <div className="space-y-6">
      <MicroTestingBanner
        onResetPreview={() => {
          setBookings(resetPreviewMicroBookings());
        }}
      />

      {/* Filter Bar matching /operations */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 flex-1 max-w-sm focus-within:ring-2 focus-within:ring-cyan-500/20 focus-within:border-cyan-500">
            <Search size={16} className="text-slate-400 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Micro Op ID, guest, vendor, PNR..."
              className="bg-transparent border-none outline-none text-sm w-full text-slate-800 placeholder:text-slate-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPendingOnly((p) => !p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                pendingOnly
                  ? "bg-amber-100 text-amber-800 border-amber-300"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              Pending Customer Payment ({pendingReceivableCount})
            </button>
            <button
              type="button"
              onClick={() => setFinancePendingOnly((p) => !p)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                financePendingOnly
                  ? "bg-orange-100 text-orange-800 border-orange-300"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <AlertTriangle size={13} />
              Finance Approval Queue ({pendingApprovalsCount})
            </button>
            <Link
              href="/micro-bookings/new"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-cyan-600 text-white rounded-lg text-xs font-semibold hover:bg-cyan-700"
            >
              <Plus size={14} /> New Micro Op
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Filter size={14} className="text-slate-400" />
          {["all", "draft", "confirmed", "voucher-issued", "in-progress", "completed"].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                statusFilter === s
                  ? "bg-cyan-600 text-white"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {s === "all" ? "All" : s.replace("-", " ")}
            </button>
          ))}
        </div>
      </div>

      {/* Ops Table mirroring /operations/page.tsx */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider bg-slate-50">
                <th className="px-5 py-3">Micro Op</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Service &amp; Vendor</th>
                <th className="px-5 py-3">Service Date</th>
                <th className="px-5 py-3">Assignee</th>
                <th className="px-5 py-3">Billed</th>
                <th className="px-5 py-3">Received</th>
                <th className="px-5 py-3">Pending</th>
                <th className="px-5 py-3">Vendor Cost</th>
                <th className="px-5 py-3">Profit</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={12} className="px-5 py-12 text-center text-sm text-slate-400">
                    No micro operations match the selected filters.
                  </td>
                </tr>
              ) : (
                filtered.map((b) => {
                  const services = getServicesList(b);
                  const travellers = getTravellersList(b);
                  const fin = computeMicroFinancials(b);
                  return (
                    <tr key={b.id} className="hover:bg-slate-50">
                      <td className="px-5 py-4">
                        <Link
                          href={`/micro-bookings/ops/${b.id}`}
                          className="text-sm font-bold text-cyan-700 hover:underline whitespace-nowrap"
                        >
                          {b.id}
                        </Link>
                        <p className="text-[10px] font-mono text-slate-400 mt-0.5">
                          {fin.isCombo ? `${services.length} services` : fin.primaryRef}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-slate-700 whitespace-nowrap">{b.guestName}</p>
                        <p className="text-[10px] text-slate-400">
                          {travellers.length} {travellers.length === 1 ? "Guest" : "Guests"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex flex-wrap items-center gap-1">
                          {fin.uniqueServiceTypes.map((st) => {
                            const sCfg = SERVICE_CONFIG[st];
                            return (
                              <span
                                key={st}
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border ${sCfg.badgeClass}`}
                              >
                                <ServiceIcon type={st} size={11} />
                                {sCfg.shortLabel}
                              </span>
                            );
                          })}
                        </div>
                        <p className="text-xs font-medium text-slate-700 max-w-[200px] truncate mt-1">
                          {b.title}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {fin.uniqueVendors.join(", ")}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-500 whitespace-nowrap">
                        {formatDate(b.serviceDate)}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex flex-col gap-1 text-xs">
                          <div className="flex items-center gap-1.5 whitespace-nowrap">
                            <span className="text-[9px] font-bold text-indigo-400 uppercase">Sale</span>
                            <span className="font-medium text-slate-700">{b.salesperson}</span>
                          </div>
                          <div className="flex items-center gap-1.5 whitespace-nowrap">
                            <span className="text-[9px] font-bold text-cyan-500 uppercase">Ops</span>
                            <span className="font-medium text-slate-700">{b.opsAssignee}</span>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-sm font-semibold text-slate-700 whitespace-nowrap">
                        {formatCurrency(fin.sellingTotal)}
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        {fin.paid > 0 ? (
                          <span className="text-sm font-bold text-emerald-600">{formatCurrency(fin.paid)}</span>
                        ) : (
                          <span className="text-sm text-slate-400">—</span>
                        )}
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        {fin.pending > 0 ? (
                          <span className="text-sm font-bold text-amber-600">{formatCurrency(fin.pending)}</span>
                        ) : (
                          <span className="text-sm font-medium text-emerald-600">All Paid</span>
                        )}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600 whitespace-nowrap">
                        {formatCurrency(fin.vendorCostTotal)}
                        {fin.vendorPaidTotal < fin.vendorCostTotal && (
                          <p className="text-[10px] text-amber-600 font-semibold">
                            Due: {formatCurrency(fin.vendorCostTotal - fin.vendorPaidTotal)}
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        <div
                          className="text-sm font-bold"
                          style={{ color: fin.profit >= 0 ? "#10b981" : "#ef4444" }}
                        >
                          {formatCurrency(fin.profit)}
                        </div>
                        <div className="text-[10px] text-slate-400">{fin.profitMargin}% margin</div>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold capitalize whitespace-nowrap ${
                            OP_STATUS_BADGE[b.status] || "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {b.status.replace("-", " ")}
                        </span>
                        {fin.hasPendingApproval && (
                          <p className="text-[10px] font-bold text-amber-700 mt-1 whitespace-nowrap">
                            Approve Payment
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1.5">
                          <Link
                            href={`/micro-bookings/ops/${b.id}`}
                            className="p-1.5 rounded-lg hover:bg-cyan-50 text-slate-400 hover:text-cyan-600 inline-flex"
                            title="Inspect Micro Op"
                          >
                            <Eye size={16} />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setVoucherTarget(b)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 inline-flex cursor-pointer"
                            title="Preview Voucher"
                          >
                            <FileText size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {voucherTarget && (
        <MicroVoucherModal booking={voucherTarget} onClose={() => setVoucherTarget(null)} />
      )}
    </div>
  );
}
