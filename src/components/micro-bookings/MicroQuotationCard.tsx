"use client";

import {
  Briefcase,
  Clock,
  Info,
  Luggage,
  Plane,
  RefreshCw,
} from "lucide-react";
import {
  COMPANY_BILLING_INFO,
  MicroBookingRecord,
  MicroServiceItem,
  SERVICE_CONFIG,
  computeMicroFinancials,
  getMicroPaxBreakdown,
  getServicesList,
  getTravellersList,
} from "./mockData";
import { AirlineLogoBadge } from "./airlineLogos";
import { formatCurrency, formatDate } from "@/lib/utils";

function parseAirportEndpoint(rawVal?: string): { cityOnly: string; cityCode: string; airportName: string } {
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

function fmtShortDayDate(rawDate?: string): string {
  if (!rawDate) return "";
  const dt = new Date(rawDate);
  if (isNaN(dt.getTime())) return "";
  return dt.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

function fmtPerPax(total: number, pax: number): string {
  const perPax = pax > 0 ? total / pax : total;
  const isWhole = Math.abs(perPax - Math.round(perPax)) < 0.01;
  return perPax.toLocaleString("en-IN", {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

export function MicroQuotationCard({ booking }: { booking: MicroBookingRecord }) {
  const services = getServicesList(booking);
  const fin = computeMicroFinancials(booking);
  const paxInfo = getMicroPaxBreakdown(booking);
  const paxCount = paxInfo.totalPax;
  const paxLabel = paxInfo.shortLabel;

  // Detect if multiple option groups exist (e.g. Option 1 vs Option 2)
  const optionNames = Array.from(
    new Set(services.map((s) => s.optionGroup || "Primary Itinerary"))
  );
  const hasMultipleOptions = optionNames.length > 1;

  const groupedByOption: { optionName: string; items: MicroServiceItem[]; optionTotal: number }[] =
    optionNames.map((optName) => {
      const items = services.filter((s) => (s.optionGroup || "Primary Itinerary") === optName);
      return {
        optionName: optName,
        items,
        optionTotal: items.reduce((sum, s) => sum + (Number(s.sellingPrice) || 0), 0),
      };
    });

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden text-slate-900">
      {/* Branded Quotation Header */}
      <div className="bg-gradient-to-r from-[#004d5e] via-[#005f73] to-[#007a96] px-6 py-5 text-white flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-white p-1 flex items-center justify-center shrink-0 shadow-sm">
            <img
              src="/logo.png"
              alt="Lets Live Tours"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-200">
              {COMPANY_BILLING_INFO.legalName} · Query Quotation Proposal
            </p>
            <h3 className="text-lg font-extrabold tracking-tight">{booking.title}</h3>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="px-2.5 py-1 rounded-md bg-white/15 border border-white/25 font-mono text-xs font-bold">
            {booking.id}
          </span>
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
            QUOTATION PREVIEW · {paxLabel}
          </span>
        </div>
      </div>

      <div className="p-6 space-y-5">
        {/* Hero Cover & Gallery Strip */}
        {(booking.heroImage || (booking.galleryImages && booking.galleryImages.length > 0)) && (
          <div className="space-y-2.5">
            {booking.heroImage && (
              <div className="relative h-48 sm:h-56 w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  src={booking.heroImage}
                  alt={booking.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            {booking.galleryImages && booking.galleryImages.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {booking.galleryImages.slice(0, 4).map((imgUrl, gi) => (
                  <div key={gi} className="h-24 rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                    <img src={imgUrl} alt={`Gallery ${gi + 1}`} className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Intro Greeting */}
        <p className="text-sm text-slate-700 leading-relaxed">
          Hi <strong>{booking.guestName}</strong>, please find the complete details and fare breakdown for your{" "}
          <span className="font-semibold text-slate-900">{booking.title}</span> ({paxLabel}):
        </p>

        {/* Render each Option Group (or Single Itinerary) */}
        {groupedByOption.map((grp) => (
          <div key={grp.optionName} className="space-y-3">
            {hasMultipleOptions && (
              <div className="flex items-center justify-between px-3.5 py-2 rounded-lg bg-indigo-50 border border-indigo-200">
                <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-800">
                  {grp.optionName} ({grp.items.length} Segment{grp.items.length > 1 ? "s" : ""})
                </span>
                <span className="text-xs font-bold text-indigo-900">
                  Option Total: {formatCurrency(grp.optionTotal)} ({formatCurrency(Math.round(grp.optionTotal / paxCount))} / person)
                </span>
              </div>
            )}

            <div className="space-y-3">
              {grp.items.map((srv, idx) => {
                const d = srv.details || {};
                const isFlight = srv.serviceType === "flight";
                const cabinBag = d.cabinBaggage || (d.baggage?.match(/([^·+]*cabin[^·+]*)/i)?.[0]?.trim() || "");
                const checkinBag = d.checkinBaggage || (d.baggage?.match(/([^·+]*check-?in[^·+]*)/i)?.[0]?.trim() || "");

                return (
                  <div
                    key={srv.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/40 overflow-hidden shadow-2xs"
                  >
                    {/* Card Header Row */}
                    <div className="px-4 py-3 bg-white border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-full bg-[#004d5e] text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div>
                          <h4 className="text-sm font-extrabold text-slate-900">{srv.title}</h4>
                          <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold">
                              {formatDate(srv.serviceDate)}
                            </span>
                            {d.stops && (
                              <span className="font-semibold text-slate-700">{d.stops}</span>
                            )}
                            {d.duration && (
                              <span className="inline-flex items-center gap-1 text-slate-600">
                                <Clock size={11} /> {d.duration}
                              </span>
                            )}
                            {d.fareRule && (
                              <span className="px-1.5 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 text-[10px] font-bold uppercase">
                                {d.fareRule}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        {(() => {
                          const displayItemPrice =
                            Number(srv.sellingPrice) > 0
                              ? Number(srv.sellingPrice)
                              : (grp.items.length === 1 && !hasMultipleOptions ? fin.sellingTotal : 0);
                          return (
                            <>
                              <div className="text-sm font-extrabold text-[#004d5e]">
                                {formatCurrency(displayItemPrice)}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                ₹{fmtPerPax(displayItemPrice, paxCount)} per person
                              </div>
                            </>
                          );
                        })()}
                      </div>
                    </div>

                    {/* Body */}
                    <div className="p-4 space-y-3 text-xs">
                      {isFlight ? (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                              <AirlineLogoBadge
                                airline={d.airline}
                                flightNumber={d.flightNumber}
                                logoUrl={srv.logoUrl}
                                size="sm"
                                showName
                              />
                              {d.aircraft && (
                                <span className="px-2 py-0.5 rounded-full border border-slate-200 bg-white text-[10px] font-semibold text-slate-600">
                                  {d.aircraft}
                                </span>
                              )}
                            </div>
                            {d.cabinClass && (
                              <span className="text-[11px] font-semibold text-cyan-700">
                                {d.cabinClass}
                              </span>
                            )}
                          </div>

                          {/* Route & Timing Details (Single or Multi-Segment Connecting Flights) */}
                          {Array.isArray((d as any).legs) && (d as any).legs.length > 1 ? (
                            <div className="space-y-2">
                              {((d as any).legs as any[]).map((lg, lIdx) => {
                                const layoverTxt = lIdx > 0 ? (lg.layoverNote || lg.notes || "") : "";
                                return (
                                  <div key={lIdx} className="space-y-2">
                                    {lIdx > 0 && (
                                      <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-amber-50 border border-amber-200 text-amber-900 font-semibold text-[11px]">
                                        <RefreshCw size={12} className="shrink-0 text-amber-600" />
                                        <span>{layoverTxt || `Layover at ${lg.from || "Transit"} · Change of planes`}</span>
                                      </div>
                                    )}
                                    <div className="bg-white rounded-lg border border-slate-200/80 p-3 space-y-1.5">
                                      <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-slate-100">
                                        <AirlineLogoBadge
                                          airline={lg.airline || d.airline}
                                          flightNumber={lg.flightNumber}
                                          logoUrl={srv.logoUrl}
                                          size="sm"
                                          showName
                                        />
                                        <span className="text-[10px] font-bold text-slate-400 uppercase">
                                          Segment {lIdx + 1}{lg.duration ? ` · ${lg.duration}` : ""}
                                        </span>
                                      </div>
                                      {(() => {
                                        const orig = parseAirportEndpoint(lg.from);
                                        const dest = parseAirportEndpoint(lg.to);
                                        const depStr = lg.departureTime || lg.departure || "";
                                        const arrStr = lg.arrivalTime || lg.arrival || "";
                                        const segDate = fmtShortDayDate(lg.date || srv.serviceDate);
                                        return (
                                          <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1.2fr)_auto_minmax(0,1.2fr)] gap-3 items-center pt-1">
                                            <div className="min-w-0">
                                              <p className="font-bold text-slate-800 text-xs">{orig.cityCode}</p>
                                              <p className="text-slate-600 text-xs mt-0.5">
                                                {depStr && <strong className="text-sm font-extrabold text-slate-900">{depStr}</strong>}
                                                {segDate ? (depStr ? `, ${segDate}` : segDate) : ""}
                                              </p>
                                              {orig.airportName && (
                                                <p className="text-[11px] text-slate-500 leading-snug mt-0.5">{orig.airportName}</p>
                                              )}
                                            </div>
                                            <div className="flex flex-col items-center justify-center px-2">
                                              <span className="text-[11px] font-semibold text-slate-700 whitespace-nowrap">
                                                {lg.duration || "Connecting"}
                                              </span>
                                              <div className="w-16 h-0.5 bg-slate-300 rounded mt-1" />
                                            </div>
                                            <div className="min-w-0">
                                              <p className="font-bold text-slate-800 text-xs">{dest.cityCode}</p>
                                              <p className="text-slate-600 text-xs mt-0.5">
                                                {arrStr && <strong className="text-sm font-extrabold text-slate-900">{arrStr}</strong>}
                                                {segDate ? (arrStr ? `, ${segDate}` : segDate) : ""}
                                              </p>
                                              {dest.airportName && (
                                                <p className="text-[11px] text-slate-500 leading-snug mt-0.5">{dest.airportName}</p>
                                              )}
                                            </div>
                                          </div>
                                        );
                                      })()}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="bg-white rounded-lg border border-slate-200/80 p-3.5 space-y-2.5">
                              {(() => {
                                const orig = parseAirportEndpoint(d.from);
                                const dest = parseAirportEndpoint(d.to);
                                const parts = String(d.schedule || "").split("→").map((x: string) => x.trim());
                                const depStr = d.departure || parts[0] || "";
                                const arrStr = d.arrival || parts[1] || "";
                                const isDirect = !d.stops || /non[\s-]*stop|direct/i.test(String(d.stops));
                                const durStr = d.duration || (isDirect ? d.layover : "");
                                const srvDate = fmtShortDayDate(srv.serviceDate);
                                return (
                                  <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1.2fr)_auto_minmax(0,1.2fr)] gap-3 items-center">
                                    <div className="min-w-0">
                                      <p className="font-bold text-slate-800 text-xs">{orig.cityCode}</p>
                                      <p className="text-slate-600 text-xs mt-0.5">
                                        {depStr && <strong className="text-base font-extrabold text-slate-900">{depStr}</strong>}
                                        {srvDate ? (depStr ? `, ${srvDate}` : srvDate) : ""}
                                      </p>
                                      {orig.airportName && (
                                        <p className="text-[11px] text-slate-500 leading-snug mt-0.5">{orig.airportName}</p>
                                      )}
                                    </div>
                                    <div className="flex flex-col items-center justify-center px-2">
                                      <span className="text-[11px] font-semibold text-slate-700 whitespace-nowrap">
                                        {durStr || "Direct"}
                                      </span>
                                      <div className="w-16 h-0.5 bg-slate-300 rounded mt-1" />
                                    </div>
                                    <div className="min-w-0">
                                      <p className="font-bold text-slate-800 text-xs">{dest.cityCode}</p>
                                      <p className="text-slate-600 text-xs mt-0.5">
                                        {arrStr && <strong className="text-base font-extrabold text-slate-900">{arrStr}</strong>}
                                        {srvDate ? (arrStr ? `, ${srvDate}` : srvDate) : ""}
                                      </p>
                                      {dest.airportName && (
                                        <p className="text-[11px] text-slate-500 leading-snug mt-0.5">{dest.airportName}</p>
                                      )}
                                    </div>
                                  </div>
                                );
                              })()}
                              {d.layover && d.stops && !/non[\s-]*stop|direct/i.test(String(d.stops)) && (
                                <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-amber-50 border border-amber-200 text-amber-900 font-semibold text-[11px]">
                                  <RefreshCw size={12} className="shrink-0 text-amber-600" />
                                  <span>{d.layover}</span>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Baggage Strip */}
                          {(cabinBag || checkinBag || d.baggage) && (
                            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                              {cabinBag ? (
                                <span className="inline-flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-md border border-slate-200">
                                  <Briefcase size={12} className="text-amber-600" />
                                  <strong>Cabin Baggage:</strong> {cabinBag}
                                </span>
                              ) : null}
                              {checkinBag ? (
                                <span className="inline-flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-md border border-slate-200">
                                  <Luggage size={12} className="text-amber-600" />
                                  <strong>Check-In Baggage:</strong> {checkinBag}
                                </span>
                              ) : null}
                              {!cabinBag && !checkinBag && d.baggage ? (
                                <span className="inline-flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-md border border-slate-200">
                                  <Luggage size={12} className="text-amber-600" />
                                  <strong>Baggage:</strong> {d.baggage}
                                </span>
                              ) : null}
                            </div>
                          )}
                        </>
                      ) : srv.serviceType === "visa" ? (
                        <div className="space-y-2.5">
                          <div className="bg-white rounded-lg border border-purple-200 p-3.5 space-y-2 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-bold text-purple-800">
                                🛂 {d.country || "Visa"} · {d.visaType || "Visa Assistance"}
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {d.entryType && <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 font-semibold text-[11px]">{d.entryType}</span>}
                                {d.processingTime && <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-semibold text-[11px]">{d.processingTime}</span>}
                              </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-slate-700">
                              {d.stayValidity && <div><span className="text-slate-400">Validity &amp; Stay: </span><strong>{d.stayValidity}</strong></div>}
                              {d.biometricsMode && <div><span className="text-slate-400">Filing Mode: </span><strong>{d.biometricsMode}{d.vfsCity ? ` (${d.vfsCity})` : ""}</strong></div>}
                            </div>
                            {Array.isArray((d as any).checklist) && (d as any).checklist.length > 0 && (
                              <div className="pt-2 border-t border-slate-100">
                                <span className="text-[10px] font-bold uppercase text-purple-700 block mb-1">Required Documents</span>
                                <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-600">
                                  {(d as any).checklist.map((docItem: string, ci: number) => <li key={ci}>{docItem}</li>)}
                                </ul>
                              </div>
                            )}
                            {d.disclaimer && <p className="text-[10px] text-amber-700 bg-amber-50/70 rounded px-2 py-1">{d.disclaimer}</p>}
                          </div>
                          {srv.images && srv.images.length > 0 && (
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                              {srv.images.slice(0, 3).map((imgUrl, si) => (
                                <div key={si} className="h-24 rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                                  <img src={imgUrl} alt={srv.title} className="w-full h-full object-cover" />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : srv.serviceType === "insurance" ? (
                        <div className="space-y-2.5">
                          <div className="bg-white rounded-lg border border-teal-200 p-3.5 space-y-2 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-bold text-teal-800">
                                🛡️ {d.insurer || "Travel Insurance"} {d.planName ? `· ${d.planName}` : ""}
                              </span>
                              {d.coverageAmount && (
                                <span className="px-2 py-0.5 rounded bg-teal-50 border border-teal-200 text-teal-800 font-bold text-[11px]">
                                  Cover: {d.coverageAmount}
                                </span>
                              )}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-slate-700">
                              {d.region && <div><span className="text-slate-400">Region: </span><strong>{d.region}</strong></div>}
                              {(d.startDate || d.endDate) && <div><span className="text-slate-400">Policy Dates: </span><strong>{d.startDate || formatDate(srv.serviceDate)} → {d.endDate || "—"}</strong></div>}
                              {d.deductible && <div><span className="text-slate-400">Deductible: </span><strong>{d.deductible}</strong></div>}
                            </div>
                            {Array.isArray((d as any).benefits) && (d as any).benefits.length > 0 && (
                              <div className="pt-2 border-t border-slate-100">
                                <span className="text-[10px] font-bold uppercase text-teal-700 block mb-1">Key Policy Benefits</span>
                                <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-600">
                                  {(d as any).benefits.map((bItem: string, bi: number) => <li key={bi}>{bItem}</li>)}
                                </ul>
                              </div>
                            )}
                            {d.disclaimer && <p className="text-[10px] text-slate-500">{d.disclaimer}</p>}
                          </div>
                          {srv.images && srv.images.length > 0 && (
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                              {srv.images.slice(0, 3).map((imgUrl, si) => (
                                <div key={si} className="h-24 rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                                  <img src={imgUrl} alt={srv.title} className="w-full h-full object-cover" />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : srv.serviceType === "other" ? (
                        <div className="space-y-2.5">
                          <div className="bg-white rounded-lg border border-rose-200 p-3.5 space-y-2 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-bold text-rose-800">
                                ✨ {d.serviceName || d.serviceCategoryLabel || srv.title}
                              </span>
                              {d.serviceCategoryLabel && (
                                <span className="px-2 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700 font-semibold text-[11px]">
                                  {d.serviceCategoryLabel}
                                </span>
                              )}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-slate-700">
                              {d.provider && <div><span className="text-slate-400">Partner: </span><strong>{d.provider}</strong></div>}
                              {d.validity && <div><span className="text-slate-400">Validity / Spec: </span><strong>{d.validity}</strong></div>}
                              {d.fulfilmentMode && <div><span className="text-slate-400">Delivery: </span><strong>{d.fulfilmentMode}</strong></div>}
                            </div>
                            {Array.isArray((d as any).deliverables) && (d as any).deliverables.length > 0 && (
                              <div className="pt-2 border-t border-slate-100">
                                <span className="text-[10px] font-bold uppercase text-rose-700 block mb-1">Deliverables</span>
                                <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-600">
                                  {(d as any).deliverables.map((delItem: string, di: number) => <li key={di}>{delItem}</li>)}
                                </ul>
                              </div>
                            )}
                            {d.notes && <p className="text-[11px] text-slate-500">{d.notes}</p>}
                          </div>
                          {srv.images && srv.images.length > 0 && (
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                              {srv.images.slice(0, 3).map((imgUrl, si) => (
                                <div key={si} className="h-24 rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                                  <img src={imgUrl} alt={srv.title} className="w-full h-full object-cover" />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          <div className="bg-white rounded-lg border border-slate-200/80 p-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                            <span className="col-span-full font-bold text-[#004d5e]">
                              {SERVICE_CONFIG[srv.serviceType].label}
                            </span>
                            {Object.entries(d)
                              .filter(([k, v]) => {
                                if (typeof v !== "string" && typeof v !== "number") return false;
                                const str = String(v).trim();
                                if (!str || /^https?:\/\//i.test(str)) return false;
                                return !["showRemarkToCustomer", "hasOptions", "microServiceType"].includes(k);
                              })
                              .map(([k, v]) => (
                                <div key={k}>
                                  <span className="text-slate-400 capitalize">{k.replace(/([A-Z])/g, " $1")}: </span>
                                  <span className="font-medium text-slate-800">{String(v)}</span>
                                </div>
                              ))}
                          </div>
                          {srv.images && srv.images.length > 0 && (
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                              {srv.images.slice(0, 3).map((imgUrl, si) => (
                                <div key={si} className="h-24 rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                                  <img src={imgUrl} alt={srv.title} className="w-full h-full object-cover" />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        {/* Total Cost Summary */}
        <div className="rounded-xl border border-[#004d5e]/20 bg-gradient-to-br from-[#f0fafa] to-white p-5 space-y-2">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#004d5e] flex items-center gap-1.5">
            <Plane size={14} /> Total Cost Summary
          </p>
          {hasMultipleOptions ? (
            <div className="space-y-1 text-sm">
              {groupedByOption.map((g) => (
                <div key={g.optionName} className="flex justify-between text-slate-800">
                  <span>{g.optionName} ({paxLabel}):</span>
                  <span className="font-extrabold">
                    {formatCurrency(g.optionTotal)}{" "}
                    <span className="text-xs font-normal text-slate-500">
                      (₹{fmtPerPax(g.optionTotal, paxCount)} / person)
                    </span>
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <ul className="space-y-1 text-sm text-slate-800">
              <li>
                • <strong>Total for {paxLabel}:</strong>{" "}
                <span className="text-base font-extrabold text-[#004d5e]">
                  {formatCurrency(fin.sellingTotal)}
                </span>
              </li>
              <li>
                • <strong>Per Person Cost:</strong>{" "}
                <span className="font-bold">₹{fmtPerPax(fin.sellingTotal, paxCount)}</span>
              </li>
            </ul>
          )}

          <div className="pt-2 border-t border-slate-200/80 flex items-start gap-2 text-xs text-slate-600">
            <Info size={14} className="text-amber-600 shrink-0 mt-0.5" />
            <span>
              {booking.notes ||
                "Please note that fares are dynamic and subject to availability at the time of booking. Let us know once you review this so we can proceed further."}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
