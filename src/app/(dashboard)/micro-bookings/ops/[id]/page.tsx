"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  User,
  Users,
  FileText,
  Truck,
  Home,
  CreditCard,
  TrendingUp,
  Globe,
  CheckCircle2,
  Download,
  Printer,
  Copy,
  Check,
  Building2,
  Plus,
  Receipt,
  Sparkles,
  Tag,
  Edit2,
  Save,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { MicroTestingBanner } from "@/components/micro-bookings/MicroTestingBanner";
import { generateMicroVoucherPdf } from "@/lib/generateMicroVoucherPdf";
import { generateMicroInvoicePdf } from "@/lib/generateMicroInvoicePdf";
import { generateMicroQuotationPdf } from "@/lib/generateMicroQuotationPdf";
import { AirlineLogoBadge } from "@/components/micro-bookings/airlineLogos";
import { MicroInvoiceCard } from "@/components/micro-bookings/MicroInvoiceCard";
import { MicroQuotationCard } from "@/components/micro-bookings/MicroQuotationCard";
import {
  MicroClientWebViewCard,
  MicroVoucherPreviewCard,
  ServiceIcon,
} from "@/components/micro-bookings/MicroVoucherModal";
import {
  HSN_SAC_DEFAULTS,
  INDIAN_STATES,
  MICRO_SALES_STAFF,
  MicroBookingRecord,
  MicroBookingStatus,
  SERVICE_CONFIG,
  computeMicroFinancials,
  getServicesList,
  getTravellersList,
  loadPreviewMicroBookings,
  savePreviewMicroBookings,
} from "@/components/micro-bookings/mockData";

type TabId =
  | "overview"
  | "transport"
  | "stay_activities"
  | "payments"
  | "pnl"
  | "quote"
  | "invoice"
  | "voucher"
  | "client";

const OP_STATUS_PILL: Record<string, string> = {
  quote: "bg-indigo-100 text-indigo-700",
  draft: "bg-blue-100 text-blue-700",
  confirmed: "bg-cyan-100 text-cyan-700",
  "voucher-issued": "bg-teal-100 text-teal-700",
  "in-progress": "bg-amber-100 text-amber-700",
  completed: "bg-emerald-100 text-emerald-700",
};

export default function MicroOpDetailPage() {
  const params = useParams();
  const id = String(params?.id || "");

  const [allBookings, setAllBookings] = useState<MicroBookingRecord[]>([]);
  const [tab, setTab] = useState<TabId>("overview");
  const [copiedLink, setCopiedLink] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [voucherServiceId, setVoucherServiceId] = useState<string | undefined>(undefined);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Passenger editor
  const [newGuestName, setNewGuestName] = useState("");
  const [newGuestType, setNewGuestType] = useState<"adult" | "child" | "infant">("adult");
  const [newGuestId, setNewGuestId] = useState("");

  // Overview Inline Customer & Trip Dates Edit (uniform with /operations/[id])
  const [editingCustomer, setEditingCustomer] = useState(false);
  const [custNameDraft, setCustNameDraft] = useState("");
  const [custPhoneDraft, setCustPhoneDraft] = useState("");
  const [custEmailDraft, setCustEmailDraft] = useState("");
  const [editingDates, setEditingDates] = useState(false);
  const [dateStartDraft, setDateStartDraft] = useState("");
  const [dateEndDraft, setDateEndDraft] = useState("");

  useEffect(() => {
    setAllBookings(loadPreviewMicroBookings());
    if (typeof window !== "undefined") {
      const qTab = new URLSearchParams(window.location.search).get("tab") as TabId | null;
      if (qTab) setTab(qTab);
    }
  }, []);

  const booking = allBookings.find((b) => b.id === id) || allBookings[0];

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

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

  const services = getServicesList(booking);
  const transportServices = services.filter((s) => s.serviceType === "flight" || s.serviceType === "train");
  const stayAndOtherServices = services.filter((s) => s.serviceType !== "flight" && s.serviceType !== "train");
  const travellers = getTravellersList(booking);
  const fin = computeMicroFinancials(booking);

  const staffOptions = Array.from(
    new Set([
      ...MICRO_SALES_STAFF.map((s) => s.name),
      booking.salesperson,
      booking.opsAssignee,
    ].filter(Boolean))
  );

  // P&L Category splits matching Main /operations/[id]
  const transportBilled = transportServices.reduce((s, x) => s + (x.sellingPrice || 0), 0);
  const transportCost = transportServices.reduce((s, x) => s + (x.vendorCost || 0), 0);
  const transportVendorPaid = transportServices.reduce((s, x) => s + (x.vendorPaid || 0), 0);

  const hotelServices = services.filter((s) => s.serviceType === "hotel");
  const hotelCost = hotelServices.reduce((s, x) => s + (x.vendorCost || 0), 0);
  const hotelVendorPaid = hotelServices.reduce((s, x) => s + (x.vendorPaid || 0), 0);

  const activityTransferServices = services.filter((s) => s.serviceType === "activity" || s.serviceType === "cab");
  const activityCost = activityTransferServices.reduce((s, x) => s + (x.vendorCost || 0), 0);
  const activityVendorPaid = activityTransferServices.reduce((s, x) => s + (x.vendorPaid || 0), 0);

  const nonTransportBilled = fin.sellingTotal - transportBilled;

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
    showToast("Payment milestone recorded in preview");
  }

  function handleApproveFinance(cpId: string) {
    updateBooking((prev) => ({
      ...prev,
      status: "voucher-issued",
      customerPayments: prev.customerPayments.map((cp) =>
        cp.id === cpId ? { ...cp, financeStatus: "approved" } : cp
      ),
    }));
    showToast("Finance payment approved");
  }

  function handleSettleServiceVendor(serviceId: string) {
    updateBooking((prev) => {
      const updatedServices = getServicesList(prev).map((s) =>
        s.id === serviceId ? { ...s, vendorPaid: s.vendorCost } : s
      );
      const totalVendorPaid = updatedServices.reduce((s, x) => s + (x.vendorPaid || 0), 0);
      return {
        ...prev,
        services: updatedServices,
        vendorPaid: totalVendorPaid,
      };
    });
    showToast("Vendor marked settled");
  }

  function handleSettleAllVendors() {
    updateBooking((prev) => {
      const updatedServices = getServicesList(prev).map((s) => ({ ...s, vendorPaid: s.vendorCost }));
      const totalVendorPaid = updatedServices.reduce((s, x) => s + (x.vendorPaid || 0), 0);
      return {
        ...prev,
        services: updatedServices,
        vendorPaid: totalVendorPaid,
      };
    });
    showToast("All micro vendors marked settled");
  }

  function handleAddGuestPreview() {
    if (!newGuestName.trim()) return;
    updateBooking((prev) => {
      const current = getTravellersList(prev);
      const nextTravellers = [
        ...current,
        {
          id: `TR-${Date.now()}`,
          name: newGuestName.trim(),
          type: newGuestType,
          idNumber: newGuestId.trim() || undefined,
        },
      ];
      return {
        ...prev,
        travellers: nextTravellers,
        pax: nextTravellers.length,
      };
    });
    setNewGuestName("");
    setNewGuestId("");
    showToast("Passenger added");
  }

  function handleCopyPaymentLink() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(booking.paymentLink).catch(() => {});
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  }

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: "overview", label: "Overview", icon: <FileText size={14} /> },
    {
      id: "transport",
      label: `Flights / Trains / Bus (${transportServices.length})`,
      icon: <Truck size={14} />,
    },
    {
      id: "stay_activities",
      label: `Stay & Services (${stayAndOtherServices.length})`,
      icon: <Home size={14} />,
    },
    {
      id: "payments",
      label: `Payments (${booking.customerPayments.length})`,
      icon: <CreditCard size={14} />,
    },
    { id: "pnl", label: "P&L", icon: <TrendingUp size={14} /> },
    { id: "quote", label: "Quotation", icon: <Sparkles size={14} /> },
    { id: "invoice", label: "Tax Invoice (GST)", icon: <Receipt size={14} /> },
    { id: "voucher", label: "Voucher", icon: <Download size={14} /> },
    { id: "client", label: "Client View", icon: <Globe size={14} /> },
  ];

  return (
    <div className="space-y-5">
      <MicroTestingBanner />

      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2">
          <Check size={14} className="text-emerald-400" />
          {toastMsg}
        </div>
      )}

      {/* Exact /operations/[id] Top Header */}
      <div className="flex flex-wrap items-center gap-4">
        <Link
          href="/micro-bookings/ops"
          className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600"
        >
          <ArrowLeft size={20} />
        </Link>

        <div className="flex-1 min-w-[220px]">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-lg font-bold text-slate-800">{booking.id}</h1>
            <span
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold capitalize ${
                OP_STATUS_PILL[booking.status] || "bg-slate-100 text-slate-700"
              }`}
            >
              {booking.status.replace("-", " ")}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-300">
              <Tag size={10} /> MICRO BOOKING
            </span>
            {fin.isCombo && (
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-50 text-purple-800 border border-purple-200">
                COMBO · {services.length} SERVICES
              </span>
            )}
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
          <p className="text-xs text-slate-400 mt-0.5">
            {booking.guestName} | {booking.title} | {travellers.length} pax
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={downloadingPdf}
            onClick={async () => {
              setDownloadingPdf(true);
              try {
                await generateMicroVoucherPdf(booking, voucherServiceId);
              } finally {
                setDownloadingPdf(false);
              }
            }}
            className="flex items-center gap-2 text-xs border border-cyan-200 text-cyan-700 hover:bg-cyan-50 px-3 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Download size={14} />
            {downloadingPdf ? "Generating..." : "Download Voucher"}
          </button>

          <button
            type="button"
            onClick={() => setTab("invoice")}
            className="flex items-center gap-1.5 text-xs border border-emerald-200 text-emerald-700 hover:bg-emerald-50 px-3 py-2 rounded-lg font-medium transition-colors cursor-pointer"
          >
            <Receipt size={14} /> Tax Invoice (GST)
          </button>

          {booking.status === "quote" && (
            <button
              type="button"
              onClick={() => {
                updateBooking((prev) => ({ ...prev, status: "confirmed" }));
                showToast("Converted Quote → Confirmed Booking");
              }}
              className="flex items-center gap-1.5 px-3 py-2 bg-amber-500 text-white rounded-lg text-xs font-semibold hover:bg-amber-600 cursor-pointer"
            >
              <CheckCircle2 size={14} /> Convert Quote
            </button>
          )}

          <select
            value={booking.status}
            onChange={(e) => {
              updateBooking((prev) => ({ ...prev, status: e.target.value as MicroBookingStatus }));
              showToast(`Status updated to ${e.target.value}`);
            }}
            className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-white"
          >
            <option value="quote">Quote / Query</option>
            <option value="draft">Draft / Planning</option>
            <option value="confirmed">Booked / Confirmed</option>
            <option value="voucher-issued">Voucher Issued</option>
            <option value="in-progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
        </div>
      </div>

      {/* Exact /operations/[id] Tab Bar */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              tab === t.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {/* ─── OVERVIEW TAB (Exact 4-Card Layout from /operations/[id]) ─── */}
      {tab === "overview" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
            {/* Card 1: CUSTOMER */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 relative group">
              {!editingCustomer && (
                <button
                  type="button"
                  onClick={() => {
                    setCustNameDraft(booking.guestName);
                    setCustPhoneDraft(booking.guestPhone);
                    setCustEmailDraft(booking.guestEmail);
                    setEditingCustomer(true);
                  }}
                  className="absolute top-4 right-4 text-slate-400 hover:text-cyan-600 transition-colors bg-white p-1 rounded border border-slate-100 shadow-sm opacity-0 group-hover:opacity-100 cursor-pointer"
                  title="Edit Customer Details"
                >
                  <Edit2 size={12} />
                </button>
              )}
              <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Customer</p>
              {!editingCustomer ? (
                <>
                  <p className="text-sm font-semibold text-slate-800">{booking.guestName}</p>
                  <p className="text-xs text-slate-500 break-words">
                    {booking.guestEmail || "—"} | {booking.guestPhone || "—"}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">{travellers.length} pax</p>
                  {booking.customerGstin && (
                    <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center gap-1.5 text-xs text-slate-600">
                      <span className="text-[10px] font-semibold text-slate-400 uppercase">GSTIN:</span>
                      <span className="font-mono font-bold text-slate-800 bg-slate-50 border border-slate-200 px-1.5 py-0.5 rounded">
                        {booking.customerGstin}
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-2 text-xs">
                  <input
                    value={custNameDraft}
                    onChange={(e) => setCustNameDraft(e.target.value)}
                    placeholder="Customer Name"
                    className="w-full px-2 py-1 border border-slate-200 rounded"
                  />
                  <input
                    value={custPhoneDraft}
                    onChange={(e) => setCustPhoneDraft(e.target.value)}
                    placeholder="Phone"
                    className="w-full px-2 py-1 border border-slate-200 rounded"
                  />
                  <input
                    value={custEmailDraft}
                    onChange={(e) => setCustEmailDraft(e.target.value)}
                    placeholder="Email"
                    className="w-full px-2 py-1 border border-slate-200 rounded"
                  />
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        updateBooking((prev) => ({
                          ...prev,
                          guestName: custNameDraft.trim() || prev.guestName,
                          guestPhone: custPhoneDraft.trim() || prev.guestPhone,
                          guestEmail: custEmailDraft.trim(),
                        }));
                        setEditingCustomer(false);
                        showToast("Customer updated");
                      }}
                      className="px-2.5 py-1 bg-cyan-600 text-white rounded text-[10px] font-bold"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingCustomer(false)}
                      className="px-2.5 py-1 bg-slate-100 text-slate-600 rounded text-[10px] font-semibold"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Card 2: TRIP */}
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] font-bold text-slate-400 uppercase">Trip</p>
                {!editingDates && (
                  <button
                    type="button"
                    onClick={() => {
                      setDateStartDraft(booking.serviceDate?.slice(0, 10) || "");
                      setDateEndDraft(booking.endDate?.slice(0, 10) || "");
                      setEditingDates(true);
                    }}
                    className="text-[10px] font-semibold text-cyan-600 hover:text-cyan-700 underline underline-offset-2 cursor-pointer"
                  >
                    Edit Dates
                  </button>
                )}
              </div>
              <p className="text-sm font-semibold text-slate-800">{booking.title}</p>
              {!editingDates ? (
                <p className="text-xs text-slate-500 mt-0.5">
                  {booking.serviceDate ? formatDate(booking.serviceDate) : "—"}
                  {booking.endDate ? ` → ${formatDate(booking.endDate)}` : ""}
                </p>
              ) : (
                <div className="mt-2 space-y-2 bg-slate-50 p-2 rounded-lg border border-slate-200 text-xs">
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="date"
                      value={dateStartDraft}
                      onChange={(e) => setDateStartDraft(e.target.value)}
                      className="px-1.5 py-1 border border-slate-200 rounded bg-white text-[11px]"
                    />
                    <input
                      type="date"
                      value={dateEndDraft}
                      onChange={(e) => setDateEndDraft(e.target.value)}
                      className="px-1.5 py-1 border border-slate-200 rounded bg-white text-[11px]"
                    />
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        updateBooking((prev) => ({
                          ...prev,
                          serviceDate: dateStartDraft || prev.serviceDate,
                          endDate: dateEndDraft || undefined,
                        }));
                        setEditingDates(false);
                        showToast("Travel dates updated");
                      }}
                      className="px-2 py-1 bg-cyan-600 text-white rounded text-[10px] font-bold"
                    >
                      Save Dates
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingDates(false)}
                      className="px-2 py-1 bg-white border border-slate-200 rounded text-[10px]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
              <div className="mt-3 pt-3 border-t border-slate-100 space-y-1 text-xs text-slate-500">
                <p>
                  Booking Ref: <strong className="text-slate-700 font-mono">{fin.primaryRef || booking.shortCode}</strong>
                </p>
                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => setTab("client")}
                    className="text-[10px] text-emerald-600 hover:underline bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded font-medium cursor-pointer"
                  >
                    Client Web View
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab("quote")}
                    className="text-[10px] text-blue-600 hover:underline bg-blue-50 border border-blue-100 px-2 py-0.5 rounded font-medium cursor-pointer"
                  >
                    Quotation View
                  </button>
                </div>
              </div>
            </div>

            {/* Card 3: ASSIGNMENT */}
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <p className="text-[10px] font-bold text-slate-400 uppercase mb-3 flex items-center gap-1.5">
                <User size={12} /> Assignment
              </p>

              <div className="mb-3">
                <p className="text-[10px] font-semibold text-slate-500 uppercase mb-1.5 flex items-center gap-1">
                  <span>💼</span> Salesperson
                </p>
                <select
                  value={booking.salesperson}
                  onChange={(e) => {
                    updateBooking((prev) => ({ ...prev, salesperson: e.target.value }));
                    showToast(`Salesperson assigned to ${e.target.value}`);
                  }}
                  className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  {staffOptions.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>

              <div className="border-t border-slate-100 my-3" />

              <div>
                <p className="text-[10px] font-semibold text-slate-500 uppercase mb-1.5 flex items-center gap-1">
                  <span>🔧</span> Ops Person
                </p>
                <select
                  value={booking.opsAssignee}
                  onChange={(e) => {
                    updateBooking((prev) => ({ ...prev, opsAssignee: e.target.value }));
                    showToast(`Ops assigned to ${e.target.value}`);
                  }}
                  className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  {staffOptions.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Card 4: FINANCIALS + Payment Separation + Staff Incentive */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Financials</p>
                <div className="flex justify-between mb-3">
                  <div>
                    <p className="text-xs text-slate-500">Total Billed</p>
                    <p className="text-lg font-bold text-slate-800">{formatCurrency(fin.sellingTotal)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Profit</p>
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
                  <div className="text-right">
                    <p className="text-slate-400">Pending</p>
                    <p className="font-bold text-amber-600">{formatCurrency(fin.pending)}</p>
                  </div>
                </div>

                {/* PAYMENT SEPARATION MINI BREAKDOWN */}
                <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Payment Separation
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
                      <p className="text-[10px] text-slate-500 font-medium">✈️ Flights / Trains</p>
                      <p className="font-bold text-slate-800 mt-0.5">{formatCurrency(transportBilled)}</p>
                    </div>
                    <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
                      <p className="text-[10px] text-slate-500 font-medium">🏨 Stay / Ground</p>
                      <p className="font-bold text-slate-800 mt-0.5">{formatCurrency(nonTransportBilled)}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-700">Staff Incentive</p>
                  <div className="flex items-center gap-1 mt-1">
                    <span className="text-xs text-slate-500">₹</span>
                    <input
                      type="number"
                      value={booking.incentiveAmount === undefined ? "" : booking.incentiveAmount}
                      onChange={(e) =>
                        updateBooking((prev) => ({
                          ...prev,
                          incentiveAmount: e.target.value ? Number(e.target.value) : undefined,
                        }))
                      }
                      placeholder="Pending"
                      className="w-20 px-2 py-1 text-xs border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-cyan-500"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTab("pnl")}
                  className="text-[10px] text-cyan-600 font-semibold hover:underline mt-auto mb-1 cursor-pointer"
                >
                  Open P&amp;L →
                </button>
              </div>
            </div>
          </div>

          {/* PASSENGER DETAILS CARD (Exact /operations/[id] layout) */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Passenger Details</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Total Pax:{" "}
                  {travellers.filter((t) => t.type === "adult").length} Adult(s)
                  {travellers.some((t) => t.type === "child")
                    ? `, ${travellers.filter((t) => t.type === "child").length} Child(ren)`
                    : ""}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={newGuestName}
                  onChange={(e) => setNewGuestName(e.target.value)}
                  placeholder="Guest full name"
                  className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
                />
                <select
                  value={newGuestType}
                  onChange={(e) => setNewGuestType(e.target.value as any)}
                  className="px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                >
                  <option value="adult">Adult</option>
                  <option value="child">Child</option>
                  <option value="infant">Infant</option>
                </select>
                <input
                  type="text"
                  value={newGuestId}
                  onChange={(e) => setNewGuestId(e.target.value)}
                  placeholder="Passport / ID (opt)"
                  className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs w-32"
                />
                <button
                  type="button"
                  onClick={handleAddGuestPreview}
                  className="px-3 py-1.5 bg-cyan-50 text-cyan-700 hover:bg-cyan-100 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={14} /> Add Passenger
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {travellers.map((t, idx) => (
                <div key={t.id} className="p-3 border border-slate-100 bg-white shadow-sm rounded-lg">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        t.type === "child"
                          ? "bg-emerald-100 text-emerald-700"
                          : t.type === "infant"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-indigo-100 text-indigo-700"
                      }`}
                    >
                      {t.type || "Adult"}
                    </span>
                    <p className="text-sm font-bold text-slate-800">{t.name}</p>
                    {idx === 0 && (
                      <span className="text-[9px] font-bold text-cyan-700 bg-cyan-50 border border-cyan-200 px-1.5 py-0.5 rounded-full uppercase">
                        Lead
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400">
                    {t.age ? `Age ${t.age} · ` : ""}
                    {t.idNumber ? `ID: ${t.idNumber}` : "ID not entered"}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {booking.notes && (
            <div className="p-3.5 rounded-xl bg-cyan-50/60 border border-cyan-100 text-xs text-cyan-900">
              <strong>Ops Note:</strong> {booking.notes}
            </div>
          )}
        </div>
      )}

      {/* ─── FLIGHTS / TRAINS / BUS TAB ─── */}
      {tab === "transport" && (
        <div className="space-y-4">
          {transportServices.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-400">
              No flight or train legs in this micro operation. Check &quot;Stay &amp; Services&quot; for hotels, activities, or road buses/transfers.
            </div>
          ) : (
            transportServices.map((srv, idx) => {
              const sCfg = SERVICE_CONFIG[srv.serviceType];
              return (
                <div key={srv.id} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-cyan-600 text-white text-xs font-bold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold border ${sCfg.badgeClass}`}
                      >
                        <ServiceIcon type={srv.serviceType} size={12} />
                        {sCfg.shortLabel}
                      </span>
                      {srv.serviceType === "flight" && (
                        <AirlineLogoBadge
                          airline={srv.details?.airline}
                          flightNumber={srv.details?.flightNumber}
                          size="md"
                        />
                      )}
                      <span className="text-sm font-bold text-slate-800">{srv.title}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-slate-500">
                        Vendor: <strong>{srv.vendorName}</strong> · Cost:{" "}
                        <strong className="text-slate-800">{formatCurrency(srv.vendorCost)}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setVoucherServiceId(srv.id);
                          setTab("voucher");
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-50 text-cyan-700 border border-cyan-200 text-xs font-semibold hover:bg-cyan-100 cursor-pointer"
                      >
                        <FileText size={12} /> Voucher
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {Object.entries(srv.details).map(([k, v]) => (
                      <div key={k} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {k.replace(/([A-Z])/g, " $1")}
                        </p>
                        <p className="text-sm font-semibold text-slate-800 mt-0.5 break-words">{v || "—"}</p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ─── STAY & SERVICES TAB (Hotels, Activities, Intercity Bus/Cabs) ─── */}
      {tab === "stay_activities" && (
        <div className="space-y-4">
          {stayAndOtherServices.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-400">
              No hotels, activities, or ground transfers in this micro operation.
            </div>
          ) : (
            stayAndOtherServices.map((srv, idx) => {
              const sCfg = SERVICE_CONFIG[srv.serviceType];
              return (
                <div key={srv.id} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-cyan-600 text-white text-xs font-bold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold border ${sCfg.badgeClass}`}
                      >
                        <ServiceIcon type={srv.serviceType} size={12} />
                        {sCfg.shortLabel}
                      </span>
                      <span className="text-sm font-bold text-slate-800">{srv.title}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setVoucherServiceId(srv.id);
                        setTab("voucher");
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-50 text-cyan-700 border border-cyan-200 text-xs font-semibold hover:bg-cyan-100 cursor-pointer"
                    >
                      <FileText size={12} /> Service Voucher
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {Object.entries(srv.details).map(([k, v]) => (
                      <div key={k} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {k.replace(/([A-Z])/g, " $1")}
                        </p>
                        <p className="text-sm font-semibold text-slate-800 mt-0.5 break-words">{v || "—"}</p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ─── PAYMENTS TAB ─── */}
      {tab === "payments" && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <CreditCard size={14} className="text-cyan-600" />
                Razorpay Payment Link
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

      {/* ─── P&L TAB (Exact 2-Column Profit & Loss + Cash Position from /operations/[id]) ─── */}
      {tab === "pnl" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Left: Profit & Loss Card matching /operations/[id] */}
            <div className="bg-white rounded-xl border border-slate-200 p-6">
              <h3 className="text-sm font-bold text-slate-800 mb-4">Profit &amp; Loss</h3>
              <div className="space-y-2">
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-sm text-slate-600">Selling Price</span>
                  <span className="text-sm font-bold">{formatCurrency(fin.sellingTotal)}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-sm text-slate-600">
                    Flights &amp; Trains ({transportServices.length})
                  </span>
                  <span className="text-sm text-red-600">-{formatCurrency(transportCost)}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-sm text-slate-600">Accommodation ({hotelServices.length})</span>
                  <span className="text-sm text-red-600">-{formatCurrency(hotelCost)}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-sm text-slate-600">
                    Activities &amp; Transfers ({activityTransferServices.length})
                  </span>
                  <span className="text-sm text-red-600">-{formatCurrency(activityCost)}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-200">
                  <span className="text-sm font-semibold">Total Cost</span>
                  <span className="text-sm font-bold text-red-600">-{formatCurrency(fin.vendorCostTotal)}</span>
                </div>
                <div className="flex justify-between py-3 border-t-2 border-slate-300">
                  <span className="font-bold">Profit</span>
                  <span className={`text-lg font-bold ${fin.profit >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                    {formatCurrency(fin.profit)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-slate-500">Margin</span>
                  <span className="font-bold text-cyan-700">{fin.profitMargin}%</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => showToast("P&L synced with micro service lines")}
                className="mt-4 px-4 py-2 bg-cyan-600 text-white rounded-lg text-xs font-semibold flex items-center gap-2 cursor-pointer"
              >
                <Save size={14} /> Sync
              </button>
            </div>

            {/* Right: Cash Position Card matching /operations/[id] */}
            <div className="bg-white rounded-xl border border-slate-200 p-6">
              <h3 className="text-sm font-bold text-slate-800 mb-4">Cash Position</h3>
              <div className="space-y-2">
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-sm text-slate-600">Customer Paid</span>
                  <span className="text-sm font-bold text-emerald-600">{formatCurrency(fin.paid)}</span>
                </div>
                <div className="py-2 border-b border-slate-100">
                  <div className="flex justify-between">
                    <span className="text-sm text-slate-600">Vendor Paid</span>
                    <span className="text-sm font-bold text-red-600">{formatCurrency(fin.vendorPaidTotal)}</span>
                  </div>
                  {fin.vendorPaidTotal > 0 && (
                    <div className="mt-1 pl-2 space-y-0.5 text-[11px] text-slate-400">
                      {transportVendorPaid > 0 && (
                        <div className="flex justify-between">
                          <span>Flights &amp; Trains Paid</span>
                          <span>{formatCurrency(transportVendorPaid)}</span>
                        </div>
                      )}
                      {hotelVendorPaid > 0 && (
                        <div className="flex justify-between">
                          <span>Accommodation Paid</span>
                          <span>{formatCurrency(hotelVendorPaid)}</span>
                        </div>
                      )}
                      {activityVendorPaid > 0 && (
                        <div className="flex justify-between">
                          <span>Activities &amp; Transfers Paid</span>
                          <span>{formatCurrency(activityVendorPaid)}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-sm text-slate-600">Vendor Pending</span>
                  <span className="text-sm text-amber-600">
                    {formatCurrency(fin.vendorCostTotal - fin.vendorPaidTotal)}
                  </span>
                </div>
                <div className="flex justify-between py-3 border-t-2 border-slate-300">
                  <span className="font-bold">Net in Hand</span>
                  <span
                    className={`text-lg font-bold ${
                      fin.paid - fin.vendorPaidTotal >= 0 ? "text-emerald-600" : "text-red-600"
                    }`}
                  >
                    {formatCurrency(fin.paid - fin.vendorPaidTotal)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Service-Wise Vendor Settlement Ledger */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <Building2 size={16} className="text-cyan-600" />
                  Per-Service Vendor Settlement ({services.length} Service{services.length > 1 ? "s" : ""})
                </p>
                <p className="text-xs text-slate-400">
                  Track vendor payable &amp; net margin individually per service
                </p>
              </div>
              {fin.vendorPaidTotal < fin.vendorCostTotal ? (
                <button
                  type="button"
                  onClick={handleSettleAllVendors}
                  className="px-3.5 py-1.5 rounded-lg bg-cyan-600 text-white text-xs font-semibold hover:bg-cyan-700 cursor-pointer"
                >
                  Settle All Vendors (Preview)
                </button>
              ) : (
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                  All Vendors Settled
                </span>
              )}
            </div>

            <div className="space-y-2.5">
              {services.map((srv) => {
                const sCfg = SERVICE_CONFIG[srv.serviceType];
                const sProfit = srv.sellingPrice - srv.vendorCost;
                const sMargin = srv.sellingPrice > 0 ? Math.round((sProfit / srv.sellingPrice) * 100) : 0;
                return (
                  <div
                    key={srv.id}
                    className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border ${sCfg.badgeClass}`}
                        >
                          <ServiceIcon type={srv.serviceType} size={11} />
                          {sCfg.shortLabel}
                        </span>
                        <span className="text-sm font-bold text-slate-800">{srv.title}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Vendor: <strong>{srv.vendorName}</strong> · Quote: {formatCurrency(srv.sellingPrice)} · Cost:{" "}
                        {formatCurrency(srv.vendorCost)} · Paid: {formatCurrency(srv.vendorPaid)} · Profit:{" "}
                        <strong className="text-emerald-600">
                          {formatCurrency(sProfit)} ({sMargin}%)
                        </strong>
                      </p>
                    </div>
                    <div className="shrink-0">
                      {srv.vendorPaid < srv.vendorCost ? (
                        <button
                          type="button"
                          onClick={() => handleSettleServiceVendor(srv.id)}
                          className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          Mark Settled ({formatCurrency(srv.vendorCost - srv.vendorPaid)} due)
                        </button>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                          Settled
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ─── QUOTATION / QUERY TAB ─── */}
      {tab === "quote" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
              Client Quotation Proposal View (multi-leg timing, layover, baggage, per-person fare &amp; option breakdown)
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={downloadingPdf}
                onClick={async () => {
                  setDownloadingPdf(true);
                  try {
                    await generateMicroQuotationPdf(booking);
                  } finally {
                    setDownloadingPdf(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
              >
                <Download size={14} /> {downloadingPdf ? "Generating Quote..." : "Download Quotation PDF"}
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
          <MicroQuotationCard booking={booking} />
        </div>
      )}

      {/* ─── TAX INVOICE (GST) TAB ─── */}
      {tab === "invoice" && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  GST &amp; Tax Invoice Settings (Live Preview Editor)
                </p>
                <p className="text-[11px] text-slate-400">
                  Edit Place of Supply, Customer GSTIN, HSN/SAC &amp; GST rates per line item
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={async () => {
                    setDownloadingPdf(true);
                    try {
                      await generateMicroInvoicePdf(booking);
                    } finally {
                      setDownloadingPdf(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                >
                  <Download size={14} /> {downloadingPdf ? "Generating PDF..." : "Download Tax Invoice PDF"}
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

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Invoice #</label>
                <input
                  type="text"
                  value={booking.invoiceNumber || `INV-${booking.id.replace(/[^0-9]/g, "").slice(-4) || "2500"}`}
                  onChange={(e) => updateBooking((prev) => ({ ...prev, invoiceNumber: e.target.value }))}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Place of Supply</label>
                <select
                  value={booking.placeOfSupply || "Maharashtra (27)"}
                  onChange={(e) => updateBooking((prev) => ({ ...prev, placeOfSupply: e.target.value }))}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                  Customer GSTIN (Optional)
                </label>
                <input
                  type="text"
                  value={booking.customerGstin || ""}
                  onChange={(e) =>
                    updateBooking((prev) => ({ ...prev, customerGstin: e.target.value.toUpperCase() }))
                  }
                  placeholder="e.g. 27ABCDE1234F1Z5"
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-mono uppercase"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Trip / Master PNR</label>
                <input
                  type="text"
                  value={booking.tripPnr || fin.primaryRef}
                  onChange={(e) => updateBooking((prev) => ({ ...prev, tripPnr: e.target.value.toUpperCase() }))}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-mono uppercase"
                />
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <p className="text-[10px] font-bold text-slate-500 uppercase">Service-Wise HSN/SAC &amp; GST Configuration</p>
              {services.map((srv) => {
                const def = HSN_SAC_DEFAULTS[srv.serviceType];
                const curGst = srv.gstRate !== undefined ? srv.gstRate : def.defaultGstRate;
                const curMode = srv.taxMode || (curGst > 0 ? def.taxMode : "none");
                const updateSrv = (patch: Partial<typeof srv>) => {
                  updateBooking((prev) => ({
                    ...prev,
                    services: getServicesList(prev).map((item) => (item.id === srv.id ? { ...item, ...patch } : item)),
                  }));
                };
                return (
                  <div
                    key={srv.id}
                    className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-center bg-slate-50 rounded-lg p-2.5 border border-slate-200/70 text-xs"
                  >
                    <div className="col-span-2 sm:col-span-4 font-semibold text-slate-800 truncate" title={srv.title}>
                      {srv.title}
                    </div>
                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        value={srv.hsnSac ?? def.code}
                        onChange={(e) => updateSrv({ hsnSac: e.target.value })}
                        className="w-full px-2 py-1 border border-slate-200 rounded bg-white font-mono text-xs"
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <input
                        type="number"
                        min={1}
                        value={srv.qty ?? (srv.serviceType === "cab" ? 1 : booking.pax || 1)}
                        onChange={(e) => updateSrv({ qty: Math.max(1, Number(e.target.value) || 1) })}
                        className="w-full px-2 py-1 border border-slate-200 rounded bg-white text-xs text-right"
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <input
                        type="text"
                        value={srv.qtyUnit ?? def.unit}
                        onChange={(e) => updateSrv({ qtyUnit: e.target.value })}
                        className="w-full px-2 py-1 border border-slate-200 rounded bg-white text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <select
                        value={curGst}
                        onChange={(e) => {
                          const rate = Number(e.target.value);
                          updateSrv({
                            gstRate: rate,
                            taxMode: rate === 0 ? "none" : curMode === "none" ? "inclusive" : curMode,
                          });
                        }}
                        className="w-full px-2 py-1 border border-slate-200 rounded bg-white text-xs"
                      >
                        <option value={0}>0% Exempt</option>
                        <option value={5}>5% GST</option>
                        <option value={12}>12% GST</option>
                        <option value={18}>18% GST</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <select
                        value={curMode}
                        onChange={(e) => updateSrv({ taxMode: e.target.value as any })}
                        disabled={curGst === 0}
                        className="w-full px-2 py-1 border border-slate-200 rounded bg-white text-xs disabled:opacity-50"
                      >
                        <option value="inclusive">Inclusive</option>
                        <option value="exclusive">Exclusive</option>
                        <option value="none">No Tax</option>
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <MicroInvoiceCard booking={booking} />
        </div>
      )}

      {/* ─── VOUCHER TAB ─── */}
      {tab === "voucher" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {services.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setVoucherServiceId(undefined)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      !voucherServiceId
                        ? "bg-cyan-600 text-white"
                        : "bg-white border border-slate-200 text-slate-600"
                    }`}
                  >
                    Consolidated Combo ({services.length})
                  </button>
                  {services.map((srv) => (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => setVoucherServiceId(srv.id)}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        voucherServiceId === srv.id
                          ? "bg-cyan-600 text-white"
                          : "bg-white border border-slate-200 text-slate-600"
                      }`}
                    >
                      <ServiceIcon type={srv.serviceType} size={12} />
                      <span>
                        {SERVICE_CONFIG[srv.serviceType].shortLabel}: {srv.referenceCode}
                      </span>
                    </button>
                  ))}
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={downloadingPdf}
                onClick={async () => {
                  setDownloadingPdf(true);
                  try {
                    await generateMicroVoucherPdf(booking, voucherServiceId);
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

          <MicroVoucherPreviewCard booking={booking} serviceId={voucherServiceId} />
        </div>
      )}

      {/* ─── CLIENT WEB VIEW TAB ─── */}
      {tab === "client" && (
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <MicroClientWebViewCard booking={booking} />
        </div>
      )}
    </div>
  );
}
