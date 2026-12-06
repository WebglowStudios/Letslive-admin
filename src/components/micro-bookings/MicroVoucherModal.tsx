"use client";

import { useState } from "react";
import {
  Plane,
  Building2,
  Ticket,
  TrainFront,
  Car,
  Bus,
  Ship,
  Users,
  CheckCircle2,
  ArrowRight,
  X,
  Printer,
  Smartphone,
  FileText,
  Copy,
  Check,
  QrCode,
  Download,
} from "lucide-react";
import {
  MicroBookingRecord,
  MicroServiceType,
  SERVICE_CONFIG,
  computeMicroFinancials,
  getServicesList,
  getTravellersList,
} from "./mockData";
import { generateMicroVoucherPdf } from "@/lib/generateMicroVoucherPdf";
import { formatCurrency, formatDate } from "@/lib/utils";

export function ServiceIcon({ type, size = 16 }: { type: MicroServiceType; size?: number }) {
  switch (type) {
    case "flight":
      return <Plane size={size} />;
    case "hotel":
      return <Building2 size={size} />;
    case "activity":
      return <Ticket size={size} />;
    case "train":
      return <TrainFront size={size} />;
    case "cab":
      return <Car size={size} />;
  }
}

export function QrSvgBlock({ seed, size = 76 }: { seed: string; size?: number }) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = ((hash << 5) - hash + seed.charCodeAt(i)) | 0;
  }
  const cells = 9;
  const cellSize = size / cells;
  const rects: { x: number; y: number; w: number; fill: string }[] = [];

  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const isFinder = (r < 3 && c < 3) || (r < 3 && c >= cells - 3) || (r >= cells - 3 && c < 3);
      const bit = ((hash >> ((r * 3 + c) % 28)) ^ (r * 7 + c * 13)) & 1;
      if (isFinder || bit) {
        rects.push({
          x: c * cellSize,
          y: r * cellSize,
          w: cellSize - 0.6,
          fill: isFinder ? "#004d5e" : "#0f172a",
        });
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="bg-white p-1.5 rounded-lg border border-slate-200 shrink-0"
    >
      {rects.map((rect, idx) => (
        <rect
          key={idx}
          x={rect.x}
          y={rect.y}
          width={rect.w}
          height={rect.w}
          rx={1}
          fill={rect.fill}
        />
      ))}
    </svg>
  );
}

export function BarcodeSvgStrip({ seed }: { seed: string }) {
  const bars: { x: number; w: number }[] = [];
  let x = 2;
  for (let i = 0; i < 32; i++) {
    const w = ((seed.charCodeAt(i % seed.length) + i) % 3) + 1.2;
    bars.push({ x, w });
    x += w + 2.2;
  }
  const totalW = Math.ceil(x);
  return (
    <svg width={totalW} height={28} viewBox={`0 0 ${totalW} 28`} className="bg-white px-1 rounded">
      {bars.map((b, i) => (
        <rect key={i} x={b.x} y={2} width={b.w} height={24} fill="#0f172a" />
      ))}
    </svg>
  );
}

function TransportModeBadgeIcon({ mode, vehicle }: { mode?: string; vehicle?: string }) {
  const txt = `${mode || ""} ${vehicle || ""}`.toLowerCase();
  if (txt.includes("ferry") || txt.includes("boat") || txt.includes("cruise") || txt.includes("catamaran")) {
    return <Ship size={15} style={{ color: "#004d5e" }} />;
  }
  if (
    txt.includes("bus") ||
    txt.includes("volvo") ||
    txt.includes("coach") ||
    txt.includes("shuttle") ||
    txt.includes("traveller") ||
    txt.includes("shared")
  ) {
    return <Bus size={15} style={{ color: "#004d5e" }} />;
  }
  return <Car size={15} style={{ color: "#004d5e" }} />;
}

export function MicroVoucherPreviewCard({
  booking,
  serviceId,
}: {
  booking: MicroBookingRecord;
  serviceId?: string;
}) {
  const allServices = getServicesList(booking);
  const scopedServices = serviceId
    ? allServices.filter((s) => s.id === serviceId)
    : allServices;
  const resolved = scopedServices.length > 0 ? scopedServices : allServices;
  const travellers = getTravellersList(booking);
  const fin = computeMicroFinancials(booking);

  const isSingleSubVoucher = Boolean(serviceId && resolved.length === 1);
  const docTitle = isSingleSubVoucher
    ? resolved[0].title
    : booking.title || resolved[0]?.title || "Service Booking";

  const flights = resolved.filter((s) => s.serviceType === "flight");
  const trains = resolved.filter((s) => s.serviceType === "train");
  const hotels = resolved.filter((s) => s.serviceType === "hotel");
  const transports = resolved.filter((s) => s.serviceType === "cab");
  const activities = resolved.filter((s) => s.serviceType === "activity");

  const adults = travellers.filter((t) => t.type === "adult").length;
  const children = travellers.filter((t) => t.type === "child").length;
  const infants = travellers.filter((t) => t.type === "infant").length;
  const paxSummary = [
    adults > 0 ? `${adults} Adult${adults > 1 ? "s" : ""}` : "",
    children > 0 ? `${children} Child${children > 1 ? "ren" : ""}` : "",
    infants > 0 ? `${infants} Infant${infants > 1 ? "s" : ""}` : "",
  ]
    .filter(Boolean)
    .join(", ");

  const displayAmount = isSingleSubVoucher ? resolved[0].sellingPrice : fin.sellingTotal;
  const qrSeed = isSingleSubVoucher
    ? `${booking.id}-${resolved[0].referenceCode}`
    : `${booking.id}-${fin.primaryRef}`;

  return (
    <div
      className="rounded-2xl overflow-hidden shadow-lg border bg-white"
      style={{ borderColor: "#d4ecf0", color: "#0a1a1f" }}
    >
      {/* Teal Brand Header Block matching official Voucher PDF */}
      <div
        className="px-6 pt-6 pb-10 flex items-start justify-between gap-4"
        style={{ backgroundColor: "#004d5e", color: "#ffffff" }}
      >
        <div className="space-y-1">
          <h3 className="text-xl font-extrabold tracking-wide leading-none">
            LETS LIVE TOURS
          </h3>
          <p className="text-[10px] font-bold tracking-[0.2em] uppercase" style={{ color: "#8ab5be" }}>
            EXPLORE THE UNEXPLORED
          </p>
          <p className="text-xs font-bold uppercase tracking-wider pt-2" style={{ color: "#e0f5f7" }}>
            {isSingleSubVoucher
              ? `${SERVICE_CONFIG[resolved[0].serviceType].label.toUpperCase()} VOUCHER`
              : fin.isCombo
              ? "MULTI-SERVICE CONFIRMATION VOUCHER"
              : "OFFICIAL SERVICE CONFIRMATION VOUCHER"}
          </p>
        </div>

        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <QrSvgBlock seed={qrSeed} size={52} />
          <span className="text-[9px] font-bold tracking-wider uppercase" style={{ color: "#e0f5f7" }}>
            PREVIEW · DO NOT ISSUE LIVE
          </span>
        </div>
      </div>

      {/* Overlapping White Master Summary Card */}
      <div className="-mt-6 px-5 sm:px-6 pb-6 space-y-5">
        <div
          className="rounded-xl p-5 bg-white shadow-sm"
          style={{ border: "1px solid #d4ecf0" }}
        >
          <h4 className="text-lg sm:text-xl font-extrabold" style={{ color: "#004d5e" }}>
            {docTitle}
          </h4>

          {/* Service Badges Strip */}
          <div className="flex flex-wrap gap-1.5 mt-2.5">
            {flights.length > 0 && (
              <span
                className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide"
                style={{ backgroundColor: "#e0f5f7", color: "#004d5e" }}
              >
                FLIGHTS ({flights.length})
              </span>
            )}
            {trains.length > 0 && (
              <span
                className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide"
                style={{ backgroundColor: "#e0f5f7", color: "#004d5e" }}
              >
                TRAINS ({trains.length})
              </span>
            )}
            {hotels.length > 0 && (
              <span
                className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide"
                style={{ backgroundColor: "#e0f5f7", color: "#004d5e" }}
              >
                HOTELS ({hotels.length})
              </span>
            )}
            {transports.length > 0 && (
              <span
                className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide"
                style={{ backgroundColor: "#e0f5f7", color: "#004d5e" }}
              >
                TRANSPORT &amp; TRANSFERS ({transports.length})
              </span>
            )}
            {activities.length > 0 && (
              <span
                className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide"
                style={{ backgroundColor: "#e0f5f7", color: "#004d5e" }}
              >
                ACTIVITIES ({activities.length})
              </span>
            )}
          </div>

          <div className="my-3.5" style={{ borderTop: "1px solid #d4ecf0" }} />

          {/* Core Metadata Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "#4a7a85" }}>
                Lead Guest
              </p>
              <p className="font-bold mt-0.5" style={{ color: "#0a1a1f" }}>
                {booking.guestName}
              </p>
              <p className="text-[11px]" style={{ color: "#4a7a85" }}>
                {booking.guestPhone}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "#4a7a85" }}>
                Travellers
              </p>
              <p className="font-bold mt-0.5" style={{ color: "#0a1a1f" }}>
                {paxSummary || `${travellers.length} Guest(s)`}
              </p>
              <p className="text-[11px]" style={{ color: "#4a7a85" }}>
                {travellers.length} Total Guest(s)
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "#4a7a85" }}>
                Booking Ref
              </p>
              <p className="font-bold font-mono mt-0.5" style={{ color: "#004d5e" }}>
                {booking.id}
              </p>
              <p className="text-[11px] uppercase" style={{ color: "#4a7a85" }}>
                {booking.status.replace("-", " ")}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "#4a7a85" }}>
                Service Period
              </p>
              <p className="font-bold mt-0.5" style={{ color: "#0a1a1f" }}>
                {formatDate(booking.serviceDate)}
                {booking.endDate ? ` – ${formatDate(booking.endDate)}` : ""}
              </p>
            </div>
          </div>

          <div className="my-3.5" style={{ borderTop: "1px solid #d4ecf0" }} />

          {/* Payment Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "#4a7a85" }}>
                {isSingleSubVoucher ? "Service Amount" : "Total Amount"}
              </p>
              <p className="font-bold mt-0.5" style={{ color: "#0a1a1f" }}>
                {formatCurrency(displayAmount)}
              </p>
            </div>
            {!isSingleSubVoucher && (
              <>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "#4a7a85" }}>
                    Paid Amount
                  </p>
                  <p className="font-bold mt-0.5" style={{ color: "#007a96" }}>
                    {formatCurrency(fin.paid)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "#4a7a85" }}>
                    Pending Balance
                  </p>
                  <p
                    className="font-bold mt-0.5"
                    style={{ color: fin.pending > 0 ? "#F5A623" : "#004d5e" }}
                  >
                    {fin.pending > 0 ? formatCurrency(fin.pending) : "Nil"}
                  </p>
                </div>
              </>
            )}
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "#4a7a85" }}>
                Payment Status
              </p>
              <p
                className="font-extrabold mt-0.5 uppercase"
                style={{ color: fin.paymentState === "paid" ? "#004d5e" : "#F5A623" }}
              >
                {fin.paymentState === "paid" ? "FULLY PAID" : fin.paymentState}
              </p>
            </div>
          </div>
        </div>

        {/* PASSENGER & GUEST ROSTER TABLE */}
        {travellers.length > 0 && (
          <div>
            <div className="flex items-center gap-2 pb-1.5 mb-2.5" style={{ borderBottom: "1px solid #d4ecf0" }}>
              <Users size={15} style={{ color: "#00AECC" }} />
              <h5 className="text-xs font-extrabold uppercase tracking-wider" style={{ color: "#004d5e" }}>
                PASSENGER &amp; GUEST ROSTER ({travellers.length})
              </h5>
            </div>
            <div className="overflow-x-auto rounded-lg" style={{ border: "1px solid #d4ecf0" }}>
              <table className="w-full text-left text-xs">
                <thead style={{ backgroundColor: "#e0f5f7", color: "#004d5e" }}>
                  <tr>
                    <th className="px-3 py-2 font-bold uppercase text-[10px]">#</th>
                    <th className="px-3 py-2 font-bold uppercase text-[10px]">Passenger Name</th>
                    <th className="px-3 py-2 font-bold uppercase text-[10px]">Category</th>
                    <th className="px-3 py-2 font-bold uppercase text-[10px]">Age</th>
                    <th className="px-3 py-2 font-bold uppercase text-[10px]">Passport / Govt. ID</th>
                  </tr>
                </thead>
                <tbody>
                  {travellers.map((t, i) => (
                    <tr key={t.id || i} style={{ borderTop: "1px solid #d4ecf0" }}>
                      <td className="px-3 py-2 font-bold" style={{ color: "#007a96" }}>
                        {i + 1}.
                      </td>
                      <td className="px-3 py-2 font-bold" style={{ color: "#0a1a1f" }}>
                        {t.name}
                      </td>
                      <td className="px-3 py-2 capitalize" style={{ color: "#1a3a42" }}>
                        {t.type}
                      </td>
                      <td className="px-3 py-2" style={{ color: "#1a3a42" }}>
                        {t.age ? `${t.age} yrs` : "—"}
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px]" style={{ color: "#1a3a42" }}>
                        {t.idNumber || t.phone || "Carry Govt. ID"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* FLIGHTS TABLE */}
        {flights.length > 0 && (
          <div>
            <div className="flex items-center gap-2 pb-1.5 mb-2.5" style={{ borderBottom: "1px solid #d4ecf0" }}>
              <Plane size={15} style={{ color: "#00AECC" }} />
              <h5 className="text-xs font-extrabold uppercase tracking-wider" style={{ color: "#004d5e" }}>
                FLIGHT SCHEDULE &amp; E-TICKETS
              </h5>
            </div>
            <div className="overflow-x-auto rounded-lg" style={{ border: "1px solid #d4ecf0" }}>
              <table className="w-full text-left text-xs">
                <thead style={{ backgroundColor: "#e0f5f7", color: "#004d5e" }}>
                  <tr>
                    <th className="px-3 py-2 font-bold uppercase text-[10px]">Airline / No.</th>
                    <th className="px-3 py-2 font-bold uppercase text-[10px]">PNR</th>
                    <th className="px-3 py-2 font-bold uppercase text-[10px]">Sector</th>
                    <th className="px-3 py-2 font-bold uppercase text-[10px]">Schedule</th>
                    <th className="px-3 py-2 font-bold uppercase text-[10px]">Baggage &amp; Seats</th>
                  </tr>
                </thead>
                <tbody>
                  {flights.map((srv) => {
                    const d = srv.details || {};
                    return (
                      <tr key={srv.id} style={{ borderTop: "1px solid #d4ecf0" }}>
                        <td className="px-3 py-2 font-bold" style={{ color: "#0a1a1f" }}>
                          {[d.airline, d.flightNumber].filter(Boolean).join(" ") || srv.title}
                        </td>
                        <td className="px-3 py-2 font-mono font-bold" style={{ color: "#007a96" }}>
                          {d.pnr || srv.referenceCode}
                        </td>
                        <td className="px-3 py-2" style={{ color: "#1a3a42" }}>
                          {d.from || "—"} to {d.to || "—"}
                        </td>
                        <td className="px-3 py-2" style={{ color: "#1a3a42" }}>
                          {d.schedule || formatDate(srv.serviceDate)}
                        </td>
                        <td className="px-3 py-2" style={{ color: "#1a3a42" }}>
                          {[d.baggage, d.seats ? `Seats: ${d.seats}` : "", d.cabinClass].filter(Boolean).join(" · ") || "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TRAINS TABLE */}
        {trains.length > 0 && (
          <div>
            <div className="flex items-center gap-2 pb-1.5 mb-2.5" style={{ borderBottom: "1px solid #d4ecf0" }}>
              <TrainFront size={15} style={{ color: "#F5A623" }} />
              <h5 className="text-xs font-extrabold uppercase tracking-wider" style={{ color: "#004d5e" }}>
                RAILWAY SCHEDULE &amp; COACH / BERTHS
              </h5>
            </div>
            <div className="overflow-x-auto rounded-lg" style={{ border: "1px solid #d4ecf0" }}>
              <table className="w-full text-left text-xs">
                <thead style={{ backgroundColor: "#e0f5f7", color: "#004d5e" }}>
                  <tr>
                    <th className="px-3 py-2 font-bold uppercase text-[10px]">Train Name &amp; No.</th>
                    <th className="px-3 py-2 font-bold uppercase text-[10px]">IRCTC PNR</th>
                    <th className="px-3 py-2 font-bold uppercase text-[10px]">Route</th>
                    <th className="px-3 py-2 font-bold uppercase text-[10px]">Schedule</th>
                    <th className="px-3 py-2 font-bold uppercase text-[10px]">Class &amp; Coach/Berth</th>
                  </tr>
                </thead>
                <tbody>
                  {trains.map((srv) => {
                    const d = srv.details || {};
                    return (
                      <tr key={srv.id} style={{ borderTop: "1px solid #d4ecf0" }}>
                        <td className="px-3 py-2 font-bold" style={{ color: "#0a1a1f" }}>
                          {d.trainNameNo || srv.title}
                        </td>
                        <td className="px-3 py-2 font-mono font-bold" style={{ color: "#F5A623" }}>
                          {d.pnr || srv.referenceCode}
                        </td>
                        <td className="px-3 py-2" style={{ color: "#1a3a42" }}>
                          {d.from || "—"} to {d.to || "—"}
                        </td>
                        <td className="px-3 py-2" style={{ color: "#1a3a42" }}>
                          {d.schedule || formatDate(srv.serviceDate)}
                        </td>
                        <td className="px-3 py-2" style={{ color: "#1a3a42" }}>
                          {[d.travelClass, d.coachBerth].filter(Boolean).join(" · ") || "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* HOTELS / ACCOMMODATION TABLE */}
        {hotels.length > 0 && (
          <div>
            <div className="flex items-center gap-2 pb-1.5 mb-2.5" style={{ borderBottom: "1px solid #d4ecf0" }}>
              <Building2 size={15} style={{ color: "#00AECC" }} />
              <h5 className="text-xs font-extrabold uppercase tracking-wider" style={{ color: "#004d5e" }}>
                ACCOMMODATION &amp; HOTEL RESERVATIONS
              </h5>
            </div>
            <div className="overflow-x-auto rounded-lg" style={{ border: "1px solid #d4ecf0" }}>
              <table className="w-full text-left text-xs">
                <thead style={{ backgroundColor: "#e0f5f7", color: "#004d5e" }}>
                  <tr>
                    <th className="px-3 py-2 font-bold uppercase text-[10px]">Hotel &amp; City</th>
                    <th className="px-3 py-2 font-bold uppercase text-[10px]">Conf. #</th>
                    <th className="px-3 py-2 font-bold uppercase text-[10px]">Check-In</th>
                    <th className="px-3 py-2 font-bold uppercase text-[10px]">Check-Out</th>
                    <th className="px-3 py-2 font-bold uppercase text-[10px]">Rooms &amp; Meal Plan</th>
                  </tr>
                </thead>
                <tbody>
                  {hotels.map((srv) => {
                    const d = srv.details || {};
                    return (
                      <tr key={srv.id} style={{ borderTop: "1px solid #d4ecf0" }}>
                        <td className="px-3 py-2 font-bold" style={{ color: "#0a1a1f" }}>
                          <div>{d.hotelName || srv.title}</div>
                          {d.city && (
                            <div className="text-[11px] font-normal" style={{ color: "#4a7a85" }}>
                              {d.city}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2 font-mono font-bold" style={{ color: "#007a96" }}>
                          {d.confirmationNo || srv.referenceCode}
                        </td>
                        <td className="px-3 py-2" style={{ color: "#1a3a42" }}>
                          {d.checkIn || formatDate(srv.serviceDate)}
                        </td>
                        <td className="px-3 py-2" style={{ color: "#1a3a42" }}>
                          {d.checkOut || "—"}
                        </td>
                        <td className="px-3 py-2" style={{ color: "#1a3a42" }}>
                          {[d.roomCategories, d.mealPlan, d.nights].filter(Boolean).join(" · ") || "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TRANSFERS & TRANSPORT CARDS (Car / Bus / Ferry / Shared Vehicle) */}
        {transports.length > 0 && (
          <div>
            <div className="flex items-center gap-2 pb-1.5 mb-2.5" style={{ borderBottom: "1px solid #d4ecf0" }}>
              <Bus size={15} style={{ color: "#00AECC" }} />
              <h5 className="text-xs font-extrabold uppercase tracking-wider" style={{ color: "#004d5e" }}>
                TRANSFERS &amp; TRANSPORT (CAR / BUS / FERRY / SHARED VEHICLES)
              </h5>
            </div>
            <div className="space-y-3">
              {transports.map((srv) => {
                const d = srv.details || {};
                const modeLabel = d.transportMode || "Transport";
                return (
                  <div
                    key={srv.id}
                    className="rounded-lg p-3.5 bg-white"
                    style={{
                      border: "1px solid #d4ecf0",
                      borderLeft: "4px solid #F5A623",
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <TransportModeBadgeIcon mode={modeLabel} vehicle={d.vehicleType} />
                        <span className="text-sm font-bold" style={{ color: "#004d5e" }}>
                          {srv.title}
                        </span>
                      </div>
                      <span
                        className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase"
                        style={{ backgroundColor: "#e0f5f7", color: "#004d5e" }}
                      >
                        {modeLabel}
                        {d.sharingType ? ` · ${d.sharingType}` : ""}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2.5 my-2.5">
                      <div
                        className="rounded-md p-2.5"
                        style={{ backgroundColor: "#f0fafa", border: "1px solid #d4ecf0" }}
                      >
                        <p className="text-[10px] font-bold uppercase" style={{ color: "#4a7a85" }}>
                          Pickup / Boarding Point
                        </p>
                        <p className="text-xs font-bold mt-0.5" style={{ color: "#0a1a1f" }}>
                          {d.pickup || "—"}
                        </p>
                      </div>
                      <ArrowRight size={14} className="hidden sm:block shrink-0" style={{ color: "#F5A623" }} />
                      <div
                        className="rounded-md p-2.5"
                        style={{ backgroundColor: "#f0fafa", border: "1px solid #d4ecf0" }}
                      >
                        <p className="text-[10px] font-bold uppercase" style={{ color: "#4a7a85" }}>
                          Drop / Arrival Point
                        </p>
                        <p className="text-xs font-bold mt-0.5" style={{ color: "#0a1a1f" }}>
                          {d.drop || "—"}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px]" style={{ color: "#1a3a42" }}>
                      <span>
                        <strong style={{ color: "#4a7a85" }}>SCHEDULE:</strong>{" "}
                        {d.dateTime || formatDate(srv.serviceDate)}
                      </span>
                      <span>
                        <strong style={{ color: "#4a7a85" }}>VEHICLE / VESSEL:</strong>{" "}
                        {d.vehicleType || "—"}
                      </span>
                      {d.seatOrTicket && (
                        <span>
                          <strong style={{ color: "#4a7a85" }}>SEAT / DECK:</strong> {d.seatOrTicket}
                        </span>
                      )}
                      <span>
                        <strong style={{ color: "#4a7a85" }}>REF:</strong>{" "}
                        <span className="font-mono font-bold">{srv.referenceCode}</span>
                      </span>
                      {(d.driverName || d.driverPhone || d.vehicleNumber) && (
                        <span>
                          <strong style={{ color: "#4a7a85" }}>DRIVER / OPERATOR:</strong>{" "}
                          {[d.driverName, d.driverPhone, d.vehicleNumber ? `No: ${d.vehicleNumber}` : ""]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ACTIVITIES & SIGHTSEEING CARDS */}
        {activities.length > 0 && (
          <div>
            <div className="flex items-center gap-2 pb-1.5 mb-2.5" style={{ borderBottom: "1px solid #d4ecf0" }}>
              <Ticket size={15} style={{ color: "#F5A623" }} />
              <h5 className="text-xs font-extrabold uppercase tracking-wider" style={{ color: "#004d5e" }}>
                ACTIVITIES, EXCURSIONS &amp; ENTRY PASSES
              </h5>
            </div>
            <div className="space-y-3">
              {activities.map((srv) => {
                const d = srv.details || {};
                return (
                  <div
                    key={srv.id}
                    className="rounded-lg p-3.5 bg-white"
                    style={{
                      border: "1px solid #d4ecf0",
                      borderLeft: "4px solid #00AECC",
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold" style={{ color: "#004d5e" }}>
                        {d.activityName || srv.title}
                      </span>
                      <span
                        className="px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase"
                        style={{ backgroundColor: "#e0f5f7", color: "#004d5e" }}
                      >
                        PASS REF: {d.ticketCode || srv.referenceCode}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] mt-1.5" style={{ color: "#1a3a42" }}>
                      <span>
                        <strong style={{ color: "#4a7a85" }}>DATE &amp; SLOT:</strong>{" "}
                        {d.date || formatDate(srv.serviceDate)} · {d.timeSlot || "Timed Entry"}
                      </span>
                      <span>
                        <strong style={{ color: "#4a7a85" }}>VENUE:</strong> {d.venue || "—"}
                      </span>
                    </div>
                    {d.inclusions && (
                      <p className="text-[11px] mt-1.5" style={{ color: "#4a7a85" }}>
                        <strong style={{ color: "#007a96" }}>Inclusions:</strong> {d.inclusions}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* IMPORTANT NOTES & 24/7 CONCIERGE */}
        <div>
          <div className="flex items-center gap-2 pb-1.5 mb-2.5" style={{ borderBottom: "1px solid #d4ecf0" }}>
            <CheckCircle2 size={15} style={{ color: "#00AECC" }} />
            <h5 className="text-xs font-extrabold uppercase tracking-wider" style={{ color: "#004d5e" }}>
              IMPORTANT NOTES &amp; 24/7 ON-TRIP CONCIERGE
            </h5>
          </div>
          <div
            className="rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            style={{ backgroundColor: "#f0fafa", border: "1px solid #d4ecf0" }}
          >
            <div className="space-y-1 text-xs" style={{ color: "#1a3a42" }}>
              <p>
                • Carry original valid Government Photo ID / Passport for all {travellers.length} passenger(s) at boarding &amp; check-in.
              </p>
              <p>
                • Online Pass &amp; Live Updates:{" "}
                <span className="font-mono font-bold" style={{ color: "#007a96" }}>
                  letslivetours.com/{booking.shortCode}
                </span>
              </p>
              {booking.notes && <p>• Note: {booking.notes}</p>}
              <p className="font-bold pt-0.5" style={{ color: "#004d5e" }}>
                24/7 Support: +91 77700 88466 · info@letslivetours.com
              </p>
            </div>
            <div className="flex flex-col items-end gap-1 shrink-0">
              <BarcodeSvgStrip seed={fin.primaryRef} />
              <span className="text-[10px] font-mono font-bold" style={{ color: "#4a7a85" }}>
                {booking.id}
              </span>
            </div>
          </div>
        </div>

        {/* Crisp Footer */}
        <div
          className="pt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]"
          style={{ borderTop: "1px solid #d4ecf0", color: "#4a7a85" }}
        >
          <span>Lets Live Tours · www.letslivetours.com · Official Booking Voucher (Preview)</span>
          <span className="font-mono font-bold" style={{ color: "#004d5e" }}>
            {booking.id}
          </span>
        </div>
      </div>
    </div>
  );
}

export function MicroClientMobileCard({ booking }: { booking: MicroBookingRecord }) {
  const cfg = SERVICE_CONFIG[booking.serviceType];
  const fin = computeMicroFinancials(booking);
  const services = getServicesList(booking);
  const travellers = getTravellersList(booking);
  const [copied, setCopied] = useState(false);

  const shortUrl = `https://letslivetours.com/${booking.shortCode}`;
  const summaryLabel = fin.isCombo ? `Combo (${services.length} services)` : cfg.shortLabel;
  const waText = `Hi ${booking.guestName}, your ${summaryLabel} booking (${booking.id}) for ${travellers.length} guest(s) is confirmed! View details & download your e-vouchers: ${shortUrl}`;

  function handleCopy(text: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-6 space-y-3">
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Short Mobile Client Link (Preview)
          </p>
          <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2">
            <span className="text-xs sm:text-sm font-mono font-semibold text-cyan-700 truncate">
              {shortUrl}
            </span>
            <button
              type="button"
              onClick={() => handleCopy(shortUrl)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-cyan-50 text-cyan-700 text-xs font-semibold hover:bg-cyan-100 cursor-pointer shrink-0"
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <button
            type="button"
            onClick={() => handleCopy(waText)}
            className="w-full py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer"
          >
            Copy Ready-to-Send WhatsApp Message
          </button>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2 text-xs text-slate-600">
          <p className="font-bold text-slate-800">What guests see on mobile ({travellers.length} Guests · {services.length} Service{services.length > 1 ? "s" : ""}):</p>
          <ul className="list-disc pl-4 space-y-1">
            <li>Full traveller roster ({travellers.map((t) => t.name).join(", ")})</li>
            <li>Every bundled flight, hotel, activity, train &amp; cab confirmation code</li>
            <li>Scannable QR verification pass + consolidated &amp; individual PDF vouchers</li>
            <li>Remaining balance pay button via Razorpay link (if partial)</li>
          </ul>
        </div>
      </div>

      {/* Mobile Frame */}
      <div className="lg:col-span-6 flex justify-center">
        <div className="w-full max-w-[340px] rounded-[28px] border-4 border-slate-800 overflow-hidden shadow-lg bg-[#f0fafa]">
          <div className="px-4 py-3 text-white flex items-center justify-between" style={{ background: "#004d5e" }}>
            <div>
              <p className="text-[10px] font-bold tracking-wider uppercase" style={{ color: "#F5A623" }}>
                LetsLive Tours
              </p>
              <p className="text-xs text-cyan-100">
                {fin.isCombo ? `Multi-Service Pass (${services.length})` : "Mobile Travel Pass"}
              </p>
            </div>
            <span className="text-[11px] font-mono bg-white/15 px-2 py-0.5 rounded">{booking.id}</span>
          </div>

          <div className="p-3.5 space-y-3">
            <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-700">
                  {booking.status.replace("-", " ")}
                </span>
                <span className="text-xs font-mono font-bold text-cyan-800">{fin.primaryRef}</span>
              </div>
              <p className="text-sm font-bold text-slate-900 leading-snug">{booking.title}</p>
              <p className="text-xs text-slate-500">
                {travellers.length} Guests · {booking.serviceDate}
              </p>
              <div className="flex flex-wrap gap-1 pt-1">
                {travellers.map((t) => (
                  <span key={t.id} className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-medium text-slate-700">
                    {t.name}
                  </span>
                ))}
              </div>
            </div>

            {/* Included Services List on Guest Phone */}
            <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Included Services ({services.length})
              </p>
              <div className="space-y-1.5">
                {services.map((srv) => {
                  const sCfg = SERVICE_CONFIG[srv.serviceType];
                  return (
                    <div key={srv.id} className="p-2 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-slate-800 truncate">{srv.title}</p>
                        <p className="text-[10px] text-slate-500">{sCfg.shortLabel} · Ref: {srv.referenceCode}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => generateMicroVoucherPdf(booking, srv.id)}
                        className="px-2 py-1 rounded bg-cyan-50 text-cyan-700 text-[10px] font-bold shrink-0 cursor-pointer hover:bg-cyan-100"
                      >
                        PDF
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-3">
              <div className="text-xs">
                <p className="font-bold text-slate-800 flex items-center gap-1">
                  <QrCode size={13} className="text-cyan-700" /> Quick Verification
                </p>
                <p className="text-slate-500 mt-0.5">Present at check-in / counter</p>
              </div>
              <QrSvgBlock seed={booking.id + fin.primaryRef} size={58} />
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Total Quote</span>
                <span className="font-bold text-slate-800">{formatCurrency(fin.sellingTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Paid</span>
                <span className="font-bold text-emerald-700">{formatCurrency(fin.paid)}</span>
              </div>
              {fin.pending > 0 && (
                <div className="flex justify-between pt-1 border-t border-slate-100">
                  <span className="font-bold text-slate-800">Balance Due</span>
                  <span className="font-bold text-amber-600">{formatCurrency(fin.pending)}</span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => generateMicroVoucherPdf(booking)}
                className="w-full py-2 rounded-xl text-center text-xs font-bold text-white cursor-pointer"
                style={{ background: "#004d5e" }}
              >
                Download Consolidated Voucher PDF
              </button>
              {fin.pending > 0 && (
                <div
                  className="w-full py-2 rounded-xl text-center text-xs font-bold text-slate-900"
                  style={{ background: "#F5A623" }}
                >
                  Pay Remaining {formatCurrency(fin.pending)}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MicroVoucherModal({
  booking,
  initialMode = "voucher",
  initialServiceId,
  onClose,
}: {
  booking: MicroBookingRecord;
  initialMode?: "voucher" | "client";
  initialServiceId?: string;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<"voucher" | "client">(initialMode);
  const [selectedServiceId, setSelectedServiceId] = useState<string | undefined>(initialServiceId);
  const [downloading, setDownloading] = useState(false);
  const services = getServicesList(booking);

  async function handleDownloadPdf() {
    setDownloading(true);
    try {
      await generateMicroVoucherPdf(booking, selectedServiceId);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 sticky top-0 bg-white z-20">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold px-2 py-1 rounded bg-slate-100 text-slate-700">
              {booking.id}
            </span>
            <div className="flex gap-1 bg-slate-100 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setMode("voucher")}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  mode === "voucher" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
                }`}
              >
                <FileText size={13} /> PDF Voucher
              </button>
              <button
                type="button"
                onClick={() => setMode("client")}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  mode === "client" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
                }`}
              >
                <Smartphone size={13} /> Client Mobile Link
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {mode === "voucher" && (
              <>
                <button
                  type="button"
                  disabled={downloading}
                  onClick={handleDownloadPdf}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600 text-white hover:bg-cyan-700 disabled:opacity-60 cursor-pointer"
                >
                  <Download size={13} /> {downloading ? "Generating..." : "Download PDF"}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Printer size={13} /> Print
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {mode === "voucher" && services.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5 pb-1">
              <span className="text-xs font-semibold text-slate-500 mr-1">Voucher Scope:</span>
              <button
                type="button"
                onClick={() => setSelectedServiceId(undefined)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  !selectedServiceId
                    ? "bg-cyan-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                Consolidated Combo ({services.length})
              </button>
              {services.map((srv) => (
                <button
                  key={srv.id}
                  type="button"
                  onClick={() => setSelectedServiceId(srv.id)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    selectedServiceId === srv.id
                      ? "bg-cyan-600 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <ServiceIcon type={srv.serviceType} size={12} />
                  <span>{SERVICE_CONFIG[srv.serviceType].shortLabel}: {srv.referenceCode}</span>
                </button>
              ))}
            </div>
          )}

          {mode === "voucher" ? (
            <MicroVoucherPreviewCard booking={booking} serviceId={selectedServiceId} />
          ) : (
            <MicroClientMobileCard booking={booking} />
          )}
        </div>
      </div>
    </div>
  );
}
