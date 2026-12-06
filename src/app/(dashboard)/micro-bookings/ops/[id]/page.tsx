"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  User,
  FileText,
  Smartphone,
  CreditCard,
  CheckCircle2,
  Download,
  Printer,
  Copy,
  Check,
  Building2,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { MicroTestingBanner } from "@/components/micro-bookings/MicroTestingBanner";
import { generateMicroVoucherPdf } from "@/lib/generateMicroVoucherPdf";
import {
  MicroClientMobileCard,
  MicroVoucherPreviewCard,
  ServiceIcon,
} from "@/components/micro-bookings/MicroVoucherModal";
import {
  MicroBookingRecord,
  MicroBookingStatus,
  SERVICE_CONFIG,
  computeMicroFinancials,
  loadPreviewMicroBookings,
  savePreviewMicroBookings,
} from "@/components/micro-bookings/mockData";

type TabId = "overview" | "payments" | "vendor" | "voucher" | "client";

export default function MicroOpDetailPage() {
  const params = useParams();
  const id = String(params?.id || "");

  const [allBookings, setAllBookings] = useState<MicroBookingRecord[]>([]);
  const [tab, setTab] = useState<TabId>("overview");
  const [copiedLink, setCopiedLink] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    setAllBookings(loadPreviewMicroBookings());
  }, []);

  const booking = allBookings.find((b) => b.id === id) || allBookings[0];

  function updateBooking(updater: (prev: MicroBookingRecord) => MicroBookingRecord) {
    setAllBookings((prevList) => {
      const next = prevList.map((item) => (item.id === booking?.id ? updater(item) : item));
      savePreviewMicroBookings(next);
      return next;
    });
  }

  if (!booking) {
    return (
      <div className="space-y-6">
        <MicroTestingBanner />
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Loading preview record...
        </div>
      </div>
    );
  }

  const cfg = SERVICE_CONFIG[booking.serviceType];
  const fin = computeMicroFinancials(booking);

  function handleRecordBalancePayment() {
    if (fin.pending <= 0) return;
    const payAmt = fin.pending;
    updateBooking((prev) => ({
      ...prev,
      status: "in-progress",
      customerPayments: [
        ...prev.customerPayments,
        {
          id: `CP-${Date.now()}`,
          milestone: "Balance Collection (Preview)",
          amount: payAmt,
          paidAmount: payAmt,
          mode: "UPI / QR",
          transactionId: `UPI-${Math.floor(100000000 + Math.random() * 900000000)}`,
          financeStatus: "pending_approval",
          date: new Date().toISOString().split("T")[0],
        },
      ],
    }));
  }

  function handleApproveFinance(cpId: string) {
    updateBooking((prev) => ({
      ...prev,
      status: "voucher-issued",
      customerPayments: prev.customerPayments.map((cp) =>
        cp.id === cpId ? { ...cp, financeStatus: "approved" } : cp
      ),
    }));
  }

  function handleSettleVendor() {
    updateBooking((prev) => ({
      ...prev,
      vendorPaid: prev.vendorCost,
    }));
  }

  function handleCopyPaymentLink() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(booking.paymentLink).catch(() => {});
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  }

  return (
    <div className="space-y-6">
      <MicroTestingBanner />

      {/* Header matching /operations/[id] */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/micro-bookings/ops"
            className="p-2 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold text-slate-800">{booking.id}</h1>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold border ${cfg.badgeClass}`}
              >
                <ServiceIcon type={booking.serviceType} size={12} />
                {cfg.label}
              </span>
              <span className="text-xs font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                {fin.primaryRef}
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-0.5">{booking.title}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={booking.status}
            onChange={(e) =>
              updateBooking((prev) => ({ ...prev, status: e.target.value as MicroBookingStatus }))
            }
            className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-cyan-500"
          >
            <option value="draft">Draft</option>
            <option value="confirmed">Confirmed</option>
            <option value="voucher-issued">Voucher Issued</option>
            <option value="in-progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>

          <button
            type="button"
            onClick={() => setTab("voucher")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-cyan-600 text-white rounded-lg text-xs font-semibold hover:bg-cyan-700 cursor-pointer"
          >
            <FileText size={14} /> PDF Voucher
          </button>

          <button
            type="button"
            onClick={() => setTab("client")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-50 cursor-pointer"
          >
            <Smartphone size={14} className="text-emerald-600" /> Client Link
          </button>
        </div>
      </div>

      {/* 3 Summary Cards matching /operations/[id] lines 2200-2275 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Card 1: Guest & Service */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Guest &amp; Service
          </p>
          <p className="text-base font-bold text-slate-800">{booking.guestName}</p>
          <p className="text-xs text-slate-500">
            {booking.guestPhone} {booking.guestEmail ? `· ${booking.guestEmail}` : ""}
          </p>
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>Service Date: <strong>{formatDate(booking.serviceDate)}</strong></span>
            <span>Guests: <strong>{booking.pax} Pax</strong></span>
          </div>
        </div>

        {/* Card 2: Assignment */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <User size={12} /> Assignment
          </p>
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 font-semibold uppercase">💼 Salesperson</span>
            <span className="font-semibold text-slate-800">{booking.salesperson}</span>
          </div>
          <div className="border-t border-slate-100" />
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 font-semibold uppercase">🔧 Ops Person</span>
            <span className="font-semibold text-slate-800">{booking.opsAssignee}</span>
          </div>
        </div>

        {/* Card 3: Financials & Profit */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
            Financials &amp; Margin
          </p>
          <div className="flex justify-between mb-3">
            <div>
              <p className="text-xs text-slate-500">Selling Price</p>
              <p className="text-lg font-bold text-slate-800">{formatCurrency(booking.sellingPrice)}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">Gross Profit ({fin.profitMargin}%)</p>
              <p className={`text-lg font-bold ${fin.profit >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                {formatCurrency(fin.profit)}
              </p>
            </div>
          </div>
          <div className="flex justify-between text-xs border-t border-slate-100 pt-2">
            <div>
              <p className="text-slate-400">Received</p>
              <p className="font-bold text-emerald-600">{formatCurrency(fin.paid)}</p>
            </div>
            <div>
              <p className="text-slate-400">Vendor Cost</p>
              <p className="font-bold text-slate-700">{formatCurrency(booking.vendorCost)}</p>
            </div>
            <div className="text-right">
              <p className="text-slate-400">Pending</p>
              <p className="font-bold text-amber-600">{formatCurrency(fin.pending)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs matching /operations/[id] */}
      <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-xl w-max">
        {[
          { id: "overview", label: "Service Specifications" },
          { id: "payments", label: `Customer Payments (${booking.customerPayments.length})` },
          { id: "vendor", label: "Vendor Cost & P&L" },
          { id: "voucher", label: "Branded PDF Voucher" },
          { id: "client", label: "Client Mobile Link" },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as TabId)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              tab === item.id
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === "overview" && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {cfg.label} Details
            </p>
            <span className="text-xs text-slate-400">Preview fields (editable in final release)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Object.entries(booking.details).map(([k, v]) => (
              <div key={k} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {k.replace(/([A-Z])/g, " $1")}
                </p>
                <p className="text-sm font-semibold text-slate-800 mt-1 break-words">{v || "—"}</p>
              </div>
            ))}
          </div>
          {booking.notes && (
            <div className="p-3.5 rounded-xl bg-cyan-50/60 border border-cyan-100 text-xs text-cyan-900">
              <strong>Ops Note:</strong> {booking.notes}
            </div>
          )}
        </div>
      )}

      {tab === "payments" && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <CreditCard size={14} className="text-cyan-600" />
                Razorpay Payment Link (Consolidated Flow)
              </p>
              <p className="text-xs font-mono text-cyan-700 mt-0.5">{booking.paymentLink}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyPaymentLink}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {copiedLink ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                {copiedLink ? "Copied Link" : "Copy Link"}
              </button>
              {fin.pending > 0 && (
                <button
                  type="button"
                  onClick={handleRecordBalancePayment}
                  className="px-3.5 py-1.5 rounded-lg bg-amber-500 text-white text-xs font-semibold hover:bg-amber-600 cursor-pointer"
                >
                  + Record {formatCurrency(fin.pending)} Payment (Preview)
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2.5">
            {booking.customerPayments.map((cp, idx) => (
              <div
                key={cp.id}
                className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-cyan-700">#{idx + 1}</span>
                    <span className="text-sm font-semibold text-slate-800">{cp.milestone}</span>
                    {cp.financeStatus === "approved" && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                        FINANCE APPROVED
                      </span>
                    )}
                    {cp.financeStatus === "pending_approval" && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                        PENDING FINANCE APPROVAL
                      </span>
                    )}
                    {cp.financeStatus === "none" && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                        UPCOMING
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Mode: {cp.mode} {cp.transactionId ? `· Ref: ${cp.transactionId}` : ""} · {cp.date}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <p className="text-sm font-bold text-slate-800">
                      {formatCurrency(cp.paidAmount)} / {formatCurrency(cp.amount)}
                    </p>
                  </div>
                  {cp.financeStatus === "pending_approval" && (
                    <button
                      type="button"
                      onClick={() => handleApproveFinance(cp.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
                    >
                      <CheckCircle2 size={13} />
                      Approve (Preview)
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "vendor" && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Building2 size={16} className="text-cyan-600" />
              <p className="text-sm font-bold text-slate-800">{booking.vendorName}</p>
            </div>
            {booking.vendorPaid < booking.vendorCost ? (
              <button
                type="button"
                onClick={handleSettleVendor}
                className="px-3.5 py-1.5 rounded-lg bg-cyan-600 text-white text-xs font-semibold hover:bg-cyan-700 cursor-pointer"
              >
                Mark Vendor Paid in Full (Preview)
              </button>
            ) : (
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                Vendor Settled
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-xs text-slate-500">Customer Quote</p>
              <p className="text-base font-bold text-slate-800 mt-1">{formatCurrency(booking.sellingPrice)}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-xs text-slate-500">Vendor Cost</p>
              <p className="text-base font-bold text-slate-800 mt-1">{formatCurrency(booking.vendorCost)}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-xs text-slate-500">Paid to Vendor</p>
              <p className="text-base font-bold text-cyan-700 mt-1">{formatCurrency(booking.vendorPaid)}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
              <p className="text-xs text-emerald-700 font-medium">Net Service Profit</p>
              <p className="text-base font-bold text-emerald-700 mt-1">
                {formatCurrency(fin.profit)} ({fin.profitMargin}%)
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === "voucher" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
              Single-booking poster voucher layout for {cfg.label}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={downloadingPdf}
                onClick={async () => {
                  setDownloadingPdf(true);
                  try {
                    await generateMicroVoucherPdf(booking);
                  } finally {
                    setDownloadingPdf(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 text-white text-xs font-semibold hover:bg-cyan-700 disabled:opacity-60 cursor-pointer"
              >
                <Download size={14} /> {downloadingPdf ? "Generating PDF..." : "Download Voucher PDF"}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                <Printer size={14} /> Print
              </button>
            </div>
          </div>
          <MicroVoucherPreviewCard booking={booking} />
        </div>
      )}

      {tab === "client" && (
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <MicroClientMobileCard booking={booking} />
        </div>
      )}
    </div>
  );
}
