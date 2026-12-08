"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  User,
  Users,
  FileText,
  Globe,
  CreditCard,
  CheckCircle2,
  Download,
  Printer,
  Copy,
  Check,
  Building2,
  Plus,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { MicroTestingBanner } from "@/components/micro-bookings/MicroTestingBanner";
import { generateMicroVoucherPdf } from "@/lib/generateMicroVoucherPdf";
import { AirlineLogoBadge } from "@/components/micro-bookings/airlineLogos";
import {
  MicroClientWebViewCard,
  MicroVoucherPreviewCard,
  ServiceIcon,
} from "@/components/micro-bookings/MicroVoucherModal";
import {
  MicroBookingRecord,
  MicroBookingStatus,
  SERVICE_CONFIG,
  computeMicroFinancials,
  getServicesList,
  getTravellersList,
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
  const [voucherServiceId, setVoucherServiceId] = useState<string | undefined>(undefined);
  const [newGuestName, setNewGuestName] = useState("");
  const [newGuestType, setNewGuestType] = useState<"adult" | "child" | "infant">("adult");
  const [newGuestId, setNewGuestId] = useState("");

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

  const services = getServicesList(booking);
  const travellers = getTravellersList(booking);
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
              {fin.isCombo && (
                <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-purple-50 text-purple-800 border border-purple-200">
                  COMBO · {services.length} SERVICES
                </span>
              )}
              {fin.uniqueServiceTypes.map((st) => {
                const sCfg = SERVICE_CONFIG[st];
                return (
                  <span
                    key={st}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold border ${sCfg.badgeClass}`}
                  >
                    <ServiceIcon type={st} size={12} />
                    {sCfg.shortLabel}
                  </span>
                );
              })}
              <span className="text-xs font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                {travellers.length} Guests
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
            onClick={() => {
              setVoucherServiceId(undefined);
              setTab("voucher");
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-cyan-600 text-white rounded-lg text-xs font-semibold hover:bg-cyan-700 cursor-pointer"
          >
            <FileText size={14} /> Branded Voucher PDF
          </button>

          <button
            type="button"
            onClick={() => setTab("client")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-50 cursor-pointer"
          >
            <Globe size={14} className="text-emerald-600" /> Client Web View
          </button>
        </div>
      </div>

      {/* 3 Summary Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Lead Guest &amp; Group Size
          </p>
          <p className="text-base font-bold text-slate-800">{booking.guestName}</p>
          <p className="text-xs text-slate-500">
            {booking.guestPhone} {booking.guestEmail ? `· ${booking.guestEmail}` : ""}
          </p>
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>
              Start Date: <strong>{formatDate(booking.serviceDate)}</strong>
            </span>
            <span>
              Travellers: <strong>{travellers.length} Guests</strong>
            </span>
          </div>
        </div>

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

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
            Consolidated Financials &amp; Profit
          </p>
          <div className="flex justify-between mb-3">
            <div>
              <p className="text-xs text-slate-500">Total Selling</p>
              <p className="text-lg font-bold text-slate-800">{formatCurrency(fin.sellingTotal)}</p>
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
              <p className="font-bold text-slate-700">{formatCurrency(fin.vendorCostTotal)}</p>
            </div>
            <div className="text-right">
              <p className="text-slate-400">Pending</p>
              <p className="font-bold text-amber-600">{formatCurrency(fin.pending)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-xl w-max">
        {[
          { id: "overview", label: `Services (${services.length}) & Guests (${travellers.length})` },
          { id: "payments", label: `Customer Payments (${booking.customerPayments.length})` },
          { id: "vendor", label: `Vendor P&L (${fin.uniqueVendors.length})` },
          { id: "voucher", label: "Branded PDF Voucher" },
          { id: "client", label: "Client Web View" },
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

      {tab === "overview" && (
        <div className="space-y-5">
          {/* Multi-Traveller Roster Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Users size={14} className="text-cyan-600" />
                Travellers &amp; Guests ({travellers.length})
              </p>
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
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-50 text-cyan-700 border border-cyan-200 text-xs font-semibold hover:bg-cyan-100 cursor-pointer"
                >
                  <Plus size={12} /> Add Guest
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {travellers.map((t, idx) => (
                <div
                  key={t.id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">
                      {idx + 1}. {t.name}
                    </p>
                    <p className="text-xs text-slate-500 capitalize">
                      {t.type}
                      {t.age ? ` · Age ${t.age}` : ""}
                      {t.idNumber ? ` · ID: ${t.idNumber}` : ""}
                    </p>
                  </div>
                  {idx === 0 && (
                    <span className="px-2 py-0.5 rounded bg-cyan-100 text-cyan-800 text-[10px] font-bold uppercase shrink-0">
                      Lead
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* All Included Services (Single or Mix-and-Match) */}
          <div className="space-y-4">
            {services.map((srv, idx) => {
              const sCfg = SERVICE_CONFIG[srv.serviceType];
              const srvProfit = srv.sellingPrice - srv.vendorCost;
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
                          size="sm"
                        />
                      )}
                      <span className="text-sm font-bold text-slate-800">{srv.title}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-slate-500">
                        Selling: <strong className="text-slate-800">{formatCurrency(srv.sellingPrice)}</strong> · Profit:{" "}
                        <strong className="text-emerald-600">{formatCurrency(srvProfit)}</strong>
                      </span>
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
            })}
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
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Building2 size={16} className="text-cyan-600" />
                Per-Service Vendor Settlement &amp; Margin ({services.length} Service{services.length > 1 ? "s" : ""})
              </p>
              <p className="text-xs text-slate-400">
                Track vendor payable &amp; net margin individually per Flight, Hotel, Activity, Train, or Cab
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

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-xs text-slate-500">Total Customer Quote</p>
              <p className="text-base font-bold text-slate-800 mt-1">{formatCurrency(fin.sellingTotal)}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-xs text-slate-500">Total Vendor Cost</p>
              <p className="text-base font-bold text-slate-800 mt-1">{formatCurrency(fin.vendorCostTotal)}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-xs text-slate-500">Paid to Vendors</p>
              <p className="text-base font-bold text-cyan-700 mt-1">{formatCurrency(fin.vendorPaidTotal)}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
              <p className="text-xs text-emerald-700 font-medium">Combined Profit</p>
              <p className="text-base font-bold text-emerald-700 mt-1">
                {formatCurrency(fin.profit)} ({fin.profitMargin}%)
              </p>
            </div>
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
                      {srv.serviceType === "flight" && (
                        <AirlineLogoBadge
                          airline={srv.details?.airline}
                          flightNumber={srv.details?.flightNumber}
                          size="sm"
                        />
                      )}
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
      )}

      {tab === "voucher" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {services.length > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={() => setVoucherServiceId(undefined)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      !voucherServiceId
                        ? "bg-cyan-600 text-white"
                        : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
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
                          : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <ServiceIcon type={srv.serviceType} size={12} />
                      <span>{SERVICE_CONFIG[srv.serviceType].shortLabel}: {srv.referenceCode}</span>
                    </button>
                  ))}
                </>
              ) : (
                <p className="text-xs text-slate-500">
                  Single-booking poster voucher layout for {SERVICE_CONFIG[services[0].serviceType].label}
                </p>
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

      {tab === "client" && (
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <MicroClientWebViewCard booking={booking} />
        </div>
      )}
    </div>
  );
}
