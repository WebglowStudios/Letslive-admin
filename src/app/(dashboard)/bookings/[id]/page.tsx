"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import {
  ArrowLeft, User, Package, MapPin, Calendar, Users, CreditCard,
  CheckCircle, Clock, XCircle, AlertCircle, Phone, Mail,
  RefreshCw, MessageSquare, ExternalLink, ChevronRight, Link as LinkIcon,
  Building2, Star, BedDouble, Edit2, Check, Download, Coins, Wallet, Receipt, FileText,
  Copy, MessageCircle
} from "lucide-react";
import Link from "next/link";
import RoleGuard from "@/components/guards/RoleGuard";
import { usePermission, useRole } from "@/hooks/usePermission";
import { generateBookingPdf } from "@/lib/generateBookingPdf";
import { AdminTaxInvoicePanel } from "@/components/invoices/AdminTaxInvoicePanel";
import { buildTaxInvoiceFromBooking } from "@/lib/taxInvoice";
import { buildClientPayBookingUrl, buildClientPayWhatsAppUrl } from "@/lib/clientPayLink";
import {
  RefundToCoinsModal,
  CoinsWalletAndCheckoutModal,
} from "@/components/coins/CoinsSimulatorComponents";
import {
  CoinSimulationState,
  getWalletForUser,
  loadCoinSimulation,
} from "@/components/coins/coinSimulation";

// ─── Types ────────────────────────────────────────────────────────────────────
interface StayOption {
  optionId: string;
  hotelName: string;
  hotelRating?: number;
  roomType?: string;
  priceDifference: number;
  isDefault?: boolean;
  description?: string;
}

interface StayItem {
  stayLocation: string;
  nights?: number;
  hotelName?: string;
  hotelRating?: number;
  roomType?: string;
  hasOptions?: boolean;
  options?: StayOption[];
}

interface SelectedHotelOption {
  stayIndex: number;
  stayLocation: string;
  optionId: string;
  hotelName: string;
  hotelRating?: number;
  roomType?: string;
  priceDifferenceApplied: number;
}

interface BookingDetail {
  _id: string;
  bookingId: string;
  user: { _id: string; firstName: string; lastName: string; email: string; phone?: string };
  package: {
    _id: string;
    name: string;
    slug: string;
    duration?: { nights: number; days: number };
    price?: number;
    priceType?: string;
    priceUnit?: string;
    stays?: StayItem[];
    customDestinationText?: string;
  };
  destination?: { _id: string; name: string };
  enquiry?: string | { _id: string;[key: string]: any };
  travelDate: string;
  returnDate?: string;
  travellers: { adults: number; children: number; infants: number };
  travellersDetails: { name: string; age?: number; dob?: string | Date; gender?: string; type: string; passportNumber?: string; passportExpiry?: string; issuingCountry?: string }[];
  primaryTraveller: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    panCard?: string;
    passportNumber?: string;
    passportExpiry?: string;
    issuingCountry?: string;
    dob?: string;
    gender?: string;
  };
  totalAmount: number;
  paidAmount: number;
  paymentStatus: string;
  paymentFinanceStatus?: string;
  financeDetails?: { paidAmount?: number; mode?: string };
  bookingStatus: string;
  specialRequests?: string;
  paymentHistory: { amount: number; method: string; transactionId?: string; date: string; status: string }[];
  cancellationReason?: string;
  cancelledAt?: string;
  dateChangeHistory?: { oldDate: string; newDate: string; reason: string; changedAt: string }[];
  selectedHotelOptions?: SelectedHotelOption[];
  hotelUpgradeTotal?: number;
  taxInvoice?: any;
  operationSummary?: any;
  createdAt: string;
  updatedAt: string;
}

const calculateAgeFromDob = (dobStr?: string): number | undefined => {
  if (!dobStr) return undefined;
  const birthDate = new Date(dobStr);
  if (isNaN(birthDate.getTime())) return undefined;
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age >= 0 ? age : undefined;
};

// ─── Status helpers ───────────────────────────────────────────────────────────
const BOOKING_STATUS_COLORS: Record<string, string> = {
  pending: "bg-amber-100 text-amber-700",
  confirmed: "bg-cyan-100 text-cyan-700",
  "staff-confirmed": "bg-indigo-100 text-indigo-700",
  "vendor-confirmed": "bg-teal-100 text-teal-700",
  "ready-to-go": "bg-lime-100 text-lime-800",
  "in-progress": "bg-blue-100 text-blue-700",
  completed: "bg-emerald-100 text-emerald-700",
  cancelled: "bg-red-100 text-red-700",
};

const PAYMENT_STATUS_COLORS: Record<string, string> = {
  pending: "bg-amber-100 text-amber-700",
  partial: "bg-blue-100 text-blue-700",
  paid: "bg-emerald-100 text-emerald-700",
  refunded: "bg-purple-100 text-purple-700",
};

function StatusIcon({ status }: { status: string }) {
  if (status === "completed") return <CheckCircle size={14} className="text-emerald-500" />;
  if (status === "cancelled") return <XCircle size={14} className="text-red-500" />;
  if (status === "confirmed") return <CheckCircle size={14} className="text-cyan-500" />;
  if (status === "staff-confirmed") return <CheckCircle size={14} className="text-indigo-500" />;
  if (status === "vendor-confirmed") return <CheckCircle size={14} className="text-teal-500" />;
  if (status === "ready-to-go") return <CheckCircle size={14} className="text-lime-600" />;
  if (status === "in-progress") return <RefreshCw size={14} className="text-blue-500" />;
  return <Clock size={14} className="text-amber-500" />;
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function BookingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [updatingPayment, setUpdatingPayment] = useState(false);

  // Payment Link Modal State
  const [showPaymentLinkModal, setShowPaymentLinkModal] = useState(false);
  const [paymentLinkData, setPaymentLinkData] = useState<{ amount: string; description: string } | null>(null);
  const [generatedPayUrl, setGeneratedPayUrl] = useState<string>("");
  const [copiedGeneratedLink, setCopiedGeneratedLink] = useState(false);
  const [paymentLinkLoading, setPaymentLinkLoading] = useState(false);

  const canUpdate = usePermission("bookings.update");
  const role = useRole();
  const canEditDates = ['admin', 'manager', 'sales-manager', 'ops-manager'].includes(role || '');

  const [isEditingDates, setIsEditingDates] = useState(false);
  const [editTravelDate, setEditTravelDate] = useState("");
  const [editReturnDate, setEditReturnDate] = useState("");
  const [updatingDates, setUpdatingDates] = useState(false);
  const [showDateReasonModal, setShowDateReasonModal] = useState(false);
  const [dateChangeReason, setDateChangeReason] = useState("");
  const [showRefundCoinsModal, setShowRefundCoinsModal] = useState(false);
  const [showCoinsWalletModal, setShowCoinsWalletModal] = useState(false);
  const [coinSimState, setCoinSimState] = useState<CoinSimulationState>(() => loadCoinSimulation());
  const [activeTab, setActiveTab] = useState<"overview" | "invoice">("overview");

  // Hotel Options state
  const [isEditingHotels, setIsEditingHotels] = useState(false);
  const [tempSelectedOptions, setTempSelectedOptions] = useState<Record<number, string>>({});
  const [updatingHotels, setUpdatingHotels] = useState(false);

  const initEditingHotels = () => {
    if (!booking?.package?.stays) return;
    const initial: Record<number, string> = {};
    booking.package.stays.forEach((stay, idx) => {
      const existing = booking.selectedHotelOptions?.find(s => s.stayIndex === idx);
      if (existing) {
        initial[idx] = existing.optionId;
      } else if (stay.options && stay.options.length > 0) {
        const defaultOpt = stay.options.find(o => o.isDefault) || stay.options[0];
        initial[idx] = defaultOpt.optionId;
      } else {
        initial[idx] = "default";
      }
    });
    setTempSelectedOptions(initial);
    setIsEditingHotels(true);
  };

  const calculatePreviewDifference = () => {
    if (!booking?.package?.stays) return { newUpgradeTotal: 0, delta: 0 };
    const adults = booking.travellers?.adults || 1;
    const children = booking.travellers?.children || 0;
    const isPerGroup = booking.package.priceUnit === 'group' || booking.package.priceUnit === 'family';
    const isCouple = booking.package.priceUnit === 'couple';

    let perPaxDelta = 0;
    booking.package.stays.forEach((stay, idx) => {
      if (!stay.hasOptions || !stay.options || stay.options.length === 0) return;
      const chosenOptionId = tempSelectedOptions[idx];
      const opt = stay.options.find(o => o.optionId === chosenOptionId) || stay.options[0];
      perPaxDelta += Number(opt?.priceDifference || 0);
    });

    const newUpgradeTotal = isPerGroup
      ? perPaxDelta
      : isCouple
        ? perPaxDelta * Math.max(1, Math.round((adults + children) / 2))
        : perPaxDelta * (adults + children);
    const delta = newUpgradeTotal - (booking.hotelUpgradeTotal || 0);
    return { newUpgradeTotal, delta };
  };

  const handleSaveHotelOptions = async () => {
    if (!booking?.package?.stays) return;
    setUpdatingHotels(true);
    try {
      const payloadOptions: SelectedHotelOption[] = booking.package.stays.map((stay, idx) => {
        const chosenOptionId = tempSelectedOptions[idx];
        const opt = stay.options?.find(o => o.optionId === chosenOptionId) || stay.options?.[0];
        return {
          stayIndex: idx,
          stayLocation: stay.stayLocation,
          optionId: opt?.optionId || 'default',
          hotelName: opt?.hotelName || stay.hotelName || 'Standard Accommodation',
          hotelRating: opt?.hotelRating ?? stay.hotelRating,
          roomType: opt?.roomType || stay.roomType,
          priceDifferenceApplied: opt?.priceDifference || 0,
        };
      });

      const res = await api.put(`/bookings/${id}/hotel-options`, {
        selectedHotelOptions: payloadOptions,
      });
      alert(`Hotel selections updated successfully! Booking price adjusted by ${formatCurrency(res.data?.priceDelta || 0)}.`);
      setIsEditingHotels(false);
      fetchBooking();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update hotel selections');
    } finally {
      setUpdatingHotels(false);
    }
  };

  const fetchBooking = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/bookings/${id}`);
      setBooking(res?.data || res);
    } catch {
      router.push("/bookings");
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => { fetchBooking(); }, [fetchBooking]);

  async function updateStatus(bookingStatus: string) {
    setUpdatingStatus(true);
    try {
      await api.put(`/bookings/${id}/status`, { bookingStatus });
      fetchBooking();
    } catch { alert("Failed to update status"); }
    finally { setUpdatingStatus(false); }
  }

  async function updatePayment(paymentStatus: string) {
    let payload: any = { paymentStatus };
    if (paymentStatus === 'paid' || paymentStatus === 'partial') {
      const amountStr = window.prompt("Enter Amount Paid (Numbers only):", "");
      if (amountStr === null) return;
      const amount = Number(amountStr);
      if (isNaN(amount) || amount <= 0) return alert("Invalid amount entered. Please enter a valid number.");

      const mode = window.prompt("Enter Payment Mode (e.g., UPI, Cash, NEFT):", "");
      if (mode === null) return;
      const txId = window.prompt("Enter Transaction ID (optional):", "");
      if (txId === null) return;
      const remarks = window.prompt("Enter Remarks (optional):", "");
      if (remarks === null) return;
      payload.financeDetails = { paidAmount: amount, mode, transactionId: txId, remarks };
    }

    setUpdatingPayment(true);
    try {
      await api.put(`/bookings/${id}/status`, payload);
      fetchBooking();
    } catch { alert("Failed to update payment status"); }
    finally { setUpdatingPayment(false); }
  }

  async function updateDates() {
    if (!editTravelDate) return alert("Start date is required");
    if (!dateChangeReason.trim()) return alert("Reason is required");
    setUpdatingDates(true);
    try {
      await api.put(`/bookings/${id}/dates`, { travelDate: editTravelDate, returnDate: editReturnDate, reason: dateChangeReason });
      setIsEditingDates(false);
      setShowDateReasonModal(false);
      setDateChangeReason("");
      fetchBooking();
    } catch {
      alert("Failed to update dates");
    } finally {
      setUpdatingDates(false);
    }
  }

  const handleGeneratePaymentLink = () => {
    if (!booking) return;
    const pendingFin = booking.paymentFinanceStatus === 'pending_approval' ? Math.max(0, Number(booking.financeDetails?.paidAmount) || 0) : 0;
    const onlinePayable = Math.max(0, booking.totalAmount - (booking.paidAmount || 0) - pendingFin);
    setPaymentLinkData({
      amount: onlinePayable > 0 ? onlinePayable.toString() : "0",
      description: `Payment for Booking ${booking.bookingId}`
    });
    setGeneratedPayUrl("");
    setCopiedGeneratedLink(false);
    setShowPaymentLinkModal(true);
  };

  const submitPaymentLink = async () => {
    if (!paymentLinkData || !booking) return;
    const { amount } = paymentLinkData;

    const amountNum = Number(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      alert("Invalid amount");
      return;
    }

    setPaymentLinkLoading(true);
    try {
      const res = await api.post(`/payments/booking-link/${booking._id}`, {
        requestedAmount: amountNum,
      });
      if (res.data?.token) {
        const payUrl = buildClientPayBookingUrl(booking._id, res.data.token);
        setGeneratedPayUrl(payUrl);
        navigator.clipboard.writeText(payUrl).catch(() => { });
        setCopiedGeneratedLink(true);
        setTimeout(() => setCopiedGeneratedLink(false), 2500);
      } else {
        alert("Failed to generate client payment link");
      }
    } catch (error: any) {
      alert(error?.response?.data?.message || error?.message || "Failed to generate link");
    } finally {
      setPaymentLinkLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-[3px] border-cyan-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!booking) return null;

  const user = booking.user;
  const pkg = booking.package;
  const dest = booking.destination;
  const pax = booking.travellers;
  const totalPax = (pax?.adults || 0) + (pax?.children || 0) + (pax?.infants || 0);
  const amountDue = booking.totalAmount - (booking.paidAmount || 0);
  const pendingFinanceAmount = booking.paymentFinanceStatus === 'pending_approval' ? Math.max(0, Number(booking.financeDetails?.paidAmount) || 0) : 0;
  const onlinePayableDue = Math.max(0, amountDue - pendingFinanceAmount);

  return (
    <RoleGuard permission="bookings.view">
      <div className="space-y-5 max-w-6xl mx-auto">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => router.push("/bookings")}
            className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 transition-colors"
          >
            <ArrowLeft size={15} /> Bookings
          </button>
          <ChevronRight size={14} className="text-slate-300" />
          <span className="text-sm font-semibold text-slate-800">{booking.bookingId}</span>
          <span className={`ml-2 px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize ${BOOKING_STATUS_COLORS[booking.bookingStatus] || ""}`}>
            {booking.bookingStatus === 'confirmed' ? 'Guest Confirmed' : booking.bookingStatus === 'staff-confirmed' ? 'Staff Confirmed' : booking.bookingStatus === 'vendor-confirmed' ? 'Vendor Confirmed' : booking.bookingStatus === 'ready-to-go' ? 'Ready To Go' : booking.bookingStatus.replace(/-/g, " ")}
          </span>
        </div>

        {/* Header Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <StatusIcon status={booking.bookingStatus} />
                <h1 className="text-2xl font-bold text-slate-800">{booking.bookingId}</h1>
              </div>
              <p className="text-sm text-slate-400">Created {formatDateTime(booking.createdAt)}</p>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              {canUpdate && (
                <>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-slate-400 font-medium uppercase">Booking Status</label>
                    <select
                      value={booking.bookingStatus}
                      onChange={(e) => updateStatus(e.target.value)}
                      disabled={updatingStatus}
                      className="text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    >
                      {["pending", "confirmed", "staff-confirmed", "vendor-confirmed", "ready-to-go", "in-progress", "completed", "cancelled"].map((s) => (
                        <option key={s} value={s}>{s === 'confirmed' ? 'Guest Confirmed' : s === 'staff-confirmed' ? 'Staff Confirmed' : s === 'vendor-confirmed' ? 'Vendor Confirmed' : s === 'ready-to-go' ? 'Ready To Go' : s.replace(/-/g, " ")}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-slate-400 font-medium uppercase">Payment</label>
                    <div className="flex items-center gap-2">
                      <select
                        value={booking.paymentStatus}
                        onChange={(e) => updatePayment(e.target.value)}
                        disabled={updatingPayment || booking.paymentFinanceStatus === 'pending_approval'}
                        className="text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                      >
                        {["pending", "partial", "paid", "refunded"].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                      {booking.paymentFinanceStatus === 'pending_approval' && (
                        <span className="text-[10px] bg-amber-100 text-amber-700 font-bold px-2 py-1 rounded-full whitespace-nowrap">
                          Pending Approval
                        </span>
                      )}
                    </div>
                  </div>
                </>
              )}
              <button
                type="button"
                onClick={() => setActiveTab((prev) => (prev === "invoice" ? "overview" : "invoice"))}
                className={`flex items-center gap-1.5 px-3 py-2 text-sm font-semibold rounded-xl border transition-colors cursor-pointer self-end ${activeTab === "invoice"
                    ? "bg-[#004d5e] text-white border-[#004d5e]"
                    : "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200"
                  }`}
                title="View, edit GST & download Tax Invoice"
              >
                <Receipt size={15} />
                <span>Tax Invoice</span>
              </button>
              <button
                type="button"
                onClick={() => generateBookingPdf(booking as any)}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-xl border border-slate-200 transition-colors cursor-pointer self-end"
                title="Download Booking Voucher PDF"
              >
                <Download size={15} />
                <span>Download PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setShowRefundCoinsModal(true)}
                className="flex items-center gap-1.5 px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 text-sm font-semibold rounded-xl border border-amber-200 transition-colors cursor-pointer self-end"
                title="Testing simulation only — not functional yet"
              >
                <Coins size={15} className="text-amber-600" />
                <span>Refund to Coins</span>
                <span className="px-1.5 py-0.5 rounded bg-amber-500 text-white text-[9px] font-bold uppercase tracking-wider">
                  TEST
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-max">
          <button
            type="button"
            onClick={() => setActiveTab("overview")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${activeTab === "overview" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-700"
              }`}
          >
            <FileText size={14} /> Booking Details
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("invoice")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${activeTab === "invoice" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-700"
              }`}
          >
            <Receipt size={14} /> Tax Invoice &amp; GST
          </button>
        </div>

        {activeTab === "invoice" ? (
          <AdminTaxInvoicePanel
            defaultDraft={buildTaxInvoiceFromBooking(booking, booking.taxInvoice?.itemDisplayMode || "category")}
            buildDraftForMode={(mode) => buildTaxInvoiceFromBooking(booking, mode)}
            savedConfig={booking.taxInvoice || booking.operationSummary?.taxInvoice}
            contextLabel="Booking"
            onSave={canUpdate ? async (invoiceData) => {
              await api.put(`/bookings/${booking._id}/tax-invoice`, { taxInvoice: invoiceData });
              await fetchBooking();
            } : undefined}
          />
        ) : (
          /* 2-column layout */
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

            {/* ─── LEFT (2/3): main content ───────────────────────── */}
            <div className="lg:col-span-2 space-y-5">

              {/* Package + Destination */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">Trip Details</p>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <Package size={16} className="text-cyan-500 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{pkg?.name}</p>
                      {pkg?.duration && (
                        <p className="text-xs text-slate-400">{pkg.duration.nights}N / {pkg.duration.days}D</p>
                      )}
                    </div>
                  </div>
                  {(dest || (pkg as any)?.customDestinationText) && (
                    <div className="flex items-center gap-3">
                      <MapPin size={16} className="text-slate-400 shrink-0" />
                      <p className="text-sm text-slate-600">{dest?.name || (pkg as any)?.customDestinationText}</p>
                    </div>
                  )}
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <Calendar size={16} className="text-slate-400 shrink-0 mt-0.5" />
                      {!isEditingDates ? (
                        <p className="text-sm text-slate-600">
                          {formatDate(booking.travelDate)}
                          {booking.returnDate && ` → ${formatDate(booking.returnDate)}`}
                        </p>
                      ) : (
                        <div className="flex flex-col gap-2">
                          <div className="flex items-center gap-2">
                            <label className="text-xs text-slate-500 w-12">Start:</label>
                            <input type="date" value={editTravelDate} onChange={e => {
                              const newStart = e.target.value;
                              if (editTravelDate && editReturnDate && newStart) {
                                const oldMs = new Date(editTravelDate).getTime();
                                const newMs = new Date(newStart).getTime();
                                const retMs = new Date(editReturnDate).getTime();
                                if (!isNaN(oldMs) && !isNaN(newMs) && !isNaN(retMs) && retMs >= oldMs) {
                                  setEditReturnDate(new Date(retMs + (newMs - oldMs)).toISOString().split('T')[0]);
                                }
                              }
                              setEditTravelDate(newStart);
                            }} className="text-sm border border-slate-200 rounded px-2 py-1" />
                          </div>
                          <div className="flex items-center gap-2">
                            <label className="text-xs text-slate-500 w-12">Return:</label>
                            <input type="date" value={editReturnDate} onChange={e => setEditReturnDate(e.target.value)} className="text-sm border border-slate-200 rounded px-2 py-1" />
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <button onClick={() => setShowDateReasonModal(true)} disabled={updatingDates} className="text-xs bg-cyan-600 text-white px-3 py-1 rounded hover:bg-cyan-700">Next</button>
                            <button onClick={() => setIsEditingDates(false)} className="text-xs bg-slate-100 text-slate-600 px-3 py-1 rounded hover:bg-slate-200">Cancel</button>
                          </div>
                        </div>
                      )}
                    </div>
                    {canEditDates && !isEditingDates && (
                      <button
                        onClick={() => {
                          setEditTravelDate(booking.travelDate?.split('T')[0] || "");
                          setEditReturnDate(booking.returnDate?.split('T')[0] || "");
                          setIsEditingDates(true);
                        }}
                        className="text-xs font-semibold text-cyan-600 hover:text-cyan-700 underline underline-offset-2 shrink-0"
                      >
                        Edit Dates
                      </button>
                    )}
                  </div>

                  {booking.dateChangeHistory && booking.dateChangeHistory.length > 0 && (
                    <div className="mt-4 p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-2">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Date Change History</p>
                      {booking.dateChangeHistory.map((h, i) => (
                        <div key={i} className="text-xs text-slate-600 border-l-2 border-slate-300 pl-2">
                          <p>Changed from <b>{formatDate(h.oldDate)}</b> to <b>{formatDate(h.newDate)}</b></p>
                          <p className="italic text-slate-400">"{h.reason}"</p>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center gap-3">
                    <Users size={16} className="text-slate-400 shrink-0" />
                    <p className="text-sm text-slate-600">
                      {pax?.adults > 0 && `${pax.adults} Adult${pax.adults > 1 ? "s" : ""}`}
                      {pax?.children > 0 && ` · ${pax.children} Child${pax.children > 1 ? "ren" : ""}`}
                      {pax?.infants > 0 && ` · ${pax.infants} Infant${pax.infants > 1 ? "s" : ""}`}
                      <span className="text-slate-400 ml-1">({totalPax} total pax)</span>
                    </p>
                  </div>
                  {booking.specialRequests && (
                    <div className="flex items-start gap-3">
                      <MessageSquare size={16} className="text-slate-400 mt-0.5 shrink-0" />
                      <p className="text-sm text-slate-500 italic">"{booking.specialRequests}"</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Package Accommodations & Hotel Options */}
              {booking.package?.stays && booking.package.stays.length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Building2 size={16} className="text-cyan-600" />
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Accommodations & Hotels ({booking.package.stays.length})
                      </p>
                    </div>
                    {canUpdate && booking.package.stays.some(s => s.hasOptions && s.options && s.options.length > 1) && (
                      !isEditingHotels ? (
                        <button
                          type="button"
                          onClick={initEditingHotels}
                          className="flex items-center gap-1.5 text-xs font-semibold text-cyan-600 hover:text-cyan-700 bg-cyan-50 hover:bg-cyan-100 px-3 py-1.5 rounded-lg transition-colors"
                        >
                          <Edit2 size={12} /> Change Hotel Selection
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setIsEditingHotels(false)}
                          className="text-xs font-semibold text-slate-500 hover:text-slate-700 bg-slate-100 px-3 py-1.5 rounded-lg transition-colors"
                        >
                          Cancel
                        </button>
                      )
                    )}
                  </div>

                  <div className="space-y-4">
                    {booking.package.stays.map((stay, idx) => {
                      const selected = booking.selectedHotelOptions?.find(s => s.stayIndex === idx);
                      const currentChosenOptionId = tempSelectedOptions[idx] || selected?.optionId;

                      return (
                        <div key={idx} className="p-4 rounded-xl border border-slate-100 bg-slate-50/60 space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-full bg-cyan-100 text-cyan-700 font-bold text-xs flex items-center justify-center">
                                {idx + 1}
                              </span>
                              <span className="text-sm font-bold text-slate-800">{stay.stayLocation}</span>
                              {stay.nights && (
                                <span className="text-xs text-slate-400">({stay.nights} {stay.nights > 1 ? "Nights" : "Night"})</span>
                              )}
                            </div>
                            {stay.hasOptions && stay.options && stay.options.length > 1 && (
                              <span className="text-[11px] font-medium text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                                {stay.options.length} options available
                              </span>
                            )}
                          </div>

                          {!isEditingHotels ? (
                            /* View Mode */
                            <div className="flex items-center justify-between flex-wrap gap-2 pt-1 border-t border-slate-200/60">
                              <div>
                                <p className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
                                  <Building2 size={14} className="text-slate-400" />
                                  {selected?.hotelName || stay.hotelName || "Standard Accommodation"}
                                </p>
                                <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                                  {(selected?.hotelRating || stay.hotelRating) && (
                                    <span className="flex items-center gap-1 text-amber-500 font-semibold">
                                      <Star size={12} className="fill-amber-400 text-amber-400" />
                                      {selected?.hotelRating || stay.hotelRating} Star
                                    </span>
                                  )}
                                  {(selected?.roomType || stay.roomType) && (
                                    <span className="flex items-center gap-1 text-slate-600">
                                      <BedDouble size={12} className="text-slate-400" />
                                      {selected?.roomType || stay.roomType}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div>
                                {selected && selected.priceDifferenceApplied > 0 ? (
                                  <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded-full">
                                    +₹{selected.priceDifferenceApplied.toLocaleString()} / person upgrade
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                                    Included (Base Hotel)
                                  </span>
                                )}
                              </div>
                            </div>
                          ) : (
                            /* Edit Mode for this stay */
                            <div className="space-y-2 pt-2 border-t border-slate-200">
                              {stay.hasOptions && stay.options && stay.options.length > 1 ? (
                                stay.options.map(opt => {
                                  const isSelected = currentChosenOptionId === opt.optionId;
                                  return (
                                    <label
                                      key={opt.optionId}
                                      onClick={() => setTempSelectedOptions(prev => ({ ...prev, [idx]: opt.optionId }))}
                                      className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${isSelected
                                        ? "bg-white border-cyan-500 shadow-sm ring-2 ring-cyan-500/20"
                                        : "bg-white/60 border-slate-200 hover:border-slate-300"
                                        }`}
                                    >
                                      <div className="flex items-center gap-3">
                                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${isSelected ? "border-cyan-600 bg-cyan-600 text-white" : "border-slate-300"
                                          }`}>
                                          {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                                        </div>
                                        <div>
                                          <p className="text-sm font-semibold text-slate-800">{opt.hotelName}</p>
                                          <div className="flex items-center gap-3 text-xs text-slate-500 mt-0.5">
                                            {opt.hotelRating && (
                                              <span className="flex items-center gap-0.5 text-amber-500 font-semibold">
                                                <Star size={11} className="fill-amber-400 text-amber-400" />
                                                {opt.hotelRating} Star
                                              </span>
                                            )}
                                            {opt.roomType && (
                                              <span className="flex items-center gap-1 text-slate-600">
                                                <BedDouble size={11} className="text-slate-400" />
                                                {opt.roomType}
                                              </span>
                                            )}
                                            {opt.description && (
                                              <span className="text-slate-400 truncate max-w-xs">{opt.description}</span>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                      <div>
                                        {opt.priceDifference > 0 ? (
                                          <span className="text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded-full">
                                            +₹{opt.priceDifference.toLocaleString()} / person
                                          </span>
                                        ) : (
                                          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                                            Included (₹0)
                                          </span>
                                        )}
                                      </div>
                                    </label>
                                  );
                                })
                              ) : (
                                <p className="text-xs text-slate-500 italic">No alternative hotel options for this location.</p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Edit Mode Summary and Action Bar */}
                  {isEditingHotels && (
                    <div className="mt-5 pt-4 border-t border-slate-200 bg-cyan-50/60 -mx-5 -mb-5 p-5 rounded-b-2xl">
                      {(() => {
                        const { newUpgradeTotal, delta } = calculatePreviewDifference();
                        return (
                          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                            <div className="space-y-1 text-center sm:text-left">
                              <p className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                                Price Recalculation Preview
                              </p>
                              <p className="text-xs text-slate-500">
                                New Hotel Upgrade Total: <span className="font-bold text-slate-800">{formatCurrency(newUpgradeTotal)}</span>
                                {" "}• Net Price Delta:{" "}
                                <span className={`font-bold ${delta > 0 ? "text-indigo-600" : delta < 0 ? "text-emerald-600" : "text-slate-600"}`}>
                                  {delta > 0 ? `+${formatCurrency(delta)}` : formatCurrency(delta)}
                                </span>
                              </p>
                              <p className="text-xs text-slate-600">
                                New Booking Total: <span className="font-extrabold text-cyan-800">{formatCurrency(booking.totalAmount + delta)}</span>
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setIsEditingHotels(false)}
                                disabled={updatingHotels}
                                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-xl transition-colors"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={handleSaveHotelOptions}
                                disabled={updatingHotels}
                                className="px-5 py-2 bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold rounded-xl transition-colors shadow-sm disabled:opacity-50 flex items-center gap-1.5"
                              >
                                {updatingHotels ? "Updating..." : "Save Selection"}
                              </button>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              )}

              {/* Primary Traveller */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">Primary Traveller</p>
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-10 h-10 rounded-full bg-cyan-100 flex items-center justify-center font-bold text-cyan-700 text-sm">
                    {booking.primaryTraveller?.firstName?.[0] || booking.user?.firstName?.[0] || "?"}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      {booking.primaryTraveller?.firstName
                        ? `${booking.primaryTraveller.firstName} ${booking.primaryTraveller.lastName}`
                        : `${booking.user?.firstName} ${booking.user?.lastName}`}
                    </p>
                    <p className="text-xs text-slate-400">Primary Contact</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <a
                    href={`mailto:${booking.primaryTraveller?.email || booking.user?.email}`}
                    className="flex items-center gap-2 text-sm text-slate-600 hover:text-cyan-600 transition-colors"
                  >
                    <Mail size={13} className="text-slate-400" />
                    {booking.primaryTraveller?.email || booking.user?.email}
                  </a>
                  {(booking.primaryTraveller?.phone || booking.user?.phone) && (
                    <a
                      href={`tel:${booking.primaryTraveller?.phone || booking.user?.phone}`}
                      className="flex items-center gap-2 text-sm text-slate-600 hover:text-emerald-600 transition-colors"
                    >
                      <Phone size={13} className="text-slate-400" />
                      {booking.primaryTraveller?.phone || booking.user?.phone}
                    </a>
                  )}
                  {booking.primaryTraveller?.panCard && (
                    <div className="flex items-center gap-2 text-sm text-slate-600 mt-2 p-2 bg-slate-50 border border-slate-100 rounded">
                      <span className="font-semibold">PAN:</span> {booking.primaryTraveller.panCard}
                    </div>
                  )}
                  {booking.primaryTraveller?.passportNumber && (
                    <div className="text-sm text-slate-600 mt-2 p-2 bg-slate-50 border border-slate-100 rounded space-y-1">
                      <p><span className="font-semibold">Passport:</span> {booking.primaryTraveller.passportNumber}</p>
                      <div className="flex gap-4 text-xs text-slate-500">
                        {booking.primaryTraveller.passportExpiry && (
                          <span>Exp: {formatDate(booking.primaryTraveller.passportExpiry)}</span>
                        )}
                        {booking.primaryTraveller.issuingCountry && (
                          <span>Country: {booking.primaryTraveller.issuingCountry}</span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Traveller Details */}
              {booking.travellersDetails?.length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">
                    Added Travellers ({booking.travellersDetails.length})
                  </p>
                  <div className="space-y-2">
                    {booking.travellersDetails.map((t: any, i: number) => (
                      <div key={i} className="py-3 border-b border-slate-50 last:border-0">
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-3">
                            <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-500">
                              {i + 1}
                            </div>
                            <p className="text-sm font-medium text-slate-700">{t.name || "—"}</p>
                          </div>
                          <div className="flex items-center gap-2 text-xs flex-wrap">
                            {t.dob && (
                              <span className="text-slate-600 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded font-mono">
                                DOB: {new Date(t.dob).toLocaleDateString()}
                              </span>
                            )}
                            {(() => {
                              const displayAge = t.age ?? (t.dob ? calculateAgeFromDob(t.dob) : undefined);
                              return displayAge !== undefined && displayAge !== null && displayAge !== '' ? (
                                <span className="font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                                  Age: {displayAge} yrs
                                </span>
                              ) : null;
                            })()}
                            {t.gender && (
                              <span className="px-2 py-0.5 rounded-full font-semibold capitalize bg-purple-50 text-purple-700 border border-purple-100">
                                {t.gender}
                              </span>
                            )}
                            <span className={`px-2 py-0.5 rounded-full font-semibold capitalize ${t.type === "adult" ? "bg-slate-100 text-slate-600" :
                              t.type === "child" ? "bg-amber-100 text-amber-700" :
                                "bg-blue-100 text-blue-700"
                              }`}>{t.type}</span>
                          </div>
                        </div>
                        {t.passportNumber && (
                          <div className="ml-10 mt-1 flex flex-wrap gap-4 text-xs text-slate-500 bg-slate-50 px-3 py-1.5 rounded border border-slate-100">
                            <p><span className="font-semibold">Passport:</span> {t.passportNumber}</p>
                            {t.passportExpiry && <p><span className="font-semibold">Expiry:</span> {new Date(t.passportExpiry).toLocaleDateString()}</p>}
                            {t.issuingCountry && <p><span className="font-semibold">Country:</span> {t.issuingCountry}</p>}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Payment History */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">Payment History</p>
                {booking.paymentHistory?.length > 0 ? (
                  <div className="space-y-2">
                    {booking.paymentHistory.map((p, i) => (
                      <div key={i} className="flex items-center justify-between py-2.5 border-b border-slate-50 last:border-0">
                        <div>
                          <p className="text-sm font-medium text-slate-700">{formatCurrency(p.amount)}</p>
                          <p className="text-xs text-slate-400">{p.method} {p.transactionId && `· ${p.transactionId}`}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-slate-400">{formatDate(p.date)}</p>
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize ${p.status === "success" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                            }`}>{p.status}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-400 text-center py-4">No payment records yet</p>
                )}
              </div>

              {/* Cancellation info */}
              {booking.bookingStatus === "cancelled" && booking.cancellationReason && (
                <div className="bg-red-50 rounded-2xl border border-red-200 p-5">
                  <div className="flex items-center gap-2 mb-2">
                    <XCircle size={16} className="text-red-500" />
                    <p className="text-sm font-semibold text-red-700">Cancellation Reason</p>
                  </div>
                  <p className="text-sm text-red-600">{booking.cancellationReason}</p>
                  {booking.cancelledAt && (
                    <p className="text-xs text-red-400 mt-1">Cancelled on {formatDate(booking.cancelledAt)}</p>
                  )}
                </div>
              )}
            </div>

            {/* ─── RIGHT (1/3): sidebar ───────────────────────────── */}
            <div className="space-y-4">

              {/* Payment summary */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">Payment Summary</p>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-500">Total Amount</span>
                    <span className="text-sm font-bold text-slate-800">{formatCurrency(booking.totalAmount)}</span>
                  </div>
                  {booking.hotelUpgradeTotal !== undefined && booking.hotelUpgradeTotal > 0 && (
                    <div className="flex justify-between items-center text-xs text-indigo-700 bg-indigo-50 px-2.5 py-1.5 rounded-lg border border-indigo-100">
                      <span className="font-medium flex items-center gap-1.5">
                        <Building2 size={13} /> Hotel Upgrades
                      </span>
                      <span className="font-bold">+{formatCurrency(booking.hotelUpgradeTotal)}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-500">Amount Paid</span>
                    <span className="text-sm font-semibold text-emerald-600">{formatCurrency(booking.paidAmount || 0)}</span>
                  </div>
                  {amountDue > 0 && (
                    <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                      <span className="text-sm font-semibold text-amber-600">Amount Due</span>
                      <span className="text-sm font-bold text-amber-600">{formatCurrency(amountDue)}</span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold capitalize ${PAYMENT_STATUS_COLORS[booking.paymentStatus] || ""}`}>
                      <CreditCard size={12} />
                      {booking.paymentStatus}
                    </span>
                    {onlinePayableDue > 0 && booking.bookingStatus !== 'cancelled' && (
                      <button
                        onClick={handleGeneratePaymentLink}
                        className="text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-full transition-colors flex items-center gap-1.5"
                      >
                        <LinkIcon size={12} /> Generate Link
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Customer (account user) */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Account</p>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center font-bold text-indigo-700 text-sm">
                    {booking.user?.firstName?.[0] || "U"}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{booking.user?.firstName} {booking.user?.lastName}</p>
                    <p className="text-xs text-slate-400">Customer</p>
                  </div>
                </div>
                <a href={`mailto:${booking.user?.email}`} className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-cyan-600 mb-1">
                  <Mail size={11} /> {booking.user?.email}
                </a>
                {booking.user?.phone && (
                  <a href={`tel:${booking.user?.phone}`} className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-emerald-600">
                    <Phone size={11} /> {booking.user?.phone}
                  </a>
                )}

                {/* Simulated Let's Live Coins Preview for this Guest */}
                {(() => {
                  const wallet = getWalletForUser(coinSimState, {
                    _id: booking.user?._id,
                    email: booking.user?.email || booking.primaryTraveller?.email,
                    name: booking.user ? `${booking.user.firstName} ${booking.user.lastName}` : undefined,
                    phone: booking.user?.phone || booking.primaryTraveller?.phone,
                  });
                  return (
                    <div className="mt-3.5 pt-3.5 border-t border-slate-100 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 flex items-center gap-1">
                          <Coins size={11} /> Coins Wallet
                          <span className="px-1 py-0.5 rounded bg-amber-500 text-white text-[8px] font-bold uppercase">
                            TEST
                          </span>
                        </span>
                        <span className="text-xs font-extrabold text-amber-700">
                          {wallet.balance.toLocaleString("en-IN")} Coins
                        </span>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setShowRefundCoinsModal(true)}
                          className="flex-1 py-1.5 px-2 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-[11px] font-semibold text-amber-800 cursor-pointer"
                        >
                          Credit Refund
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowCoinsWalletModal(true)}
                          className="flex-1 py-1.5 px-2 rounded-lg bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 text-[11px] font-semibold text-cyan-800 inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Wallet size={11} /> Checkout Sim
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Links */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Quick Links</p>
                {pkg?._id && (
                  <Link
                    href={`/packages/${pkg._id}`}
                    className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 text-sm text-slate-600 hover:text-slate-800"
                  >
                    <span className="flex items-center gap-2"><Package size={13} /> View Package</span>
                    <ExternalLink size={12} className="text-slate-300" />
                  </Link>
                )}
                {booking.enquiry && (
                  <Link
                    href={`/enquiries/${typeof booking.enquiry === 'object' ? booking.enquiry._id : booking.enquiry}`}
                    className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 text-sm text-slate-600 hover:text-slate-800"
                  >
                    <span className="flex items-center gap-2"><MessageSquare size={13} /> View Enquiry</span>
                    <ExternalLink size={12} className="text-slate-300" />
                  </Link>
                )}
              </div>

              {/* Meta */}
              <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 text-xs text-slate-400 space-y-1">
                <p className="font-semibold text-slate-500 mb-2">Booking Info</p>
                <p>Created: {formatDateTime(booking.createdAt)}</p>
                <p>Updated: {formatDateTime(booking.updatedAt)}</p>
                <p className="font-mono text-[10px] break-all mt-2">{booking._id}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Payment Link Modal */}
      {showPaymentLinkModal && paymentLinkData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-800">Send Client Pay Link</h3>
                <p className="text-xs text-slate-400">Client reviews pre-filled details &amp; pays (no login or forms)</p>
              </div>
              <button onClick={() => setShowPaymentLinkModal(false)} className="text-slate-400 hover:text-slate-600">&times;</button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Amount to Request (₹)</label>
                <input
                  type="number"
                  value={paymentLinkData.amount}
                  onChange={(e) => {
                    setPaymentLinkData({ ...paymentLinkData, amount: e.target.value });
                    setGeneratedPayUrl("");
                  }}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              {generatedPayUrl && (() => {
                const customerName = booking?.primaryTraveller?.firstName
                  ? `${booking.primaryTraveller.firstName} ${booking.primaryTraveller.lastName || ''}`.trim()
                  : `${booking?.user?.firstName || ''} ${booking?.user?.lastName || ''}`.trim();
                const waUrl = buildClientPayWhatsAppUrl({
                  customerName,
                  phone: booking?.primaryTraveller?.phone || booking?.user?.phone,
                  packageName: pkg?.name || 'Holiday Package',
                  bookingCode: booking?.bookingId,
                  amount: Number(paymentLinkData.amount || 0),
                  url: generatedPayUrl,
                });
                return (
                  <div className="p-3.5 bg-cyan-50 border border-cyan-200 rounded-xl space-y-2.5">
                    <p className="text-[11px] font-bold text-cyan-900 uppercase tracking-wider">Link Ready to Share</p>
                    <input
                      type="text"
                      readOnly
                      value={generatedPayUrl}
                      className="w-full px-2.5 py-1.5 bg-white border border-cyan-200 rounded-lg text-xs font-mono text-slate-700"
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(generatedPayUrl).catch(() => { });
                          setCopiedGeneratedLink(true);
                          setTimeout(() => setCopiedGeneratedLink(false), 2000);
                        }}
                        className="flex items-center justify-center gap-1 px-2.5 py-2 bg-white border border-cyan-300 text-cyan-800 rounded-lg text-xs font-bold hover:bg-cyan-100"
                      >
                        <Copy size={12} /> {copiedGeneratedLink ? "Copied!" : "Copy"}
                      </button>
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-1 px-2.5 py-2 bg-green-600 text-white rounded-lg text-xs font-bold hover:bg-green-700"
                      >
                        <MessageCircle size={12} /> WhatsApp
                      </a>
                      <a
                        href={generatedPayUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-1 px-2.5 py-2 bg-slate-800 text-white rounded-lg text-xs font-bold hover:bg-slate-900"
                      >
                        <ExternalLink size={12} /> Preview
                      </a>
                    </div>
                  </div>
                );
              })()}
            </div>
            <div className="p-5 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
              <button onClick={() => setShowPaymentLinkModal(false)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg transition-colors">Close</button>
              <button onClick={submitPaymentLink} disabled={paymentLinkLoading} className="px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2">
                {paymentLinkLoading ? "Generating..." : generatedPayUrl ? "Update Amount & Link" : "Generate Client Link"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Date Change Reason Modal */}
      {showDateReasonModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-800">Reason for Date Change</h3>
              <button onClick={() => setShowDateReasonModal(false)} className="text-slate-400 hover:text-slate-600">&times;</button>
            </div>
            <div className="p-5">
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Please provide a reason</label>
              <textarea
                value={dateChangeReason}
                onChange={(e) => setDateChangeReason(e.target.value)}
                placeholder="e.g. User requested via phone, Flight cancelled, Calamity..."
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500 min-h-[100px]"
              />
            </div>
            <div className="p-5 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
              <button onClick={() => setShowDateReasonModal(false)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg transition-colors">Cancel</button>
              <button onClick={updateDates} disabled={updatingDates || !dateChangeReason.trim()} className="px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2">
                {updatingDates ? "Saving..." : "Confirm Date Change"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showRefundCoinsModal && (
        <RefundToCoinsModal
          userId={booking.user?._id || booking._id}
          userName={
            booking.user
              ? `${booking.user.firstName} ${booking.user.lastName}`
              : `${booking.primaryTraveller?.firstName || ""} ${booking.primaryTraveller?.lastName || ""}`.trim()
          }
          userEmail={booking.user?.email || booking.primaryTraveller?.email || "customer@example.com"}
          userPhone={booking.user?.phone || booking.primaryTraveller?.phone}
          bookingRef={booking.bookingId}
          packageTitle={pkg?.name}
          defaultAmount={booking.paidAmount || booking.totalAmount || 15000}
          onCredited={(next) => setCoinSimState(next)}
          onClose={() => setShowRefundCoinsModal(false)}
        />
      )}

      {showCoinsWalletModal && (
        <CoinsWalletAndCheckoutModal
          user={{
            _id: booking.user?._id || booking._id,
            email: booking.user?.email || booking.primaryTraveller?.email,
            name: booking.user
              ? `${booking.user.firstName} ${booking.user.lastName}`
              : `${booking.primaryTraveller?.firstName || ""} ${booking.primaryTraveller?.lastName || ""}`.trim(),
            phone: booking.user?.phone || booking.primaryTraveller?.phone,
          }}
          onStateChange={(next) => setCoinSimState(next)}
          onClose={() => setShowCoinsWalletModal(false)}
        />
      )}
    </RoleGuard>
  );
}
