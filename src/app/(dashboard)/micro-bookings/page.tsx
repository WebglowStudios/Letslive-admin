"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import RoleGuard from "@/components/guards/RoleGuard";
import { useAuthStore } from "@/stores/authStore";
import { operationToMicroRecord } from "@/lib/microMapper";
import { buildMicroWhatsAppUrl } from "@/lib/clientPayLink";
import {
  AlertTriangle,
  Check,
  Download,
  Edit,
  Eye,
  Filter,
  Link2,
  Loader2,
  MessageCircle,
  Plus,
  Receipt,
  Search,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";

interface MicroOpItem {
  _id: string;
  operationId: string;
  operationCategory?: "package" | "micro";
  microServiceTypes?: string[];
  publicToken?: string;
  microMeta?: { bookingMode?: string; title?: string };
  customer?: { name?: string; email?: string; phone?: string; pax?: number; adults?: number; children?: number; infants?: number };
  customers?: { name?: string; email?: string; phone?: string; pax?: number; adults?: number; children?: number; infants?: number }[];
  destination: string;
  travelDates?: { start?: string; end?: string };
  sellingPrice: number;
  effectiveSelling?: number;
  totalReceived?: number;
  totalVendorCost: number;
  grossProfit: number;
  pendingPayment?: number;
  status: string;
  createdAt: string;
}

const SERVICE_FILTERS = [
  { id: "all", label: "All Services" },
  { id: "flight", label: "✈️ Flight" },
  { id: "hotel", label: "🏨 Hotel" },
  { id: "train", label: "🚂 Train" },
  { id: "activity", label: "🎯 Activity" },
  { id: "cab", label: "🚗 Cab / Ferry / Bus" },
  { id: "visa", label: "🛂 Visa" },
  { id: "insurance", label: "🛡️ Insurance" },
  { id: "other", label: "✨ Forex / eSIM / Other" },
  { id: "combo", label: "🔀 Combo" },
];

const STATUS_BADGE: Record<string, string> = {
  planning: "bg-indigo-100 text-indigo-700",
  booked: "bg-cyan-100 text-cyan-700",
  "vendor-confirmed": "bg-teal-100 text-teal-700",
  "ready-to-go": "bg-lime-100 text-lime-800",
  "in-progress": "bg-amber-100 text-amber-700",
  completed: "bg-emerald-100 text-emerald-700",
  cancelled: "bg-red-100 text-red-700",
};

export default function MicroBookingsListPage() {
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === "admin";

  const [items, setItems] = useState<MicroOpItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [serviceTypeFilter, setServiceTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<MicroOpItem | null>(null);
  const [deleteReason, setDeleteReason] = useState("");
  const [deleting, setDeleting] = useState(false);

  const getWebsiteBase = () => {
    const envUrl = process.env.NEXT_PUBLIC_FRONTEND_URL;
    if (envUrl && !envUrl.includes("localhost")) {
      return envUrl.replace(/\/$/, "");
    }
    return "https://letslivetours.com";
  };

  const fetchMicroBookings = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        category: "micro",
        includeQuotes: "true",
        limit: "100",
        sortBy: "created-desc",
      });
      if (serviceTypeFilter !== "all") params.set("serviceType", serviceTypeFilter);
      if (statusFilter !== "all") params.set("status", statusFilter);
      const res = await api.get(`/operations?${params}`);
      setItems(res?.data || []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [serviceTypeFilter, statusFilter]);

  useEffect(() => {
    fetchMicroBookings();
  }, [fetchMicroBookings]);

  function getClientLink(op: MicroOpItem) {
    return `${getWebsiteBase()}/micro-booking/${op._id}${op.publicToken ? `?token=${op.publicToken}` : ""}`;
  }

  function handleCopyLink(op: MicroOpItem) {
    const url = getClientLink(op);
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    setCopiedId(op._id);
    setTimeout(() => setCopiedId((prev) => (prev === op._id ? null : prev)), 1800);
  }

  async function handleDownloadPdf(op: MicroOpItem) {
    setDownloadingId(op._id);
    try {
      const res = await api.get(`/operations/${op._id}`);
      const d = res?.data;
      if (!d?.operation) throw new Error("Details not found");
      const rec = operationToMicroRecord({
        op: d.operation,
        transports: d.transports || [],
        accommodations: d.accommodations || [],
        activities: d.activities || [],
        customerPayments: d.customerPayments || [],
      });
      const isQuote = d.operation?.microMeta?.bookingMode === "quote" || d.operation?.status === "planning";
      if (isQuote) {
        const { generateMicroQuotationPdf } = await import("@/lib/generateMicroQuotationPdf");
        await generateMicroQuotationPdf(rec);
      } else {
        const { generateMicroVoucherPdf } = await import("@/lib/generateMicroVoucherPdf");
        await generateMicroVoucherPdf(rec);
      }
    } catch (err: any) {
      alert(err?.message || "Failed to generate PDF");
    } finally {
      setDownloadingId(null);
    }
  }

  async function executeDelete() {
    if (!deleteTarget || !deleteReason.trim()) return;
    setDeleting(true);
    try {
      await api.del(`/operations/${deleteTarget._id}`, {
        body: JSON.stringify({ reason: deleteReason.trim() }),
      });
      setDeleteTarget(null);
      setDeleteReason("");
      fetchMicroBookings();
    } catch (err: any) {
      alert(err?.message || "Failed to delete micro booking");
    } finally {
      setDeleting(false);
    }
  }

  const filtered = items.filter((op) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const guestName = op.customers?.[0]?.name || op.customer?.name || "";
    const guestPhone = op.customers?.[0]?.phone || op.customer?.phone || "";
    const title = op.microMeta?.title || op.destination || "";
    return (
      op.operationId.toLowerCase().includes(q) ||
      title.toLowerCase().includes(q) ||
      guestName.toLowerCase().includes(q) ||
      guestPhone.toLowerCase().includes(q) ||
      (op.microServiceTypes || []).some((s) => s.toLowerCase().includes(q))
    );
  });

  return (
    <RoleGuard permission="enquiries.view">
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <AlertTriangle size={18} className="text-red-600" />
                Delete {deleteTarget.operationId}
              </h3>
              <button onClick={() => setDeleteTarget(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              This will permanently remove this micro booking/quote and its associated services &amp; payment records.
            </p>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Reason for Deletion <span className="text-red-500">*</span>
              </label>
              <textarea
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                placeholder="e.g. Quote expired, customer cancelled, duplicate..."
                className="w-full text-xs border border-slate-200 rounded-lg p-2.5 outline-none focus:border-red-500 min-h-[80px]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-semibold hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={executeDelete}
                disabled={deleting || !deleteReason.trim()}
                className="px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-6">
        {/* Header (matches Packages & Custom Itineraries) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-slate-800">Micro Bookings</h1>
            <p className="text-xs text-slate-400">
              Standalone Flight, Hotel, Train, Activity, Cab &amp; Combo quotations and confirmed bookings
            </p>
          </div>
          <Link
            href="/micro-bookings/new"
            className="flex items-center gap-2 px-4 py-2.5 bg-cyan-600 text-white rounded-lg text-sm font-semibold hover:bg-cyan-700 transition-colors"
          >
            <Plus size={16} /> New Micro Booking
          </Link>
        </div>

        {/* Search & Filters */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 flex-1 min-w-[240px] max-w-sm">
              <Search size={16} className="text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search MB ref, client, title, service..."
                className="bg-transparent border-none outline-none text-sm w-full"
              />
              {search && (
                <button onClick={() => setSearch("")} className="text-slate-400 hover:text-slate-600">
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <Filter size={14} className="text-slate-400 mr-1" />
              {SERVICE_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setServiceTypeFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    serviceTypeFilter === f.id
                      ? "bg-indigo-600 text-white"
                      : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: "all", label: "All Statuses" },
              { id: "planning", label: "Quote / Planning" },
              { id: "booked", label: "Booked" },
              { id: "vendor-confirmed", label: "Confirmed" },
              { id: "ready-to-go", label: "Ready To Go" },
              { id: "in-progress", label: "In Progress" },
              { id: "completed", label: "Completed" },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                  statusFilter === st.id
                    ? "bg-cyan-600 text-white"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* Table (matches Packages / Custom Itineraries table) */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider bg-slate-50">
                  <th className="px-4 py-3 whitespace-nowrap">Ref ID</th>
                  <th className="px-4 py-3 min-w-[210px]">Title &amp; Services</th>
                  <th className="px-4 py-3 min-w-[200px] whitespace-nowrap">Client</th>
                  <th className="px-4 py-3 whitespace-nowrap">Travel Date</th>
                  <th className="px-4 py-3 whitespace-nowrap">Billed / Profit</th>
                  <th className="px-4 py-3 whitespace-nowrap">Status</th>
                  <th className="px-4 py-3 whitespace-nowrap">Created</th>
                  <th className="px-4 py-3 whitespace-nowrap">Quick Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-5 py-12 text-center text-sm text-slate-400">
                      Loading micro bookings...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-5 py-12 text-center text-sm text-slate-400">
                      No micro bookings found. Click &ldquo;+ New Micro Booking&rdquo; to create one.
                    </td>
                  </tr>
                ) : (
                  filtered.map((op) => {
                    const title = op.microMeta?.title || op.destination || op.operationId;
                    const guest = op.customers?.[0] || op.customer || {};
                    const isQuote = op.microMeta?.bookingMode === "quote" || op.status === "planning";
                    const billed = op.effectiveSelling ?? op.sellingPrice ?? 0;
                    const profit = billed - (op.totalVendorCost || 0);
                    return (
                      <tr key={op._id} className="hover:bg-slate-50">
                        <td className="px-4 py-4 whitespace-nowrap">
                          <Link
                            href={isQuote ? `/micro-bookings/${op._id}/edit` : `/operations/${op._id}`}
                            className="font-mono text-sm font-bold text-cyan-700 hover:underline"
                            title={isQuote ? "Edit Micro Quotation" : "Open Post-Sales Ops"}
                          >
                            {op.operationId}
                          </Link>
                          <div className="mt-0.5">
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${
                                isQuote
                                  ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                                  : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              }`}
                            >
                              {isQuote ? "Quotation" : "Booking"}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-4 min-w-[210px]">
                          <p className="text-sm font-medium text-slate-800 max-w-[240px] truncate" title={title}>
                            {title}
                          </p>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {(op.microServiceTypes || []).map((svc) => (
                              <span
                                key={svc}
                                className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-600"
                              >
                                {svc}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-4 min-w-[200px]">
                          <p className="text-sm font-semibold text-slate-800 whitespace-nowrap">{guest.name || "—"}</p>
                          <p className="text-xs text-slate-500 whitespace-nowrap mt-0.5">
                            {guest.phone || guest.email || "—"} ·{" "}
                            {guest.adults
                              ? `${guest.adults} Adult${guest.adults > 1 ? "s" : ""}${guest.children ? `, ${guest.children} Child` : ""}${guest.infants ? `, ${guest.infants} Infant` : ""}`
                              : `${guest.pax || 1} pax`}
                          </p>
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-600 whitespace-nowrap">
                          {op.travelDates?.start ? formatDate(op.travelDates.start) : "—"}
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <p className="text-sm font-semibold text-slate-800">{formatCurrency(billed)}</p>
                          <p className={`text-xs font-medium ${profit >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                            Profit: {formatCurrency(profit)}
                          </p>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold capitalize whitespace-nowrap ${
                              STATUS_BADGE[op.status] || "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {op.status.replace(/-/g, " ")}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-xs text-slate-500 whitespace-nowrap">
                          {formatDate(op.createdAt)}
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <a
                              href={getClientLink(op)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-lg hover:bg-emerald-50 text-slate-400 hover:text-emerald-600"
                              title="View customer link"
                            >
                              <Eye size={16} />
                            </a>
                            <button
                              type="button"
                              onClick={() => handleCopyLink(op)}
                              className="p-1.5 rounded-lg hover:bg-amber-50 text-slate-400 hover:text-amber-600"
                              title={copiedId === op._id ? "Copied!" : "Copy customer quote/pay link"}
                            >
                              {copiedId === op._id ? <Check size={16} className="text-emerald-600" /> : <Link2 size={16} />}
                            </button>
                            <a
                              href={buildMicroWhatsAppUrl({
                                customerName: guest.name,
                                phone: guest.phone,
                                title: op.microMeta?.title || op.destination,
                                operationCode: op.operationId,
                                amount: billed,
                                url: getClientLink(op),
                                isQuote,
                              })}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-lg hover:bg-green-50 text-slate-400 hover:text-green-600"
                              title="Send quote / payment link on WhatsApp"
                            >
                              <MessageCircle size={16} />
                            </a>
                            <button
                              type="button"
                              disabled={downloadingId === op._id}
                              onClick={() => handleDownloadPdf(op)}
                              className="p-1.5 rounded-lg hover:bg-cyan-50 text-slate-400 hover:text-cyan-600 disabled:opacity-50"
                              title={isQuote ? "Download Quotation PDF" : "Download Voucher PDF"}
                            >
                              {downloadingId === op._id ? (
                                <Loader2 size={16} className="animate-spin text-cyan-600" />
                              ) : (
                                <Download size={16} />
                              )}
                            </button>
                            <Link
                              href={`/micro-bookings/${op._id}/edit`}
                              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-cyan-600"
                              title={isQuote ? "Edit Micro Quote" : "Edit Micro Booking"}
                            >
                              <Edit size={16} />
                            </Link>
                            {!isQuote && (
                              <>
                                <Link
                                  href={`/operations/${op._id}?tab=invoice`}
                                  className="p-1.5 rounded-lg hover:bg-emerald-50 text-slate-400 hover:text-emerald-700"
                                  title="Tax Invoice (GST)"
                                >
                                  <Receipt size={16} />
                                </Link>
                                <Link
                                  href={`/operations/${op._id}`}
                                  className="p-1.5 rounded-lg hover:bg-indigo-50 text-slate-400 hover:text-indigo-600"
                                  title="Open Post-Sales Ops & P&L"
                                >
                                  <TrendingUp size={16} />
                                </Link>
                              </>
                            )}
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => {
                                  setDeleteTarget(op);
                                  setDeleteReason("");
                                }}
                                className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600"
                                title="Delete"
                              >
                                <Trash2 size={16} />
                              </button>
                            )}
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
      </div>
    </RoleGuard>
  );
}
