"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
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
  Globe,
  ExternalLink,
  Calendar,
  MapPin,
  ShieldCheck,
  FileText,
  Copy,
  Check,
  Download,
  Receipt,
  Sparkles,
} from "lucide-react";
import {
  MicroBookingRecord,
  MicroServiceType,
  SERVICE_CONFIG,
  computeMicroFinancials,
  formatTravellerAgeGender,
  formatTravellerIdLabel,
  getMicroPaxBreakdown,
  getServicesList,
  getTravellersList,
} from "./mockData";
import { AirlineLogoBadge } from "./airlineLogos";
import { MicroInvoiceCard } from "./MicroInvoiceCard";
import { MicroQuotationCard } from "./MicroQuotationCard";
import { generateMicroVoucherPdf } from "@/lib/generateMicroVoucherPdf";
import { generateMicroInvoicePdf } from "@/lib/generateMicroInvoicePdf";
import { generateMicroQuotationPdf } from "@/lib/generateMicroQuotationPdf";
import { formatCurrency, formatDate } from "@/lib/utils";

function parseVoucherAirportEndpoint(rawVal?: string): { cityOnly: string; cityCode: string; airportName: string } {
  const raw = String(rawVal || "").trim();
  if (!raw) return { cityOnly: "—", cityCode: "—", airportName: "" };
  const commaIdx = raw.indexOf(",");
  let cityPart = raw;
  let airportName = "";
  if (commaIdx > -1) {
    airportName = raw.slice(0, commaIdx).trim();
    cityPart = raw.slice(commaIdx + 1).trim() || raw;
  }
  const codeMatch = cityPart.match(/^(.+?)\s*\(([A-Za-z0-9]{2,6})\)$/);
  if (codeMatch) {
    const place = codeMatch[1].trim();
    const code = codeMatch[2].toUpperCase();
    if (!airportName && /\b(airport|aerodrome|heliport)\b/i.test(place)) {
      airportName = place;
      const shortCity = place.replace(/\s+(international\s+)?(airport|aerodrome|heliport).*$/i, "").trim() || place;
      return { cityOnly: shortCity, cityCode: `${shortCity} - ${code}`, airportName };
    }
    return { cityOnly: place, cityCode: `${place} - ${code}`, airportName };
  }
  return { cityOnly: cityPart, cityCode: cityPart, airportName };
}

function fmtVoucherDayDate(rawDate?: string): string {
  if (!rawDate) return "";
  const dt = new Date(rawDate);
  if (isNaN(dt.getTime())) return "";
  return dt.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

function fmtVoucherDuration(raw?: string): string {
  const s = String(raw || "").trim();
  if (!s) return "Direct";
  const m = s.match(/^(\d{1,2})\s*h(?:\s*(\d{1,2})\s*m)?$/i);
  if (!m) return s;
  const hh = String(Number(m[1])).padStart(2, "0");
  const mm = m[2] !== undefined ? ` ${String(Number(m[2])).padStart(2, "0")} m` : "";
  return `${hh} h${mm}`;
}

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
    case "visa":
      return <FileText size={size} />;
    case "insurance":
      return <ShieldCheck size={size} />;
    case "other":
      return <Sparkles size={size} />;
  }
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

function formatRoomCats(val: unknown): string {
  if (!val) return "";
  if (typeof val === "string") return val;
  if (Array.isArray(val)) {
    return val
      .map((c: any) => (typeof c === "string" ? c : `${c?.rooms || 1}x ${c?.roomType || "Room"}`))
      .filter(Boolean)
      .join(", ");
  }
  return "";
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
  const visas = resolved.filter((s) => s.serviceType === "visa");
  const insurances = resolved.filter((s) => s.serviceType === "insurance");
  const otherServices = resolved.filter((s) => s.serviceType === "other");

  const paxInfo = getMicroPaxBreakdown(booking);
  const paxSummary = paxInfo.summary;

  const displayAmount = isSingleSubVoucher ? resolved[0].sellingPrice : fin.sellingTotal;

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
          <div
            className="px-3 py-1.5 rounded-lg text-right"
            style={{
              backgroundColor: "rgba(255,255,255,0.12)",
              border: "1px solid rgba(255,255,255,0.25)",
            }}
          >
            <p className="text-[9px] uppercase tracking-widest" style={{ color: "#e0f5f7" }}>
              Booking Ref
            </p>
            <p className="text-sm font-mono font-bold text-white">{booking.id}</p>
          </div>
          <span className="text-[9px] font-bold tracking-wider uppercase" style={{ color: "#F5A623" }}>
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
                {paxSummary || `${paxInfo.totalPax} Guest(s)`}
              </p>
              <p className="text-[11px]" style={{ color: "#4a7a85" }}>
                {paxInfo.totalPax} Total Guest(s)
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

        {/* TRIP HERO & GALLERY PHOTOS */}
        {(booking.heroImage || (booking.galleryImages && booking.galleryImages.length > 0)) && (
          <div className="space-y-2.5">
            {booking.heroImage && (
              <div className="h-44 sm:h-52 w-full rounded-xl overflow-hidden border" style={{ borderColor: "#d4ecf0" }}>
                <img src={booking.heroImage} alt={booking.title} className="w-full h-full object-cover" />
              </div>
            )}
            {booking.galleryImages && booking.galleryImages.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {booking.galleryImages.slice(0, 4).map((imgUrl, gi) => (
                  <div key={gi} className="h-24 rounded-lg overflow-hidden border" style={{ borderColor: "#d4ecf0" }}>
                    <img src={imgUrl} alt={`Gallery ${gi + 1}`} className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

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
                    <th className="px-3 py-2 font-bold uppercase text-[10px]">Age / Gender</th>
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
                        {formatTravellerAgeGender(t)}
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px]" style={{ color: "#1a3a42" }}>
                        {formatTravellerIdLabel(t)}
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
            <div className="space-y-3">
              {flights.map((srv, fIdx) => {
                const d = srv.details || {};
                const flLegs: any[] = Array.isArray((d as any).legs) && (d as any).legs.length > 1 ? (d as any).legs : [];
                const isMultiStop = flLegs.length > 1;
                const compactEndpoint = (val?: string) => {
                  const s = String(val || "").trim();
                  if (!s) return "—";
                  const commaIdx = s.indexOf(",");
                  if (commaIdx > -1 && s.length > 26) {
                    const afterComma = s.slice(commaIdx + 1).trim();
                    if (afterComma) return afterComma;
                  }
                  return s;
                };
                const originLabel = compactEndpoint(isMultiStop ? (flLegs[0]?.from || d.from) : d.from);
                const destLabel = compactEndpoint(isMultiStop ? (flLegs[flLegs.length - 1]?.to || d.to) : d.to);
                const stopsLabel = isMultiStop
                  ? `${flLegs.length - 1} Stop${flLegs.length - 1 > 1 ? "s" : ""}`
                  : (d.stops || "Non Stop");
                const flightPnr = d.pnr || srv.referenceCode;
                const legsToRender: any[] = isMultiStop
                  ? flLegs
                  : [
                      {
                        airline: d.airline,
                        flightNumber: d.flightNumber,
                        from: d.from,
                        to: d.to,
                        departureTime: d.departure,
                        arrivalTime: d.arrival,
                        date: srv.serviceDate,
                      },
                    ];
                return (
                  <div
                    key={srv.id}
                    className="overflow-hidden rounded-xl"
                    style={{ border: "1px solid #bce3ea", backgroundColor: "#ffffff" }}
                  >
                    <div
                      className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
                      style={{ backgroundColor: "#f0fafa", borderBottom: "1px solid #d4ecf0" }}
                    >
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wide"
                          style={{ backgroundColor: "#004d5e", color: "#ffffff" }}
                        >
                          Flight {fIdx + 1}
                        </span>
                        <span className="text-xs font-bold" style={{ color: "#004d5e" }}>
                          {originLabel} → {destLabel}
                        </span>
                        <span
                          className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                          style={
                            isMultiStop
                              ? { backgroundColor: "#FEF3DC", color: "#92400e", border: "1px solid #f5e3c8" }
                              : { backgroundColor: "#e0f5f7", color: "#007a96", border: "1px solid #bce3ea" }
                          }
                        >
                          {stopsLabel}{d.duration ? ` · ${d.duration}` : ""}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {srv.serviceDate && (
                          <span className="text-[11px] font-semibold" style={{ color: "#4a7a85" }}>
                            {formatDate(srv.serviceDate)}
                          </span>
                        )}
                        {flightPnr && (
                          <span
                            className="px-2 py-0.5 rounded font-mono text-[11px] font-bold"
                            style={{ backgroundColor: "#004d5e", color: "#ffffff" }}
                          >
                            PNR: {flightPnr}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-3.5 space-y-3">
                      {legsToRender.map((lg, lIdx) => {
                        const parts = String(!isMultiStop ? d.schedule || "" : "").split("→").map((x: string) => x.trim());
                        const segDep = lg.departureTime || lg.departure || (lIdx === 0 ? d.departure || parts[0] || "" : "");
                        const segArr = lg.arrivalTime || lg.arrival || (lIdx === 0 ? d.arrival || parts[1] || "" : "");
                        const segDate = fmtVoucherDayDate(lg.date || srv.serviceDate);
                        const orig = parseVoucherAirportEndpoint(lg.from);
                        const dest = parseVoucherAirportEndpoint(lg.to);
                        const segDur = lg.duration || (!isMultiStop ? d.duration : "");
                        const segBaggage = [d.baggage, d.seats ? `Seats: ${d.seats}` : "", d.cabinClass]
                          .filter(Boolean)
                          .join(" · ");
                        return (
                          <Fragment key={`${srv.id}-leg-${lIdx}`}>
                            {lIdx > 0 && (
                              <div
                                className="px-3 py-1.5 rounded-lg text-[11px] font-bold text-amber-800"
                                style={{ backgroundColor: "#fffbeb", border: "1px solid #fde68a" }}
                              >
                                ⏱ {lg.layoverNote || lg.notes || `Layover at ${lg.from || "Transit"} · Change of planes`}
                              </div>
                            )}
                            <div
                              className="rounded-lg p-3.5 space-y-2.5"
                              style={{ border: "1px solid #e2eff2", backgroundColor: "#ffffff" }}
                            >
                              <div className="grid grid-cols-1 md:grid-cols-[minmax(120px,auto)_minmax(0,1.35fr)_minmax(76px,auto)_minmax(0,1.35fr)] items-start gap-3">
                                <div className="font-bold text-xs" style={{ color: "#0a1a1f" }}>
                                  <AirlineLogoBadge
                                    airline={lg.airline || d.airline}
                                    flightNumber={lg.flightNumber}
                                    logoUrl={srv.logoUrl}
                                    size="md"
                                    showName
                                  />
                                </div>

                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-slate-800">{orig.cityCode}</p>
                                  <p className="text-xs text-slate-700 mt-0.5 whitespace-nowrap">
                                    {segDep && <strong className="text-sm font-extrabold text-slate-900">{segDep}</strong>}
                                    {segDate ? (segDep ? `, ${segDate}` : segDate) : ""}
                                  </p>
                                  {orig.airportName && (
                                    <p className="text-[11px] text-slate-500 leading-snug mt-0.5">{orig.airportName}</p>
                                  )}
                                </div>

                                <div className="flex flex-col items-center justify-center pt-1.5 px-1">
                                  <span className="text-[11px] font-semibold text-slate-700 whitespace-nowrap">
                                    {fmtVoucherDuration(segDur)}
                                  </span>
                                  <div className="w-16 h-0.5 bg-slate-300 rounded mt-1" />
                                </div>

                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-slate-800">{dest.cityCode}</p>
                                  <p className="text-xs text-slate-700 mt-0.5 whitespace-nowrap">
                                    {segArr && <strong className="text-sm font-extrabold text-slate-900">{segArr}</strong>}
                                    {segDate ? (segArr ? `, ${segDate}` : segDate) : ""}
                                  </p>
                                  {dest.airportName && (
                                    <p className="text-[11px] text-slate-500 leading-snug mt-0.5">{dest.airportName}</p>
                                  )}
                                </div>
                              </div>

                              {segBaggage && (
                                <div className="pt-2 border-t border-dashed border-slate-200 text-[11px] text-slate-600 font-medium">
                                  {segBaggage}
                                </div>
                              )}
                            </div>
                          </Fragment>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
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
                          {[formatRoomCats(d.roomCategories) || d.roomCategory, d.mealPlan, d.nights].filter(Boolean).join(" · ") || "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {hotels.some((h) => h.images && h.images.length > 0) && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2.5">
                {hotels
                  .flatMap((h) => (h.images || []).map((img) => ({ img, alt: h.title })))
                  .slice(0, 4)
                  .map((item, idx) => (
                    <div key={idx} className="h-24 rounded-lg overflow-hidden border" style={{ borderColor: "#d4ecf0" }}>
                      <img src={item.img} alt={item.alt} className="w-full h-full object-cover" />
                    </div>
                  ))}
              </div>
            )}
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
                    {srv.images && srv.images.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2.5">
                        {srv.images.slice(0, 4).map((imgUrl, ti) => (
                          <div key={ti} className="h-20 rounded-lg overflow-hidden border" style={{ borderColor: "#d4ecf0" }}>
                            <img src={imgUrl} alt={srv.title} className="w-full h-full object-cover" />
                          </div>
                        ))}
                      </div>
                    )}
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
                    {srv.images && srv.images.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2.5">
                        {srv.images.slice(0, 4).map((imgUrl, ai) => (
                          <div key={ai} className="h-20 rounded-lg overflow-hidden border" style={{ borderColor: "#d4ecf0" }}>
                            <img src={imgUrl} alt={d.activityName || srv.title} className="w-full h-full object-cover" />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* VISA PROCESSING SECTION */}
        {visas.length > 0 && (
          <div>
            <div className="flex items-center gap-2 pb-1.5 mb-2.5" style={{ borderBottom: "1px solid #d4ecf0" }}>
              <FileText size={15} style={{ color: "#7e22ce" }} />
              <h5 className="text-xs font-extrabold uppercase tracking-wider" style={{ color: "#004d5e" }}>
                VISA PROCESSING &amp; DOCUMENTATION
              </h5>
            </div>
            <div className="space-y-3">
              {visas.map((srv) => {
                const d = srv.details || {};
                const checklistArr = Array.isArray((d as any).checklist)
                  ? ((d as any).checklist as string[])
                  : d.checklistSummary
                    ? String(d.checklistSummary).split(" · ").filter(Boolean)
                    : [];
                return (
                  <div key={srv.id} className="rounded-lg p-3.5 bg-white" style={{ border: "1px solid #e9d5ff", borderLeft: "4px solid #7e22ce" }}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold" style={{ color: "#004d5e" }}>
                        {d.country || "International"} · {d.visaType || srv.title}
                      </span>
                      <span className="px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase" style={{ backgroundColor: "#faf5ff", color: "#6b21a8" }}>
                        REF: {srv.referenceCode}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] mt-1.5" style={{ color: "#1a3a42" }}>
                      {d.entryType && <span><strong style={{ color: "#4a7a85" }}>ENTRY:</strong> {d.entryType}</span>}
                      {d.stayValidity && <span><strong style={{ color: "#4a7a85" }}>VALIDITY:</strong> {d.stayValidity}</span>}
                      {d.processingTime && <span><strong style={{ color: "#4a7a85" }}>PROCESSING:</strong> {d.processingTime}</span>}
                      {d.biometricsMode && <span><strong style={{ color: "#4a7a85" }}>FILING:</strong> {d.biometricsMode}{d.vfsCity ? ` (${d.vfsCity})` : ""}</span>}
                    </div>
                    {checklistArr.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-slate-100">
                        <p className="text-[10px] font-bold uppercase text-purple-700 mb-1">Required Checklist</p>
                        <ul className="list-disc pl-4 space-y-0.5 text-[11px]" style={{ color: "#4a7a85" }}>
                          {checklistArr.map((docItem, ci) => <li key={ci}>{docItem}</li>)}
                        </ul>
                      </div>
                    )}
                    {srv.images && srv.images.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2.5">
                        {srv.images.slice(0, 4).map((imgUrl, vi) => (
                          <div key={vi} className="h-20 rounded-lg overflow-hidden border" style={{ borderColor: "#e9d5ff" }}>
                            <img src={imgUrl} alt={srv.title} className="w-full h-full object-cover" />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TRAVEL INSURANCE SECTION */}
        {insurances.length > 0 && (
          <div>
            <div className="flex items-center gap-2 pb-1.5 mb-2.5" style={{ borderBottom: "1px solid #d4ecf0" }}>
              <ShieldCheck size={15} style={{ color: "#0f766e" }} />
              <h5 className="text-xs font-extrabold uppercase tracking-wider" style={{ color: "#004d5e" }}>
                TRAVEL &amp; MEDICAL INSURANCE
              </h5>
            </div>
            <div className="space-y-3">
              {insurances.map((srv) => {
                const d = srv.details || {};
                const benefitsArr = Array.isArray((d as any).benefits)
                  ? ((d as any).benefits as string[])
                  : d.benefitsSummary
                    ? String(d.benefitsSummary).split(" · ").filter(Boolean)
                    : [];
                return (
                  <div key={srv.id} className="rounded-lg p-3.5 bg-white" style={{ border: "1px solid #99f6e4", borderLeft: "4px solid #0f766e" }}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold" style={{ color: "#004d5e" }}>
                        {d.insurer || "Travel Insurance"} {d.planName ? `· ${d.planName}` : ""}
                      </span>
                      <span className="px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase" style={{ backgroundColor: "#f0fdfa", color: "#0f766e" }}>
                        POLICY REF: {srv.referenceCode}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] mt-1.5" style={{ color: "#1a3a42" }}>
                      {d.coverageAmount && <span><strong style={{ color: "#4a7a85" }}>SUM INSURED:</strong> {d.coverageAmount}</span>}
                      {d.region && <span><strong style={{ color: "#4a7a85" }}>REGION:</strong> {d.region}</span>}
                      {(d.startDate || d.endDate) && <span><strong style={{ color: "#4a7a85" }}>PERIOD:</strong> {d.startDate || formatDate(srv.serviceDate)} → {d.endDate || "—"}</span>}
                      {d.deductible && <span><strong style={{ color: "#4a7a85" }}>DEDUCTIBLE:</strong> {d.deductible}</span>}
                    </div>
                    {benefitsArr.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-slate-100">
                        <p className="text-[10px] font-bold uppercase text-teal-700 mb-1">Covered Benefits</p>
                        <ul className="list-disc pl-4 space-y-0.5 text-[11px]" style={{ color: "#4a7a85" }}>
                          {benefitsArr.map((bItem, bi) => <li key={bi}>{bItem}</li>)}
                        </ul>
                      </div>
                    )}
                    {srv.images && srv.images.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2.5">
                        {srv.images.slice(0, 4).map((imgUrl, ii) => (
                          <div key={ii} className="h-20 rounded-lg overflow-hidden border" style={{ borderColor: "#99f6e4" }}>
                            <img src={imgUrl} alt={srv.title} className="w-full h-full object-cover" />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* OTHER AGENCY SERVICES SECTION */}
        {otherServices.length > 0 && (
          <div>
            <div className="flex items-center gap-2 pb-1.5 mb-2.5" style={{ borderBottom: "1px solid #d4ecf0" }}>
              <Sparkles size={15} style={{ color: "#be123c" }} />
              <h5 className="text-xs font-extrabold uppercase tracking-wider" style={{ color: "#004d5e" }}>
                PASSPORT, FOREX, eSIM &amp; AGENCY SERVICES
              </h5>
            </div>
            <div className="space-y-3">
              {otherServices.map((srv) => {
                const d = srv.details || {};
                const deliverablesArr = Array.isArray((d as any).deliverables)
                  ? ((d as any).deliverables as string[])
                  : d.deliverablesSummary
                    ? String(d.deliverablesSummary).split(" · ").filter(Boolean)
                    : [];
                return (
                  <div key={srv.id} className="rounded-lg p-3.5 bg-white" style={{ border: "1px solid #fecdd3", borderLeft: "4px solid #be123c" }}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold" style={{ color: "#004d5e" }}>
                        {d.serviceName || srv.title}
                      </span>
                      <span className="px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase" style={{ backgroundColor: "#fff1f2", color: "#be123c" }}>
                        REF: {srv.referenceCode}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] mt-1.5" style={{ color: "#1a3a42" }}>
                      {d.serviceCategoryLabel && <span><strong style={{ color: "#4a7a85" }}>CATEGORY:</strong> {d.serviceCategoryLabel}</span>}
                      {d.provider && <span><strong style={{ color: "#4a7a85" }}>PARTNER:</strong> {d.provider}</span>}
                      {d.validity && <span><strong style={{ color: "#4a7a85" }}>VALIDITY / SPEC:</strong> {d.validity}</span>}
                      {d.fulfilmentMode && <span><strong style={{ color: "#4a7a85" }}>DELIVERY:</strong> {d.fulfilmentMode}</span>}
                    </div>
                    {deliverablesArr.length > 0 && (
                      <ul className="list-disc pl-4 space-y-0.5 text-[11px] mt-2" style={{ color: "#4a7a85" }}>
                        {deliverablesArr.map((delItem, di) => <li key={di}>{delItem}</li>)}
                      </ul>
                    )}
                    {srv.images && srv.images.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2.5">
                        {srv.images.slice(0, 4).map((imgUrl, oi) => (
                          <div key={oi} className="h-20 rounded-lg overflow-hidden border" style={{ borderColor: "#fecdd3" }}>
                            <img src={imgUrl} alt={srv.title} className="w-full h-full object-cover" />
                          </div>
                        ))}
                      </div>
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
            <div className="flex flex-col items-end gap-1.5 shrink-0">
              <img
                src="/logo.png"
                alt="LetsLive Tours"
                className="h-14 w-auto object-contain"
              />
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

export function MicroClientWebViewCard({
  booking,
  fullPage = false,
}: {
  booking: MicroBookingRecord;
  fullPage?: boolean;
}) {
  const cfg = SERVICE_CONFIG[booking.serviceType];
  const fin = computeMicroFinancials(booking);
  const services = getServicesList(booking);
  const travellers = getTravellersList(booking);
  const paxInfo = getMicroPaxBreakdown(booking);
  const [copied, setCopied] = useState<"url" | "wa" | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const shortUrl = `https://letslivetours.com/${booking.shortCode}`;
  const summaryLabel = fin.isCombo ? `Combo (${services.length} services)` : cfg.shortLabel;
  const waText = `Hi ${booking.guestName}, your ${summaryLabel} booking (${booking.id}) for ${paxInfo.shortLabel} (${paxInfo.totalPax} guest(s)) is confirmed! View details & download your e-vouchers: ${shortUrl}`;

  function handleCopy(text: string, type: "url" | "wa") {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => { });
    }
    setCopied(type);
    setTimeout(() => setCopied(null), 1800);
  }

  async function triggerPdf(serviceId?: string) {
    const key = serviceId || "all";
    setDownloadingId(key);
    try {
      await generateMicroVoucherPdf(booking, serviceId);
    } finally {
      setDownloadingId(null);
    }
  }

  const paxSummary = paxInfo.summary || `${paxInfo.totalPax} Guest(s)`;

  return (
    <div className="space-y-4">
      {/* Admin Share Bar (shown when embedded inside Admin Modal or Ops Tab) */}
      {!fullPage && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Client Link:
            </span>
            <span className="text-xs sm:text-sm font-mono font-semibold text-cyan-700 bg-white border border-slate-200 rounded-lg px-2.5 py-1 truncate">
              {shortUrl}
            </span>
            <button
              type="button"
              onClick={() => handleCopy(shortUrl, "url")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-cyan-700 text-xs font-semibold hover:bg-cyan-50 cursor-pointer shrink-0"
            >
              {copied === "url" ? <Check size={13} /> : <Copy size={13} />}
              {copied === "url" ? "Copied Link" : "Copy Link"}
            </button>
            <button
              type="button"
              onClick={() => handleCopy(waText, "wa")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer shrink-0"
            >
              {copied === "wa" ? <Check size={13} /> : <Copy size={13} />}
              {copied === "wa" ? "Copied WhatsApp" : "Copy WhatsApp Msg"}
            </button>
          </div>

          <Link
            href={`/micro-booking-preview/${booking.id}`}
            target="_blank"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 shrink-0"
          >
            <ExternalLink size={13} /> Open Fullscreen Page
          </Link>
        </div>
      )}

      {/* Device-Agnostic Client Frontend Web View (matches letslivetours.com/itinerary/[id]) */}
      <div
        className={
          fullPage
            ? "bg-white min-h-screen"
            : "rounded-2xl border border-slate-200 overflow-hidden bg-white shadow-sm"
        }
      >
        {/* Client Navbar Strip */}
        <div className="border-b border-slate-200 bg-white/95 backdrop-blur sticky top-0 z-10">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <img src="/logo.png" alt="LetsLive Tours" className="h-10 w-auto object-contain" />
              <div className="hidden sm:block border-l border-slate-200 pl-3">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Client Booking Portal
                </p>
                <p className="text-xs font-semibold text-slate-700">www.letslivetours.com</p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                {booking.status.replace("-", " ").toUpperCase()}
              </span>
              <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                #{booking.id}
              </span>
            </div>
          </div>
        </div>

        {/* Main Responsive Container */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
          {/* Private Dossier Overview Header (mirrors letslivetours.com/itinerary/[id]) */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className="text-[10px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full border"
                  style={{
                    color: "#8a5a2b",
                    backgroundColor: "rgba(245, 166, 35, 0.1)",
                    borderColor: "rgba(245, 166, 35, 0.28)",
                  }}
                >
                  CONFIRMED BOOKING DOSSIER
                </span>
                <span className="text-xs sm:text-sm text-slate-600">
                  Booked for <strong className="text-slate-900">{booking.guestName}</strong>
                </span>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                {booking.guestPhone} · {booking.guestEmail}
              </span>
            </div>

            <div>
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 leading-tight">
                {booking.title}
              </h2>
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {services.map((srv) => (
                  <span
                    key={srv.id}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-cyan-50 text-cyan-800 border border-cyan-100"
                  >
                    <ServiceIcon type={srv.serviceType} size={12} />
                    {SERVICE_CONFIG[srv.serviceType].shortLabel}
                  </span>
                ))}
              </div>
            </div>

            {/* 4-Column Responsive Key Facts Ribbon */}
            <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/70 overflow-hidden">
              <div className="p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Calendar size={12} className="text-amber-600" /> Travel Dates
                </p>
                <p className="text-xs sm:text-sm font-bold text-slate-900 mt-1">
                  {formatDate(booking.serviceDate)}
                  {booking.endDate ? ` – ${formatDate(booking.endDate)}` : ""}
                </p>
              </div>
              <div className="p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Users size={12} className="text-cyan-600" /> Party &amp; Guests
                </p>
                <p className="text-xs sm:text-sm font-bold text-slate-900 mt-1">{paxSummary}</p>
              </div>
              <div className="p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Included Services
                </p>
                <p className="text-xs sm:text-sm font-bold text-slate-900 mt-1">
                  {fin.isCombo ? `${services.length} Combined Services` : cfg.label}
                </p>
              </div>
              <div className="p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Primary Reference
                </p>
                <p className="text-xs sm:text-sm font-mono font-bold text-cyan-800 mt-1">
                  {fin.primaryRef}
                </p>
              </div>
            </div>
          </div>

          {/* Responsive 2-Column Content Grid (mirrors letslivetours.com 1fr + 340px layout) */}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 items-start">
            {/* Left Main Content */}
            <div className="space-y-5">
              {/* Travellers Card */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Users size={16} className="text-cyan-700" />
                  Confirmed Guests ({travellers.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {travellers.map((t, i) => (
                    <div
                      key={t.id || i}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-100"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {i + 1}. {t.name}
                        </p>
                        <p className="text-[11px] text-slate-500 capitalize">
                          {t.type}
                          {t.age ? ` · ${t.age} yrs` : ""}
                          {t.gender ? ` · ${t.gender}` : ""}
                        </p>
                      </div>
                      <span className="text-[11px] font-mono text-slate-600 shrink-0">
                        {formatTravellerIdLabel(t)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Service-by-Service Schedule & Confirmation Cards */}
              <div className="space-y-3.5">
                <h3 className="text-sm font-bold text-slate-900">
                  Your Confirmed Services &amp; Vouchers ({services.length})
                </h3>

                {services.map((srv) => {
                  const sCfg = SERVICE_CONFIG[srv.serviceType];
                  const d = srv.details || {};
                  return (
                    <div
                      key={srv.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-2xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          {srv.serviceType === "flight" ? (
                            <AirlineLogoBadge
                              airline={d.airline}
                              flightNumber={d.flightNumber}
                              logoUrl={srv.logoUrl}
                              size="xl"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-700 flex items-center justify-center shrink-0">
                              {srv.serviceType === "cab" ? (
                                <TransportModeBadgeIcon mode={d.transportMode} vehicle={d.vehicleType} />
                              ) : (
                                <ServiceIcon type={srv.serviceType} size={18} />
                              )}
                            </div>
                          )}
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                                {srv.serviceType === "cab" && d.transportMode
                                  ? `${d.transportMode}${d.sharingType ? ` · ${d.sharingType}` : ""}`
                                  : sCfg.shortLabel}
                              </span>
                              <span className="text-xs font-mono font-bold text-cyan-700">
                                Ref: {srv.referenceCode}
                              </span>
                            </div>
                            <h4 className="text-base font-bold text-slate-900 mt-1">{srv.title}</h4>
                            <p className="text-xs text-slate-500 mt-0.5">
                              Scheduled: {formatDate(srv.serviceDate)}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={downloadingId === srv.id}
                          onClick={() => triggerPdf(srv.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-cyan-50 hover:text-cyan-800 hover:border-cyan-200 transition-colors cursor-pointer shrink-0"
                        >
                          <Download size={13} />
                          {downloadingId === srv.id ? "Preparing..." : "Download E-Voucher"}
                        </button>
                      </div>

                      {/* Service-Specific Details Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 pt-2 border-t border-slate-100 text-xs">
                        {srv.serviceType === "flight" && (
                          Array.isArray((d as any).legs) && (d as any).legs.length > 1 ? (
                            <div className="col-span-full space-y-2.5">
                              {((d as any).legs as any[]).map((lg, li) => (
                                <div key={li} className="space-y-1.5">
                                  {li > 0 && (lg.layoverNote || lg.notes) && (
                                    <div className="px-2.5 py-1 rounded bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold">
                                      ⏱ {lg.layoverNote || lg.notes}
                                    </div>
                                  )}
                                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-2">
                                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                      <span className="font-bold text-slate-700">
                                        Seg {li + 1} · {lg.airline || d.airline} {lg.flightNumber || ""}
                                      </span>
                                      <span className="text-slate-600 font-medium">
                                        {[lg.departureTime || lg.departure, lg.arrivalTime || lg.arrival].filter(Boolean).join(" → ") || "—"}
                                        {[d.baggage, d.seats ? `Seats: ${d.seats}` : ""].filter(Boolean).length > 0
                                          ? ` · ${[d.baggage, d.seats ? `Seats: ${d.seats}` : ""].filter(Boolean).join(" · ")}`
                                          : ""}
                                      </span>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2">
                                      <div className="rounded-md bg-cyan-50/60 border border-cyan-200/70 px-2.5 py-1.5">
                                        <span className="text-[9px] font-bold uppercase text-cyan-700 block">From</span>
                                        <p className="font-semibold text-slate-800 leading-snug">{lg.from || "—"}</p>
                                      </div>
                                      <ArrowRight size={13} className="hidden sm:block text-amber-500" />
                                      <div className="rounded-md bg-amber-50/70 border border-amber-200/70 px-2.5 py-1.5">
                                        <span className="text-[9px] font-bold uppercase text-amber-700 block">To</span>
                                        <p className="font-semibold text-slate-800 leading-snug">{lg.to || "—"}</p>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                          <div className="col-span-full space-y-2">
                            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2">
                              <div className="rounded-lg bg-cyan-50/60 border border-cyan-200/70 p-2.5">
                                <span className="text-[10px] font-bold uppercase text-cyan-700 block">From</span>
                                <p className="font-semibold text-slate-800 mt-0.5 leading-snug">{d.from || "—"}</p>
                              </div>
                              <ArrowRight size={14} className="hidden sm:block text-amber-500" />
                              <div className="rounded-lg bg-amber-50/70 border border-amber-200/70 p-2.5">
                                <span className="text-[10px] font-bold uppercase text-amber-700 block">To</span>
                                <p className="font-semibold text-slate-800 mt-0.5 leading-snug">{d.to || "—"}</p>
                              </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <div className="bg-slate-50 rounded-lg p-2.5">
                                <span className="text-[10px] font-bold uppercase text-slate-400">Timing</span>
                                <p className="font-semibold text-slate-800 mt-0.5">{d.schedule || "—"}</p>
                              </div>
                              <div className="bg-slate-50 rounded-lg p-2.5">
                                <span className="text-[10px] font-bold uppercase text-slate-400">Baggage &amp; Seats</span>
                                <p className="font-semibold text-slate-800 mt-0.5">
                                  {[d.baggage, d.seats ? `Seats: ${d.seats}` : ""].filter(Boolean).join(" · ") || "As per ticket"}
                                </p>
                              </div>
                            </div>
                          </div>
                          )
                        )}

                        {srv.serviceType === "train" && (
                          <>
                            <div className="bg-slate-50 rounded-lg p-2.5">
                              <span className="text-[10px] font-bold uppercase text-slate-400">Route</span>
                              <p className="font-semibold text-slate-800 mt-0.5">
                                {d.from || "—"} → {d.to || "—"}
                              </p>
                            </div>
                            <div className="bg-slate-50 rounded-lg p-2.5">
                              <span className="text-[10px] font-bold uppercase text-slate-400">Schedule</span>
                              <p className="font-semibold text-slate-800 mt-0.5">{d.schedule || "—"}</p>
                            </div>
                            <div className="bg-slate-50 rounded-lg p-2.5">
                              <span className="text-[10px] font-bold uppercase text-slate-400">Coach / Berth</span>
                              <p className="font-semibold text-slate-800 mt-0.5">
                                {[d.travelClass, d.coachBerth].filter(Boolean).join(" · ") || "—"}
                              </p>
                            </div>
                          </>
                        )}

                        {srv.serviceType === "hotel" && (
                          <>
                            <div className="bg-slate-50 rounded-lg p-2.5">
                              <span className="text-[10px] font-bold uppercase text-slate-400">Check-In / Out</span>
                              <p className="font-semibold text-slate-800 mt-0.5">
                                {d.checkIn || formatDate(srv.serviceDate)} → {d.checkOut || "—"}
                              </p>
                            </div>
                            <div className="bg-slate-50 rounded-lg p-2.5">
                              <span className="text-[10px] font-bold uppercase text-slate-400">Room Category</span>
                              <p className="font-semibold text-slate-800 mt-0.5">{formatRoomCats(d.roomCategories) || d.roomCategory || "—"}</p>
                            </div>
                            <div className="bg-slate-50 rounded-lg p-2.5">
                              <span className="text-[10px] font-bold uppercase text-slate-400">Meal Plan</span>
                              <p className="font-semibold text-slate-800 mt-0.5">{d.mealPlan || "—"}</p>
                            </div>
                          </>
                        )}

                        {srv.serviceType === "cab" && (
                          <>
                            <div className="bg-slate-50 rounded-lg p-2.5 sm:col-span-2">
                              <span className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                                <MapPin size={10} /> Pickup / Boarding → Drop / Arrival
                              </span>
                              <p className="font-semibold text-slate-800 mt-0.5">
                                {d.pickup || "—"} → {d.drop || "—"}
                              </p>
                            </div>
                            <div className="bg-slate-50 rounded-lg p-2.5">
                              <span className="text-[10px] font-bold uppercase text-slate-400">
                                Vehicle / Vessel &amp; Seat
                              </span>
                              <p className="font-semibold text-slate-800 mt-0.5">
                                {[d.vehicleType, d.seatOrTicket].filter(Boolean).join(" · ") || "—"}
                              </p>
                            </div>
                            {(d.driverName || d.driverPhone || d.vehicleNumber) && (
                              <div className="bg-slate-50 rounded-lg p-2.5 sm:col-span-3">
                                <span className="text-[10px] font-bold uppercase text-slate-400">
                                  Operator / Driver Contact
                                </span>
                                <p className="font-semibold text-slate-800 mt-0.5">
                                  {[d.driverName, d.driverPhone, d.vehicleNumber].filter(Boolean).join(" · ")}
                                </p>
                              </div>
                            )}
                          </>
                        )}

                        {srv.serviceType === "activity" && (
                          <>
                            <div className="bg-slate-50 rounded-lg p-2.5">
                              <span className="text-[10px] font-bold uppercase text-slate-400">Date &amp; Slot</span>
                              <p className="font-semibold text-slate-800 mt-0.5">
                                {d.date || formatDate(srv.serviceDate)} · {d.timeSlot || "Timed Entry"}
                              </p>
                            </div>
                            <div className="bg-slate-50 rounded-lg p-2.5">
                              <span className="text-[10px] font-bold uppercase text-slate-400">Venue</span>
                              <p className="font-semibold text-slate-800 mt-0.5">{d.venue || "—"}</p>
                            </div>
                            <div className="bg-slate-50 rounded-lg p-2.5">
                              <span className="text-[10px] font-bold uppercase text-slate-400">Inclusions</span>
                              <p className="font-semibold text-slate-800 mt-0.5">{d.inclusions || "Standard Entry"}</p>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {booking.notes && (
                <div className="rounded-2xl border border-slate-200 bg-[#f0fafa] p-4 text-xs text-slate-700">
                  <strong className="text-slate-900">Important Travel Note: </strong>
                  {booking.notes}
                </div>
              )}
            </div>

            {/* Right Sticky Payment & Voucher Download Card (matches package checkout sidebar) */}
            <div className="lg:sticky lg:top-20 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Booking Payment Summary
                </p>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-2xl font-extrabold text-slate-900">
                    {formatCurrency(fin.sellingTotal)}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${fin.paymentState === "paid"
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-amber-100 text-amber-800"
                      }`}
                  >
                    {fin.paymentState === "paid" ? "Fully Paid" : fin.paymentState}
                  </span>
                </div>
              </div>

              <div className="space-y-2 py-3 border-y border-slate-100 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Paid Received</span>
                  <span className="font-bold text-emerald-700">{formatCurrency(fin.paid)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Pending Balance</span>
                  <span className={`font-bold ${fin.pending > 0 ? "text-amber-600" : "text-slate-800"}`}>
                    {fin.pending > 0 ? formatCurrency(fin.pending) : "Nil"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Travellers</span>
                  <span className="font-semibold text-slate-800">{travellers.length} Guest(s)</span>
                </div>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={downloadingId === "all"}
                  onClick={() => triggerPdf()}
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-2 cursor-pointer transition-opacity hover:opacity-95 disabled:opacity-60"
                  style={{ backgroundColor: "#004d5e" }}
                >
                  <Download size={14} />
                  {downloadingId === "all"
                    ? "Generating Consolidated PDF..."
                    : fin.isCombo
                      ? "Download Consolidated Voucher PDF"
                      : "Download Official Voucher PDF"}
                </button>

                {fin.pending > 0 && (
                  <button
                    type="button"
                    className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-slate-950 flex items-center justify-center gap-2 cursor-pointer"
                    style={{ backgroundColor: "#F5A623" }}
                  >
                    Pay Remaining {formatCurrency(fin.pending)} (Preview)
                  </button>
                )}
              </div>

              <div className="pt-2 space-y-2 text-[11px] text-slate-600">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={14} className="text-emerald-600 shrink-0" />
                  <span>Carry original Photo ID / Passport at boarding &amp; hotel check-in.</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={14} className="text-cyan-700 shrink-0" />
                  <span>24/7 Support: +91 77700 88466 · info@letslivetours.com</span>
                </div>
              </div>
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
  initialMode?: "voucher" | "invoice" | "quote" | "client";
  initialServiceId?: string;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<"voucher" | "invoice" | "quote" | "client">(initialMode);
  const [selectedServiceId, setSelectedServiceId] = useState<string | undefined>(initialServiceId);
  const [downloading, setDownloading] = useState(false);
  const services = getServicesList(booking);

  async function handleDownloadPdf() {
    setDownloading(true);
    try {
      if (mode === "invoice") {
        await generateMicroInvoicePdf(booking);
      } else if (mode === "quote") {
        await generateMicroQuotationPdf(booking);
      } else {
        await generateMicroVoucherPdf(booking, selectedServiceId);
      }
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 sticky top-0 bg-white z-20">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold px-2 py-1 rounded bg-slate-100 text-slate-700">
              {booking.id}
            </span>
            <div className="flex gap-1 bg-slate-100 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setMode("quote")}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${mode === "quote" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
                  }`}
              >
                <Sparkles size={13} /> Quotation
              </button>
              <button
                type="button"
                onClick={() => setMode("voucher")}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${mode === "voucher" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
                  }`}
              >
                <FileText size={13} /> PDF Voucher
              </button>
              <button
                type="button"
                onClick={() => setMode("invoice")}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${mode === "invoice" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
                  }`}
              >
                <Receipt size={13} /> Tax Invoice (GST)
              </button>
              <button
                type="button"
                onClick={() => setMode("client")}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${mode === "client" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
                  }`}
              >
                <Globe size={13} /> Client Web View
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(mode === "voucher" || mode === "invoice" || mode === "quote") && (
              <>
                <button
                  type="button"
                  disabled={downloading}
                  onClick={handleDownloadPdf}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600 text-white hover:bg-cyan-700 disabled:opacity-60 cursor-pointer"
                >
                  <Download size={13} />{" "}
                  {downloading
                    ? "Generating..."
                    : mode === "invoice"
                      ? "Download Invoice PDF"
                      : mode === "quote"
                        ? "Download Quote PDF"
                        : "Download PDF"}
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
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${!selectedServiceId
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
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${selectedServiceId === srv.id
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

          {mode === "quote" ? (
            <MicroQuotationCard booking={booking} />
          ) : mode === "voucher" ? (
            <MicroVoucherPreviewCard booking={booking} serviceId={selectedServiceId} />
          ) : mode === "invoice" ? (
            <MicroInvoiceCard booking={booking} />
          ) : (
            <MicroClientWebViewCard booking={booking} />
          )}
        </div>
      </div>
    </div>
  );
}
