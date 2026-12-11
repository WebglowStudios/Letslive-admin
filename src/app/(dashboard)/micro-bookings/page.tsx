"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Filter, Plus, Eye, FileText, Globe, TrendingUp, Receipt } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { MicroTestingBanner } from "@/components/micro-bookings/MicroTestingBanner";
import { AirlineLogoBadge } from "@/components/micro-bookings/airlineLogos";
import { MicroVoucherModal, ServiceIcon } from "@/components/micro-bookings/MicroVoucherModal";
import {
  MicroBookingRecord,
  MicroServiceType,
  SERVICE_CONFIG,
  computeMicroFinancials,
  getServicesList,
  getTravellersList,
  loadPreviewMicroBookings,
  resetPreviewMicroBookings,
} from "@/components/micro-bookings/mockData";

const STATUS_BADGE: Record<string, string> = {
  quote: "bg-indigo-100 text-indigo-800",
  draft: "bg-slate-100 text-slate-700",
  confirmed: "bg-cyan-100 text-cyan-700",
  "voucher-issued": "bg-emerald-100 text-emerald-700",
  "in-progress": "bg-amber-100 text-amber-700",
  completed: "bg-teal-100 text-teal-700",
};

export default function MicroBookingsPage() {
  const [bookings, setBookings] = useState<MicroBookingRecord[]>([]);
  const [serviceFilter, setServiceFilter] = useState<"all" | MicroServiceType>("all");
  const [paymentFilter, setPaymentFilter] = useState<"all" | "paid" | "partial" | "pending">("all");
  const [search, setSearch] = useState("");
  const [modalState, setModalState] = useState<{
    booking: MicroBookingRecord;
    mode: "voucher" | "invoice" | "quote" | "client";
  } | null>(null);

  useEffect(() => {
    setBookings(loadPreviewMicroBookings());
  }, []);

  const filtered = bookings.filter((b) => {
    const services = getServicesList(b);
    const travellers = getTravellersList(b);
    if (serviceFilter !== "all" && !services.some((s) => s.serviceType === serviceFilter)) {
      return false;
    }
    const fin = computeMicroFinancials(b);
    if (paymentFilter !== "all" && fin.paymentState !== paymentFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const hay = `${b.id} ${b.title} ${b.guestName} ${b.guestPhone} ${b.vendorName} ${travellers.map((t) => t.name).join(" ")} ${JSON.stringify(services)}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const totalSelling = bookings.reduce((s, b) => s + computeMicroFinancials(b).sellingTotal, 0);
  const totalProfit = bookings.reduce((s, b) => s + computeMicroFinancials(b).profit, 0);
  const totalCollected = bookings.reduce((s, b) => s + computeMicroFinancials(b).paid, 0);

  return (
    <div className="space-y-6">
      <MicroTestingBanner
        onResetPreview={() => {
          setBookings(resetPreviewMicroBookings());
        }}
      />

      {/* Summary Cards matching admin tonality */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs font-medium text-slate-500">Micro Bookings (Sample)</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{bookings.length}</p>
          <p className="text-xs text-slate-400 mt-0.5">5 standalone verticals covered</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs font-medium text-slate-500">Total Billed</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{formatCurrency(totalSelling)}</p>
          <p className="text-xs text-emerald-600 font-semibold mt-0.5">
            {formatCurrency(totalCollected)} collected
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs font-medium text-slate-500">Pending Receivables</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">
            {formatCurrency(Math.max(0, totalSelling - totalCollected))}
          </p>
          <p className="text-xs text-slate-400 mt-0.5">Collectible via Razorpay link</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs font-medium text-slate-500">Estimated Gross Profit</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{formatCurrency(totalProfit)}</p>
          <p className="text-xs text-slate-400 mt-0.5">
            {totalSelling > 0 ? Math.round((totalProfit / totalSelling) * 100) : 0}% avg margin
          </p>
        </div>
      </div>

      {/* Filters & Search matching /bookings */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 flex-1 max-w-sm focus-within:ring-2 focus-within:ring-cyan-500/20 focus-within:border-cyan-500 transition-all">
            <Search size={16} className="text-slate-400 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, guest, PNR, hotel, ticket..."
              className="bg-transparent border-none outline-none text-sm w-full text-slate-800 placeholder:text-slate-400"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="text-xs text-slate-400 hover:text-slate-600 px-1"
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value as any)}
              className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-cyan-500/20 cursor-pointer"
            >
              <option value="all">All Payment Statuses</option>
              <option value="paid">Paid</option>
              <option value="partial">Partial</option>
              <option value="pending">Pending</option>
            </select>

            <Link
              href="/micro-bookings/ops"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <TrendingUp size={14} className="text-cyan-600" />
              Micro Ops &amp; P&amp;L
            </Link>

            <Link
              href="/micro-bookings/new"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-cyan-600 text-white rounded-lg text-xs sm:text-sm font-semibold hover:bg-cyan-700 transition-colors"
            >
              <Plus size={16} />
              New Micro Booking
            </Link>
          </div>
        </div>

        {/* Service Vertical Filter Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-slate-400 mr-1">
            <Filter size={14} />
            <span className="font-medium">Service:</span>
          </div>
          {(["all", "flight", "hotel", "activity", "train", "cab"] as const).map((type) => {
            const active = serviceFilter === type;
            const label = type === "all" ? "All Services" : SERVICE_CONFIG[type].label;
            const count =
              type === "all"
                ? bookings.length
                : bookings.filter((b) => getServicesList(b).some((s) => s.serviceType === type)).length;
            return (
              <button
                key={type}
                type="button"
                onClick={() => setServiceFilter(type)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${active
                  ? "bg-cyan-600 text-white shadow-sm"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
              >
                {type !== "all" && <ServiceIcon type={type} size={13} />}
                <span>{label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] ${active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                    }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Table matching /bookings */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider bg-slate-50 whitespace-nowrap">
                <th className="px-4 py-3">Booking &amp; Guest</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Service Date</th>
                <th className="px-4 py-3">Amount &amp; Profit</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-sm text-slate-400">
                    No micro bookings match the selected filters.
                  </td>
                </tr>
              ) : (
                filtered.map((b) => {
                  const services = getServicesList(b);
                  const travellers = getTravellersList(b);
                  const fin = computeMicroFinancials(b);
                  const cfg = SERVICE_CONFIG[b.serviceType];
                  const primaryFlight = services.find((s) => s.serviceType === "flight");
                  return (
                    <tr key={b.id} className="hover:bg-slate-50 align-top">
                      <td className="px-4 py-4 min-w-[230px]">
                        <p className="text-sm font-semibold text-slate-800 whitespace-nowrap">{b.guestName}</p>
                        <p className="text-xs text-slate-400 whitespace-nowrap mt-0.5">
                          {b.guestPhone} · {travellers.length} {travellers.length === 1 ? "Guest" : "Guests"}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                          <span className="text-[10px] font-mono text-cyan-700 bg-cyan-50 border border-cyan-200 px-1.5 py-0.5 rounded font-bold whitespace-nowrap">
                            #{b.id}
                          </span>
                          {fin.isCombo && (
                            <span className="text-[10px] font-bold text-purple-800 bg-purple-50 border border-purple-200 px-1.5 py-0.5 rounded whitespace-nowrap">
                              COMBO ({services.length})
                            </span>
                          )}
                          <span className="text-[10px] font-bold text-white bg-amber-500 px-1.5 py-0.5 rounded uppercase tracking-wider whitespace-nowrap">
                            TEST
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-4 min-w-[240px]">
                        <div className="flex flex-wrap gap-1">
                          {fin.uniqueServiceTypes.map((st) => {
                            const sCfg = SERVICE_CONFIG[st];
                            return (
                              <span
                                key={st}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border ${sCfg.badgeClass}`}
                              >
                                <ServiceIcon type={st} size={11} />
                                {sCfg.shortLabel}
                              </span>
                            );
                          })}
                        </div>
                        <div className="flex items-center gap-2.5 mt-1.5">
                          {primaryFlight && (
                            <AirlineLogoBadge
                              airline={primaryFlight.details?.airline}
                              flightNumber={primaryFlight.details?.flightNumber}
                              size="md"
                            />
                          )}
                          <p className="text-sm font-medium text-slate-700 max-w-[240px] truncate" title={b.title}>
                            {b.title}
                          </p>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Vendors: {fin.uniqueVendors.join(", ")}
                        </p>
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap">
                        <p className="text-xs font-mono font-bold text-slate-700">{fin.primaryRef}</p>
                        <p className="text-[10px] text-slate-400">
                          {fin.isCombo ? `${services.length} Service Refs` : cfg.refLabel}
                        </p>
                      </td>

                      <td className="px-4 py-4 text-sm text-slate-600 whitespace-nowrap">
                        {formatDate(b.serviceDate)}
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap">
                        <p className="text-sm font-bold text-slate-800">{formatCurrency(fin.sellingTotal)}</p>
                        <p className="text-[11px] font-semibold text-emerald-600">
                          +{formatCurrency(fin.profit)} ({fin.profitMargin}%)
                        </p>
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-1 rounded-md text-[10px] font-semibold tracking-wide uppercase whitespace-nowrap ${STATUS_BADGE[b.status] || "bg-slate-100 text-slate-700"
                            }`}
                        >
                          {b.status.replace("-", " ")}
                        </span>
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold capitalize whitespace-nowrap ${fin.paymentState === "paid"
                            ? "bg-emerald-100 text-emerald-700"
                            : fin.paymentState === "partial"
                              ? "bg-blue-100 text-blue-700"
                              : "bg-amber-100 text-amber-700"
                            }`}
                        >
                          {fin.paymentState}
                        </span>
                        {fin.hasPendingApproval && (
                          <p className="text-[10px] font-semibold text-amber-700 mt-1">
                            Finance approval pending
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1.5">
                          <Link
                            href={`/micro-bookings/ops/${b.id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-50 text-cyan-700 hover:bg-cyan-100 text-xs font-semibold transition-colors"
                            title="Open Micro Ops Workspace"
                          >
                            <Eye size={13} />
                            Ops
                          </Link>
                          <button
                            type="button"
                            onClick={() => setModalState({ booking: b, mode: "quote" })}
                            className="p-1.5 rounded-lg hover:bg-indigo-50 text-slate-500 hover:text-indigo-700 transition-colors cursor-pointer"
                            title="Preview Quotation / Query PDF"
                          >
                            <TrendingUp size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setModalState({ booking: b, mode: "invoice" })}
                            className="p-1.5 rounded-lg hover:bg-emerald-50 text-slate-500 hover:text-emerald-700 transition-colors cursor-pointer"
                            title="Preview GST Tax Invoice / Bill"
                          >
                            <Receipt size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setModalState({ booking: b, mode: "voucher" })}
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-cyan-700 transition-colors cursor-pointer"
                            title="Preview Branded PDF Voucher"
                          >
                            <FileText size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setModalState({ booking: b, mode: "client" })}
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-emerald-700 transition-colors cursor-pointer"
                            title="Preview Client Booking Page"
                          >
                            <Globe size={15} />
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

      {modalState && (
        <MicroVoucherModal
          booking={modalState.booking}
          initialMode={modalState.mode}
          onClose={() => setModalState(null)}
        />
      )}
    </div>
  );
}
