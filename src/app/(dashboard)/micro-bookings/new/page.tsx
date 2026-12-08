"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, IndianRupee, Plus, Sparkles, Trash2, Users } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { MicroTestingBanner } from "@/components/micro-bookings/MicroTestingBanner";
import {
  AIRLINE_CATALOG,
  AirlineLogoBadge,
  POPULAR_AIRLINE_PRESETS,
} from "@/components/micro-bookings/airlineLogos";
import { ServiceIcon } from "@/components/micro-bookings/MicroVoucherModal";
import {
  MicroBookingRecord,
  MicroServiceItem,
  MicroServiceType,
  MicroTraveller,
  SERVICE_CONFIG,
  loadPreviewMicroBookings,
  savePreviewMicroBookings,
} from "@/components/micro-bookings/mockData";

const DYNAMIC_FIELDS: Record<
  MicroServiceType,
  { key: string; label: string; placeholder: string; required?: boolean; options?: string[] }[]
> = {
  flight: [
    { key: "airline", label: "Airline Name", placeholder: "e.g. Emirates / IndiGo", required: true },
    { key: "flightNumber", label: "Flight Number", placeholder: "e.g. EK-501", required: true },
    { key: "pnr", label: "Airline PNR", placeholder: "e.g. Q7L2MP", required: true },
    { key: "from", label: "Departure Airport", placeholder: "e.g. Mumbai (BOM) T2", required: true },
    { key: "to", label: "Arrival Airport", placeholder: "e.g. Dubai (DXB) T3", required: true },
    { key: "schedule", label: "Flight Schedule (Dep → Arr)", placeholder: "e.g. 27 Dec · 04:30 AM → 06:30 AM", required: true },
    { key: "baggage", label: "Baggage Allowance", placeholder: "e.g. 30 kg Check-in · 7 kg Cabin" },
    { key: "seats", label: "Seat Numbers & Cabin", placeholder: "e.g. 22A, 22B, 22C · Economy" },
  ],
  hotel: [
    { key: "hotelName", label: "Hotel / Resort Name", placeholder: "e.g. JW Marriott Marquis", required: true },
    { key: "city", label: "City / Destination", placeholder: "e.g. Business Bay, Dubai", required: true },
    { key: "checkIn", label: "Check-In Date & Time", placeholder: "e.g. 27 Dec 2026 (03:00 PM)", required: true },
    { key: "checkOut", label: "Check-Out Date & Time", placeholder: "e.g. 30 Dec 2026 (12:00 PM)", required: true },
    { key: "roomCategories", label: "Room Categories & Count", placeholder: "e.g. 1x Deluxe Family King + Extra Bed", required: true },
    { key: "mealPlan", label: "Meal Plan", placeholder: "e.g. CP (Daily Breakfast)" },
    { key: "confirmationNo", label: "Hotel Confirmation Number", placeholder: "e.g. JWM-77412-DXB", required: true },
    { key: "nights", label: "Total Nights", placeholder: "e.g. 3 Nights" },
  ],
  activity: [
    { key: "activityName", label: "Activity / Sightseeing Title", placeholder: "e.g. Burj Khalifa At The Top", required: true },
    { key: "venue", label: "Venue / Pickup Point", placeholder: "e.g. Dubai Mall Lower Ground", required: true },
    { key: "date", label: "Activity Date", placeholder: "e.g. 28 Dec 2026", required: true },
    { key: "timeSlot", label: "Time Slot", placeholder: "e.g. 05:30 PM – 07:00 PM", required: true },
    { key: "inclusions", label: "Inclusions", placeholder: "e.g. Fast-track entry, Level 124 & 125, Wi-Fi" },
    { key: "ticketCode", label: "E-Ticket / Pass Code", placeholder: "e.g. EMAAR-992841-DXB", required: true },
  ],
  train: [
    { key: "trainNameNo", label: "Train Name & Number", placeholder: "e.g. 20643 Vande Bharat Exp", required: true },
    { key: "pnr", label: "IRCTC PNR", placeholder: "e.g. 241-7789021", required: true },
    { key: "from", label: "Boarding Station", placeholder: "e.g. Chennai Central (MAS)", required: true },
    { key: "to", label: "Destination Station", placeholder: "e.g. Coimbatore Jn (CBE)", required: true },
    { key: "schedule", label: "Departure → Arrival Schedule", placeholder: "e.g. 14 Dec · 02:15 PM → 08:15 PM", required: true },
    { key: "travelClass", label: "Class", placeholder: "e.g. Executive Chair (EC)", required: true },
    { key: "coachBerth", label: "Coach & Berth / Seat", placeholder: "e.g. Coach E1 · Seats 12, 13", required: true },
  ],
  cab: [
    {
      key: "transportMode",
      label: "Transport Mode",
      placeholder: "Select mode...",
      required: true,
      options: [
        "Private Car / SUV",
        "AC Bus / Volvo Coach",
        "Ferry / Speed Boat",
        "Shared Vehicle (SIC)",
        "Tempo Traveller / Minibus",
      ],
    },
    { key: "vehicleType", label: "Vehicle / Vessel / Coach Name", placeholder: "e.g. Innova Crysta / Makruzz Ferry / Volvo B11R", required: true },
    { key: "sharingType", label: "Allocation Type", placeholder: "e.g. Private / Shared SIC / Reserved Seats" },
    { key: "pickup", label: "Pickup / Boarding Point", placeholder: "e.g. Haddo Jetty / Dubai Airport T3", required: true },
    { key: "drop", label: "Drop-off / Arrival Point", placeholder: "e.g. Havelock Jetty / Hotel Lobby", required: true },
    { key: "dateTime", label: "Schedule (Date & Time)", placeholder: "e.g. 21 Dec 2026 · 08:00 AM → 09:30 AM", required: true },
    { key: "seatOrTicket", label: "Seat / Deck / Cabin (Bus / Ferry)", placeholder: "e.g. Deck P14–P16 / Bus Seats 12, 13" },
    { key: "driverName", label: "Driver / Operator Desk", placeholder: "e.g. Rajesh Patil / Makruzz Desk" },
    { key: "driverPhone", label: "Driver / Helpline Phone", placeholder: "e.g. +91 98210 11223" },
    { key: "vehicleNumber", label: "Plate / Ticket Ref", placeholder: "e.g. MKZ-77412 / MH-01-XY-9081" },
  ],
};

interface DraftServiceRow {
  uid: string;
  serviceType: MicroServiceType;
  serviceDate: string;
  vendorName: string;
  vendorCost: string;
  sellingPrice: string;
  details: Record<string, string>;
}

function makeEmptyService(type: MicroServiceType = "flight"): DraftServiceRow {
  const defaults: Record<MicroServiceType, { cost: string; sell: string; vendor: string }> = {
    flight: { cost: "18000", sell: "21500", vendor: "TBO Air Desk" },
    hotel: { cost: "24000", sell: "29000", vendor: "Direct Hotel Contracting" },
    activity: { cost: "4800", sell: "6200", vendor: "Rayna Tours" },
    train: { cost: "4900", sell: "5600", vendor: "IRCTC Corporate Desk" },
    cab: { cost: "3500", sell: "4500", vendor: "Chauffeur Fleet" },
  };
  return {
    uid: `ROW-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    serviceType: type,
    serviceDate: "2026-12-27",
    vendorName: defaults[type].vendor,
    vendorCost: defaults[type].cost,
    sellingPrice: defaults[type].sell,
    details: {},
  };
}

export default function NewMicroBookingPage() {
  const router = useRouter();

  const [bookingTitle, setBookingTitle] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [salesperson, setSalesperson] = useState("Shubham Verma");
  const [opsAssignee, setOpsAssignee] = useState("Aditi Rao");
  const [initialPaid, setInitialPaid] = useState("");
  const [paymentMode, setPaymentMode] = useState("Razorpay Link");
  const [notes, setNotes] = useState("");

  const [travellers, setTravellers] = useState<MicroTraveller[]>([
    { id: "T-1", name: "", type: "adult", age: 32, idNumber: "" },
  ]);

  const [services, setServices] = useState<DraftServiceRow[]>([makeEmptyService("flight")]);

  const totalSelling = services.reduce((s, r) => s + (Number(r.sellingPrice) || 0), 0);
  const totalVendorCost = services.reduce((s, r) => s + (Number(r.vendorCost) || 0), 0);
  const profit = totalSelling - totalVendorCost;
  const marginPct = totalSelling > 0 ? Math.round((profit / totalSelling) * 100) : 0;

  function addTraveller() {
    setTravellers((prev) => [
      ...prev,
      { id: `T-${Date.now()}`, name: "", type: "adult", age: 28, idNumber: "" },
    ]);
  }

  function updateTraveller(idx: number, patch: Partial<MicroTraveller>) {
    setTravellers((prev) => prev.map((t, i) => (i === idx ? { ...t, ...patch } : t)));
  }

  function removeTraveller(idx: number) {
    if (travellers.length <= 1) return;
    setTravellers((prev) => prev.filter((_, i) => i !== idx));
  }

  function addService(type: MicroServiceType) {
    setServices((prev) => [...prev, makeEmptyService(type)]);
  }

  function updateService(idx: number, patch: Partial<DraftServiceRow>) {
    setServices((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  }

  function updateServiceDetail(idx: number, key: string, val: string) {
    setServices((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, details: { ...s.details, [key]: val } } : s))
    );
  }

  function removeService(idx: number) {
    if (services.length <= 1) return;
    setServices((prev) => prev.filter((_, i) => i !== idx));
  }

  function buildServiceTitle(type: MicroServiceType, resolvedDetails: Record<string, string>): string {
    if (type === "flight") {
      return `${resolvedDetails.airline} ${resolvedDetails.flightNumber} · ${resolvedDetails.from} → ${resolvedDetails.to}`;
    }
    if (type === "hotel") {
      return `${resolvedDetails.hotelName}, ${resolvedDetails.city}`;
    }
    if (type === "activity") return resolvedDetails.activityName;
    if (type === "train") {
      return `${resolvedDetails.trainNameNo} · ${resolvedDetails.from} → ${resolvedDetails.to}`;
    }
    return `${resolvedDetails.transportMode ? resolvedDetails.transportMode + " · " : ""}${resolvedDetails.pickup} → ${resolvedDetails.drop}`;
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const existing = loadPreviewMicroBookings();
    const seq = 107 + existing.length;
    const id = `MB-2026-0${seq}`;

    const cleanTravellers: MicroTraveller[] = travellers.map((t, idx) => ({
      id: t.id,
      name: t.name.trim() || (idx === 0 ? "Lead Guest" : `Guest ${idx + 1}`),
      type: t.type,
      age: t.age,
      idNumber: t.idNumber?.trim() || undefined,
      phone: idx === 0 ? guestPhone.trim() : t.phone,
    }));

    const builtServices: MicroServiceItem[] = services.map((row, idx) => {
      const resolvedDetails: Record<string, string> = {};
      DYNAMIC_FIELDS[row.serviceType].forEach((f) => {
        const raw = (row.details[f.key] || "").trim();
        resolvedDetails[f.key] = raw || (f.options ? f.options[0] : f.placeholder.replace(/^e\.g\.\s*/i, ""));
      });
      const referenceCode =
        resolvedDetails.pnr ||
        resolvedDetails.confirmationNo ||
        resolvedDetails.ticketCode ||
        resolvedDetails.vehicleNumber ||
        `${id}-S${idx + 1}`;
      return {
        id: `SRV-${seq}-${idx + 1}`,
        serviceType: row.serviceType,
        title: buildServiceTitle(row.serviceType, resolvedDetails),
        serviceDate: row.serviceDate,
        vendorName: row.vendorName.trim() || "Direct Vendor",
        sellingPrice: Number(row.sellingPrice) || 0,
        vendorCost: Number(row.vendorCost) || 0,
        vendorPaid: 0,
        referenceCode,
        details: resolvedDetails,
      };
    });

    const isCombo = builtServices.length > 1;
    const uniqueTypes = Array.from(new Set(builtServices.map((s) => SERVICE_CONFIG[s.serviceType].shortLabel)));
    const resolvedTitle =
      bookingTitle.trim() ||
      (isCombo
        ? `${uniqueTypes.join(" + ")} (${cleanTravellers.length} Guests)`
        : builtServices[0].title);

    const paidInput = initialPaid.trim() === "" ? totalSelling : Number(initialPaid) || 0;
    const paidNum = Math.min(totalSelling, Math.max(0, paidInput));
    const isManual = paymentMode !== "Razorpay Link";
    const lead = cleanTravellers[0];
    const uniqueVendors = Array.from(new Set(builtServices.map((s) => s.vendorName)));

    const newRecord: MicroBookingRecord = {
      id,
      shortCode: `m/mb0${seq}`,
      serviceType: builtServices[0].serviceType,
      title: resolvedTitle,
      guestName: lead.name,
      guestPhone: guestPhone.trim() || "+91 98000 00000",
      guestEmail: guestEmail.trim(),
      pax: cleanTravellers.length,
      travellers: cleanTravellers,
      serviceDate: builtServices[0].serviceDate,
      status: paidNum > 0 && isManual ? "in-progress" : "voucher-issued",
      salesperson,
      opsAssignee,
      vendorName: uniqueVendors.length > 1 ? `Multiple Vendors (${uniqueVendors.length})` : uniqueVendors[0],
      sellingPrice: totalSelling,
      vendorCost: totalVendorCost,
      vendorPaid: 0,
      paymentLink: `https://rzp.io/l/mb-0${seq}-preview`,
      createdAt: new Date().toISOString(),
      details: builtServices[0].details,
      services: builtServices,
      customerPayments:
        paidNum > 0
          ? [
              {
                id: `CP-${seq}-1`,
                milestone: paidNum >= totalSelling ? "Full Payment" : "Advance Deposit",
                amount: totalSelling,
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
                amount: totalSelling,
                paidAmount: 0,
                mode: "Razorpay Link",
                transactionId: "",
                financeStatus: "none",
                date: builtServices[0].serviceDate,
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
            <h1 className="text-lg font-bold text-slate-800">
              Create Micro Booking (Single or Mix &amp; Match)
            </h1>
            <p className="text-xs text-slate-400">
              Book 1 standalone service or bundle flights, hotels, activities, trains &amp; cabs for multiple guests in one unified quote
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 1. Multi-Guest / Traveller Roster */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Users size={14} className="text-cyan-600" />
                1. Guests &amp; Traveller Roster ({travellers.length}{" "}
                {travellers.length === 1 ? "Guest" : "Guests"})
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                Add one or multiple travellers (Adult, Child, Infant) with ID/Passport details
              </p>
            </div>
            <button
              type="button"
              onClick={addTraveller}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-50 text-cyan-700 border border-cyan-200 text-xs font-semibold hover:bg-cyan-100 cursor-pointer"
            >
              <Plus size={14} /> Add Traveller
            </button>
          </div>

          <div className="space-y-2.5">
            {travellers.map((t, idx) => (
              <div
                key={t.id}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center p-3 rounded-xl bg-slate-50 border border-slate-200/80"
              >
                <div className="sm:col-span-4">
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                    {idx === 0 ? "Lead Guest Name *" : `Guest #${idx + 1} Name *`}
                  </label>
                  <input
                    required
                    type="text"
                    value={t.name}
                    onChange={(e) => updateTraveller(idx, { name: e.target.value })}
                    placeholder={idx === 0 ? "e.g. Vikramaditya Kapoor" : "Full Name"}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Type</label>
                  <select
                    value={t.type}
                    onChange={(e) => updateTraveller(idx, { type: e.target.value as any })}
                    className="w-full px-2.5 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  >
                    <option value="adult">Adult</option>
                    <option value="child">Child</option>
                    <option value="infant">Infant</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Age</label>
                  <input
                    type="number"
                    min="0"
                    value={t.age ?? ""}
                    onChange={(e) =>
                      updateTraveller(idx, { age: e.target.value ? Number(e.target.value) : undefined })
                    }
                    placeholder="Age"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                    Passport / Govt. ID
                  </label>
                  <input
                    type="text"
                    value={t.idNumber || ""}
                    onChange={(e) => updateTraveller(idx, { idNumber: e.target.value })}
                    placeholder="Optional ID / Passport"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
                <div className="sm:col-span-1 flex justify-end pt-4 sm:pt-5">
                  {travellers.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeTraveller(idx)}
                      className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                      title="Remove Guest"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Primary Contact & Ownership */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Lead WhatsApp / Phone *</label>
              <input
                required
                type="text"
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                placeholder="+91 98114 55290"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Email (Optional)</label>
              <input
                type="email"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                placeholder="guest@email.com"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Salesperson</label>
              <select
                value={salesperson}
                onChange={(e) => setSalesperson(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                <option value="Shubham Verma">Shubham Verma</option>
                <option value="Aditi Rao">Aditi Rao</option>
                <option value="Bhushan Thakare">Bhushan Thakare</option>
                <option value="Sushil Kumar">Sushil Kumar</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Ops Assignee</label>
              <select
                value={opsAssignee}
                onChange={(e) => setOpsAssignee(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                <option value="Aditi Rao">Aditi Rao</option>
                <option value="Bhushan Thakare">Bhushan Thakare</option>
                <option value="Sushil Kumar">Sushil Kumar</option>
              </select>
            </div>
          </div>
        </div>

        {/* 2. Composable Mix-and-Match Service Builder */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  2. Services Included ({services.length}{" "}
                  {services.length === 1 ? "Service" : "Services — Mix & Match Combo"})
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Keep 1 item for a standalone booking, or add Flights + Hotel + Activities + Cab together under one booking
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(["flight", "hotel", "activity", "train", "cab"] as MicroServiceType[]).map((type) => {
                  const cfg = SERVICE_CONFIG[type];
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => addService(type)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold hover:opacity-90 cursor-pointer ${cfg.badgeClass}`}
                    >
                      <Plus size={12} />
                      <ServiceIcon type={type} size={12} />
                      <span>{cfg.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {services.length > 1 && (
              <div className="pt-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Booking / Combo Display Title (Optional)
                </label>
                <input
                  type="text"
                  value={bookingTitle}
                  onChange={(e) => setBookingTitle(e.target.value)}
                  placeholder="e.g. Dubai Family Combo · Return Flights + 3N Hotel + 2 Activities"
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
            )}
          </div>

          {services.map((row, idx) => {
            const cfg = SERVICE_CONFIG[row.serviceType];
            const rowSell = Number(row.sellingPrice) || 0;
            const rowCost = Number(row.vendorCost) || 0;
            const rowProfit = rowSell - rowCost;
            const rowMargin = rowSell > 0 ? Math.round((rowProfit / rowSell) * 100) : 0;

            return (
              <div
                key={row.uid}
                className="bg-white rounded-xl border border-slate-200 p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-cyan-600 text-white text-xs font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${cfg.iconBgClass}`}>
                      <ServiceIcon type={row.serviceType} size={14} />
                    </div>
                    <select
                      value={row.serviceType}
                      onChange={(e) =>
                        updateService(idx, {
                          serviceType: e.target.value as MicroServiceType,
                          details: {},
                        })
                      }
                      className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-bold text-slate-800 bg-white outline-none focus:ring-2 focus:ring-cyan-500"
                    >
                      {(["flight", "hotel", "activity", "train", "cab"] as MicroServiceType[]).map((t) => (
                        <option key={t} value={t}>
                          {SERVICE_CONFIG[t].label}
                        </option>
                      ))}
                    </select>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        rowProfit >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
                      }`}
                    >
                      Profit: {formatCurrency(rowProfit)} ({rowMargin}%)
                    </span>
                  </div>

                  {services.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeService(idx)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 size={13} /> Remove Service
                    </button>
                  )}
                </div>

                {/* Vendor, Date, Cost & Selling for this Service */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Service Date *</label>
                    <input
                      required
                      type="date"
                      value={row.serviceDate}
                      onChange={(e) => updateService(idx, { serviceDate: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Vendor / Supplier *</label>
                    <input
                      required
                      type="text"
                      value={row.vendorName}
                      onChange={(e) => updateService(idx, { vendorName: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Vendor Cost (₹) *</label>
                    <input
                      required
                      type="number"
                      min="0"
                      value={row.vendorCost}
                      onChange={(e) => updateService(idx, { vendorCost: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Selling Price (₹) *</label>
                    <input
                      required
                      type="number"
                      min="0"
                      value={row.sellingPrice}
                      onChange={(e) => updateService(idx, { sellingPrice: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                </div>

                {/* Airline Carrier Selector + Live Logo Preview for Flights */}
                {row.serviceType === "flight" && (
                  <div className="rounded-xl border border-cyan-100 bg-cyan-50/40 p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <AirlineLogoBadge
                        airline={row.details.airline}
                        flightNumber={row.details.flightNumber}
                        size="lg"
                        showName
                      />
                      <span className="text-[11px] text-slate-500">
                        Quick-pick an airline (or type any carrier below to auto-match its logo)
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {POPULAR_AIRLINE_PRESETS.map((preset) => {
                        const isSelected =
                          (row.details.airline || "").toLowerCase() === preset.name.toLowerCase();
                        return (
                          <button
                            key={preset.code}
                            type="button"
                            onClick={() => {
                              updateServiceDetail(idx, "airline", preset.name);
                              if (!row.details.flightNumber) {
                                updateServiceDetail(idx, "flightNumber", `${preset.code}-`);
                              }
                            }}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                              isSelected
                                ? "bg-white border-cyan-500 text-cyan-800 shadow-2xs ring-1 ring-cyan-400"
                                : "bg-white border-slate-200 text-slate-700 hover:border-cyan-300"
                            }`}
                          >
                            <AirlineLogoBadge airline={preset.name} size="sm" />
                            <span>{preset.name}</span>
                          </button>
                        );
                      })}
                    </div>
                    <datalist id="micro-airline-datalist">
                      {AIRLINE_CATALOG.map((item) => (
                        <option key={item.code} value={item.name} />
                      ))}
                    </datalist>
                  </div>
                )}

                {/* Type-Specific Specs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
                  {DYNAMIC_FIELDS[row.serviceType].map((field) => (
                    <div key={field.key}>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        {field.label} {field.required ? "*" : ""}
                      </label>
                      {field.options ? (
                        <select
                          required={field.required}
                          value={row.details[field.key] || field.options[0]}
                          onChange={(e) => updateServiceDetail(idx, field.key, e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                        >
                          {field.options.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          required={field.required}
                          type="text"
                          list={row.serviceType === "flight" && field.key === "airline" ? "micro-airline-datalist" : undefined}
                          value={row.details[field.key] || ""}
                          onChange={(e) => updateServiceDetail(idx, field.key, e.target.value)}
                          placeholder={field.placeholder}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* 3. Consolidated Payment & Margin Totals */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <IndianRupee size={14} className="text-cyan-600" />
              3. Consolidated Billing, Profit &amp; Receipt
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                Total Billed: {formatCurrency(totalSelling)}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                Total Vendor Cost: {formatCurrency(totalVendorCost)}
              </span>
              <span
                className={`px-3 py-1 rounded-full ${
                  profit >= 0 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                }`}
              >
                Combined Profit: {formatCurrency(profit)} ({marginPct}%)
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Initial Customer Payment (₹) — blank = full ({formatCurrency(totalSelling)})
              </label>
              <input
                type="number"
                min="0"
                value={initialPaid}
                onChange={(e) => setInitialPaid(e.target.value)}
                placeholder={String(totalSelling)}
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
                placeholder="Optional rooming / passport / transfer notes..."
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-amber-700 font-medium">
            Preview only: creates an in-browser record with {travellers.length} guest(s) and {services.length} service(s).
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
