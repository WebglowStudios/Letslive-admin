"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, IndianRupee, Sparkles } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { MicroTestingBanner } from "@/components/micro-bookings/MicroTestingBanner";
import { ServiceIcon } from "@/components/micro-bookings/MicroVoucherModal";
import {
  MicroBookingRecord,
  MicroServiceType,
  SERVICE_CONFIG,
  loadPreviewMicroBookings,
  savePreviewMicroBookings,
} from "@/components/micro-bookings/mockData";

const DYNAMIC_FIELDS: Record<
  MicroServiceType,
  { key: string; label: string; placeholder: string; required?: boolean }[]
> = {
  flight: [
    { key: "airline", label: "Airline Name", placeholder: "e.g. Air India", required: true },
    { key: "flightNumber", label: "Flight Number", placeholder: "e.g. AI-806", required: true },
    { key: "pnr", label: "Airline PNR", placeholder: "e.g. Q7L2MP", required: true },
    { key: "from", label: "Departure Airport", placeholder: "e.g. New Delhi (DEL) T3", required: true },
    { key: "to", label: "Arrival Airport", placeholder: "e.g. Dubai (DXB) T1", required: true },
    { key: "schedule", label: "Flight Schedule (Dep → Arr)", placeholder: "e.g. 22 Dec · 08:15 AM → 10:45 AM", required: true },
    { key: "baggage", label: "Baggage Allowance", placeholder: "e.g. 30 kg Check-in · 7 kg Cabin" },
    { key: "seats", label: "Seat Numbers & Cabin", placeholder: "e.g. 12A (Window), 12B · Economy" },
  ],
  hotel: [
    { key: "hotelName", label: "Hotel / Resort Name", placeholder: "e.g. ITC Grand Chola", required: true },
    { key: "city", label: "City / Destination", placeholder: "e.g. Chennai, Tamil Nadu", required: true },
    { key: "checkIn", label: "Check-In Date & Time", placeholder: "e.g. 20 Dec 2026 (02:00 PM)", required: true },
    { key: "checkOut", label: "Check-Out Date & Time", placeholder: "e.g. 22 Dec 2026 (11:00 AM)", required: true },
    { key: "roomCategories", label: "Room Categories & Count", placeholder: "e.g. 2x Deluxe King Room", required: true },
    { key: "mealPlan", label: "Meal Plan", placeholder: "e.g. CP (Daily Breakfast)" },
    { key: "confirmationNo", label: "Hotel Confirmation Number", placeholder: "e.g. ITC-992018", required: true },
    { key: "nights", label: "Total Nights", placeholder: "e.g. 2 Nights" },
  ],
  activity: [
    { key: "activityName", label: "Activity / Sightseeing Title", placeholder: "e.g. Desert Safari Premium", required: true },
    { key: "venue", label: "Venue / Meeting Point", placeholder: "e.g. Dubai Conservation Reserve", required: true },
    { key: "date", label: "Activity Date", placeholder: "e.g. 29 Dec 2026", required: true },
    { key: "timeSlot", label: "Time Slot", placeholder: "e.g. 03:30 PM – 09:30 PM", required: true },
    { key: "inclusions", label: "Inclusions", placeholder: "e.g. 4x4 Dune Bashing, BBQ Dinner, Transfers" },
    { key: "ticketCode", label: "QR / E-Ticket Code", placeholder: "e.g. RAYNA-77310-DXB", required: true },
  ],
  train: [
    { key: "trainNameNo", label: "Train Name & Number", placeholder: "e.g. 12951 Mumbai Rajdhani Express", required: true },
    { key: "pnr", label: "IRCTC PNR", placeholder: "e.g. 241-7789021", required: true },
    { key: "from", label: "Boarding Station", placeholder: "e.g. Mumbai Central (MMCT)", required: true },
    { key: "to", label: "Destination Station", placeholder: "e.g. New Delhi (NDLS)", required: true },
    { key: "schedule", label: "Departure → Arrival Schedule", placeholder: "e.g. 19 Dec · 05:00 PM → 08:32 AM", required: true },
    { key: "travelClass", label: "Class", placeholder: "e.g. 2A (AC 2-Tier)", required: true },
    { key: "coachBerth", label: "Coach & Berth / Seat", placeholder: "e.g. Coach A2 · 19 LB, 21 LB", required: true },
  ],
  cab: [
    { key: "pickup", label: "Pickup Location", placeholder: "e.g. Mumbai Airport (BOM) T2 Arrivals", required: true },
    { key: "drop", label: "Drop Location", placeholder: "e.g. Radisson Blu, Lonavala", required: true },
    { key: "dateTime", label: "Pickup Date & Time", placeholder: "e.g. 21 Dec 2026 · 10:00 AM", required: true },
    { key: "vehicleType", label: "Vehicle Type", placeholder: "e.g. Toyota Innova Crysta AC", required: true },
    { key: "driverName", label: "Driver Name", placeholder: "e.g. Rajesh Patil" },
    { key: "driverPhone", label: "Driver Phone", placeholder: "e.g. +91 98210 11223" },
    { key: "vehicleNumber", label: "Vehicle Registration No.", placeholder: "e.g. MH-01-XY-9081" },
  ],
};

export default function NewMicroBookingPage() {
  const router = useRouter();
  const [serviceType, setServiceType] = useState<MicroServiceType>("flight");
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [pax, setPax] = useState("2");
  const [serviceDate, setServiceDate] = useState("2026-12-22");
  const [salesperson, setSalesperson] = useState("Shubham Verma");
  const [opsAssignee, setOpsAssignee] = useState("Aditi Rao");
  const [vendorName, setVendorName] = useState("");
  const [vendorCost, setVendorCost] = useState("10000");
  const [sellingPrice, setSellingPrice] = useState("12000");
  const [initialPaid, setInitialPaid] = useState("12000");
  const [paymentMode, setPaymentMode] = useState("Razorpay Link");
  const [notes, setNotes] = useState("");
  const [details, setDetails] = useState<Record<string, string>>({});

  const costNum = Number(vendorCost) || 0;
  const sellNum = Number(sellingPrice) || 0;
  const profit = sellNum - costNum;
  const marginPct = sellNum > 0 ? Math.round((profit / sellNum) * 100) : 0;

  function handleDetailChange(key: string, value: string) {
    setDetails((prev) => ({ ...prev, [key]: value }));
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const existing = loadPreviewMicroBookings();
    const seq = 106 + existing.length;
    const id = `MB-2026-0${seq}`;

    const resolvedDetails: Record<string, string> = {};
    DYNAMIC_FIELDS[serviceType].forEach((f) => {
      resolvedDetails[f.key] =
        (details[f.key] || "").trim() || f.placeholder.replace(/^e\.g\.\s*/i, "");
    });

    let title = "";
    if (serviceType === "flight") {
      title = `${resolvedDetails.airline} ${resolvedDetails.flightNumber} · ${resolvedDetails.from} → ${resolvedDetails.to}`;
    } else if (serviceType === "hotel") {
      title = `${resolvedDetails.hotelName}, ${resolvedDetails.city}`;
    } else if (serviceType === "activity") {
      title = resolvedDetails.activityName;
    } else if (serviceType === "train") {
      title = `${resolvedDetails.trainNameNo} · ${resolvedDetails.from} → ${resolvedDetails.to}`;
    } else {
      title = `${resolvedDetails.pickup} → ${resolvedDetails.drop}`;
    }

    const paidNum = Math.min(sellNum, Math.max(0, Number(initialPaid) || 0));
    const isManual = paymentMode !== "Razorpay Link";

    const newRecord: MicroBookingRecord = {
      id,
      shortCode: `m/mb0${seq}`,
      serviceType,
      title,
      guestName: guestName.trim() || "Preview Guest",
      guestPhone: guestPhone.trim() || "+91 98000 00000",
      guestEmail: guestEmail.trim(),
      pax: Number(pax) || 1,
      serviceDate,
      status: paidNum > 0 && isManual ? "in-progress" : "voucher-issued",
      salesperson,
      opsAssignee,
      vendorName: vendorName.trim() || "Direct Contracting Vendor",
      sellingPrice: sellNum,
      vendorCost: costNum,
      vendorPaid: 0,
      paymentLink: `https://rzp.io/l/mb-0${seq}-preview`,
      createdAt: new Date().toISOString(),
      details: resolvedDetails,
      customerPayments:
        paidNum > 0
          ? [
              {
                id: `CP-${seq}-1`,
                milestone: paidNum >= sellNum ? "Full Service Payment" : "Advance Deposit",
                amount: sellNum,
                paidAmount: paidNum,
                mode: paymentMode,
                transactionId: isManual ? `UTR-${seq}8921` : `pay_preview_${seq}`,
                financeStatus: isManual ? "pending_approval" : "approved",
                date: new Date().toISOString().split("T")[0],
              },
            ]
          : [
              {
                id: `CP-${seq}-1`,
                milestone: "Full Service Invoice",
                amount: sellNum,
                paidAmount: 0,
                mode: "Razorpay Link",
                transactionId: "",
                financeStatus: "none",
                date: serviceDate,
              },
            ],
      notes: notes.trim() || undefined,
    };

    savePreviewMicroBookings([newRecord, ...existing]);
    router.push(`/micro-bookings/ops/${id}`);
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <MicroTestingBanner />

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/micro-bookings"
            className="p-2 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-slate-800">Create Standalone Micro Booking</h1>
            <p className="text-xs text-slate-400">
              Book a single flight, hotel, activity, train, or cab without building a multi-day itinerary
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 1. Service Type Cards */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            1. Select Standalone Service Type
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {(["flight", "hotel", "activity", "train", "cab"] as MicroServiceType[]).map((type) => {
              const cfg = SERVICE_CONFIG[type];
              const active = serviceType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    setServiceType(type);
                    setDetails({});
                  }}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    active
                      ? "border-cyan-500 bg-cyan-50/60 ring-2 ring-cyan-500/20"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${cfg.iconBgClass}`}>
                      <ServiceIcon type={type} size={16} />
                    </div>
                    {active && <CheckCircle2 size={16} className="text-cyan-600" />}
                  </div>
                  <p className="text-sm font-bold text-slate-800 mt-2.5">{cfg.shortLabel}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{cfg.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Guest & Assignment */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            2. Guest &amp; Ownership Details
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Guest Name *</label>
              <input
                required
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="e.g. Aarav Sharma"
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">WhatsApp / Phone *</label>
              <input
                required
                type="text"
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Email (Optional)</label>
              <input
                type="email"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                placeholder="guest@email.com"
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Service / Travel Date *</label>
              <input
                required
                type="date"
                value={serviceDate}
                onChange={(e) => setServiceDate(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Pax / Guests</label>
              <input
                type="number"
                min="1"
                value={pax}
                onChange={(e) => setPax(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Salesperson</label>
              <select
                value={salesperson}
                onChange={(e) => setSalesperson(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                <option value="Shubham Verma">Shubham Verma</option>
                <option value="Aditi Rao">Aditi Rao</option>
                <option value="Bhushan Thakare">Bhushan Thakare</option>
                <option value="Sushil Kumar">Sushil Kumar</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Ops Assignee</label>
              <select
                value={opsAssignee}
                onChange={(e) => setOpsAssignee(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                <option value="Aditi Rao">Aditi Rao</option>
                <option value="Bhushan Thakare">Bhushan Thakare</option>
                <option value="Sushil Kumar">Sushil Kumar</option>
              </select>
            </div>
          </div>
        </div>

        {/* 3. Dynamic Service Details */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${SERVICE_CONFIG[serviceType].iconBgClass}`}>
              <ServiceIcon type={serviceType} size={14} />
            </div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              3. {SERVICE_CONFIG[serviceType].label} Specifications
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {DYNAMIC_FIELDS[serviceType].map((field) => (
              <div key={field.key}>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  {field.label} {field.required ? "*" : ""}
                </label>
                <input
                  required={field.required}
                  type="text"
                  value={details[field.key] || ""}
                  onChange={(e) => handleDetailChange(field.key, e.target.value)}
                  placeholder={field.placeholder}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
            ))}
          </div>
        </div>

        {/* 4. Cost & Profit Tracking + Initial Receipt */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <IndianRupee size={14} className="text-cyan-600" />
              4. Cost, Vendor &amp; Profit Tracking
            </p>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold ${
                profit >= 0 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
              }`}
            >
              Gross Profit: {formatCurrency(profit)} ({marginPct}% margin)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Vendor / Supplier *</label>
              <input
                required
                type="text"
                value={vendorName}
                onChange={(e) => setVendorName(e.target.value)}
                placeholder="e.g. TBO Air / Rayna / Taj Direct"
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Vendor Cost (₹) *</label>
              <input
                required
                type="number"
                min="0"
                value={vendorCost}
                onChange={(e) => setVendorCost(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Customer Selling Price (₹) *</label>
              <input
                required
                type="number"
                min="0"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Initial Customer Payment (₹)</label>
              <input
                type="number"
                min="0"
                value={initialPaid}
                onChange={(e) => setInitialPaid(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Payment Mode</label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                <option value="Razorpay Link">Razorpay Link</option>
                <option value="UPI / QR">UPI / QR (Finance Approval)</option>
                <option value="Bank Transfer (NEFT)">Bank Transfer (NEFT)</option>
                <option value="Cash">Cash</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Internal Ops Note</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional remarks for ops/client..."
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-amber-700 font-medium">
            Preview only: creates an in-browser sample record to demonstrate the Ops, PDF Voucher &amp; Client Link flow.
          </p>
          <div className="flex items-center gap-3">
            <Link
              href="/micro-bookings"
              className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-600 text-white text-sm font-semibold hover:bg-cyan-700 transition-colors cursor-pointer"
            >
              <Sparkles size={15} />
              Save Preview &amp; Open Micro Ops
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
