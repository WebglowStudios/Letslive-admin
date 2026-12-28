import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  Image,
  StyleSheet,
  pdf,
} from "@react-pdf/renderer";
import {
  COMPANY_BILLING_INFO,
  MicroBookingRecord,
  MicroServiceItem,
  SERVICE_CONFIG,
  computeMicroFinancials,
  getMicroPaxBreakdown,
  getServicesList,
} from "@/components/micro-bookings/mockData";

const C = {
  gn: "#004d5e",
  gn2: "#007a96",
  cu: "#F5A623",
  ink: "#0a1a1f",
  ink2: "#334155",
  ink3: "#64748b",
  bg: "#f8fafc",
  line: "#cbd5e1",
  white: "#ffffff",
};

function getLogoImg(file = "logo.png"): string {
  if (typeof window !== "undefined" && window.location?.origin) {
    return `${window.location.origin}/${file}`;
  }
  return `/${file}`;
}

function toPdfImageUrl(url?: string): string | undefined {
  if (!url || typeof url !== "string") return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  if (trimmed.includes("images.unsplash.com") && !/[?&]fm=/.test(trimmed)) {
    return `${trimmed}${trimmed.includes("?") ? "&" : "?"}fm=jpg`;
  }
  if (/^(https?:|data:|blob:)/i.test(trimmed)) return trimmed;
  return getLogoImg(trimmed.replace(/^\//, ""));
}

function fmtRs(val: number, decimals = false): string {
  return (Number(val) || 0).toLocaleString("en-IN", {
    minimumFractionDigits: decimals ? 2 : 0,
    maximumFractionDigits: decimals ? 2 : 0,
  });
}

function fmtPerPaxRs(total: number, pax: number): string {
  const perPax = pax > 0 ? total / pax : total;
  const hasDec = Math.abs(perPax - Math.round(perPax)) >= 0.01;
  return fmtRs(perPax, hasDec);
}

function fmtDateNice(d?: string): string {
  if (!d) return "";
  try {
    const dt = new Date(d);
    if (isNaN(dt.getTime())) return d;
    return new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
    }).format(dt);
  } catch {
    return d;
  }
}

const s = StyleSheet.create({
  page: {
    backgroundColor: C.white,
    fontFamily: "Helvetica",
    fontSize: 9.5,
    color: C.ink,
    padding: 34,
    lineHeight: 1.4,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 10,
    marginBottom: 14,
    borderBottomWidth: 1.5,
    borderBottomColor: C.gn,
  },
  brandTitle: {
    fontSize: 15,
    fontFamily: "Helvetica-Bold",
    color: C.gn,
  },
  brandSub: {
    fontSize: 8,
    color: C.ink3,
  },
  quoteBadge: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: C.gn,
    backgroundColor: "#e0f5f7",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  intro: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    marginBottom: 12,
    color: C.ink,
  },
  optionHeader: {
    backgroundColor: "#eef2ff",
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 4,
    marginBottom: 8,
    marginTop: 4,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  legBlock: {
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: "#e2e8f0",
  },
  legTitle: {
    fontSize: 10.5,
    fontFamily: "Helvetica-Bold",
    color: C.gn,
    marginBottom: 4,
  },
  bulletRow: {
    flexDirection: "row",
    paddingLeft: 12,
    marginBottom: 2,
  },
  bulletDot: {
    width: 10,
    fontFamily: "Helvetica-Bold",
    color: C.ink2,
  },
  bulletText: {
    flex: 1,
    fontSize: 9.2,
    color: C.ink2,
  },
  bold: {
    fontFamily: "Helvetica-Bold",
    color: C.ink,
  },
  summaryBox: {
    marginTop: 8,
    padding: 12,
    backgroundColor: "#f0fafa",
    borderRadius: 5,
    borderWidth: 1,
    borderColor: "#bae6fd",
  },
  summaryTitle: {
    fontSize: 10.5,
    fontFamily: "Helvetica-Bold",
    color: C.gn,
    marginBottom: 5,
  },
  disclaimer: {
    marginTop: 10,
    fontSize: 8.8,
    color: C.ink3,
    fontStyle: "italic",
  },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 34,
    right: 34,
    textAlign: "center",
    fontSize: 7.5,
    color: C.ink3,
  },
});

const MicroQuotationDocument = ({ booking }: { booking: MicroBookingRecord }) => {
  const services = getServicesList(booking);
  const fin = computeMicroFinancials(booking);
  const paxInfo = getMicroPaxBreakdown(booking);
  const paxCount = paxInfo.totalPax;
  const paxLabel = paxInfo.shortLabel;

  const optionNames = Array.from(
    new Set(services.map((srv) => srv.optionGroup || "Primary Itinerary"))
  );
  const hasMultipleOptions = optionNames.length > 1;
  const grouped: { optionName: string; items: MicroServiceItem[]; total: number }[] = optionNames.map((name) => {
    const items = services.filter((srv) => (srv.optionGroup || "Primary Itinerary") === name);
    return {
      optionName: name,
      items,
      total: items.reduce((sum, srv) => sum + (Number(srv.sellingPrice) || 0), 0),
    };
  });

  return (
    <Document>
      <Page size="A4" style={s.page}>
        {/* Header with LetsLive Branding */}
        <View style={s.header}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Image
              src={getLogoImg("logo.png")}
              style={{ width: 48, height: 42, objectFit: "contain" }}
            />
            <View>
              <Text style={s.brandTitle}>LETS LIVE TOURS</Text>
              <Text style={s.brandSub}>
                {COMPANY_BILLING_INFO.phone} | {COMPANY_BILLING_INFO.email} | {COMPANY_BILLING_INFO.website}
              </Text>
            </View>
          </View>
          <Text style={s.quoteBadge}>QUOTATION · {booking.id}</Text>
        </View>

        <Text style={s.intro}>
          Hi {booking.guestName}, please find the complete details and fare breakdown for your {booking.title} ({paxLabel}):
        </Text>

        {/* Trip Cover & Gallery Images */}
        {(toPdfImageUrl(booking.heroImage) || (booking.galleryImages && booking.galleryImages.length > 0)) && (
          <View style={{ marginBottom: 14, gap: 6 }} wrap={false}>
            {toPdfImageUrl(booking.heroImage) && (
              <Image
                src={toPdfImageUrl(booking.heroImage)!}
                style={{ width: "100%", height: 125, borderRadius: 6, objectFit: "cover" }}
              />
            )}
            {booking.galleryImages && booking.galleryImages.length > 0 && (
              <View style={{ flexDirection: "row", gap: 6 }}>
                {booking.galleryImages
                  .map((u) => toPdfImageUrl(u))
                  .filter(Boolean)
                  .slice(0, 3)
                  .map((u, gi) => (
                    <Image
                      key={gi}
                      src={u!}
                      style={{ flex: 1, height: 64, borderRadius: 5, objectFit: "cover" }}
                    />
                  ))}
              </View>
            )}
          </View>
        )}

        {grouped.map((grp) => (
          <View key={grp.optionName}>
            {hasMultipleOptions && (
              <View style={s.optionHeader}>
                <Text style={[s.bold, { color: "#3730a3", fontSize: 9.5 }]}>{grp.optionName}</Text>
                <Text style={[s.bold, { color: "#3730a3", fontSize: 9.5 }]}>
                  Option Total: Rs. {fmtRs(grp.total)} (Rs. {fmtPerPaxRs(grp.total, paxCount)} / person)
                </Text>
              </View>
            )}

            {grp.items.map((srv, i) => {
              const d = srv.details || {};
              const baggageText =
                [d.cabinBaggage ? `${d.cabinBaggage} Cabin` : "", d.checkinBaggage ? `${d.checkinBaggage} Check-in` : ""]
                  .filter(Boolean)
                  .join(" + ") || d.baggage || "";

              return (
                <View style={s.legBlock} key={srv.id} wrap={false}>
                  <Text style={s.legTitle}>
                    {i + 1}. {srv.title}
                  </Text>

                  <View style={s.bulletRow}>
                    <Text style={s.bulletDot}>•</Text>
                    <Text style={s.bulletText}>
                      <Text style={s.bold}>Date: </Text>
                      {fmtDateNice(srv.serviceDate)}
                    </Text>
                  </View>

                  {srv.serviceType === "flight" ? (
                    Array.isArray((d as any).legs) && (d as any).legs.length > 1 ? (
                      <>
                        {((d as any).legs as any[]).map((lg, li) => {
                          const segTime = [lg.departureTime || lg.departure, lg.arrivalTime || lg.arrival].filter(Boolean).join(" → ");
                          const layTxt = li > 0 ? (lg.layoverNote || lg.notes || `Layover at ${lg.from || "Transit"}`) : "";
                          return (
                            <React.Fragment key={li}>
                              {li > 0 && (
                                <View style={s.bulletRow}>
                                  <Text style={s.bulletDot}>•</Text>
                                  <Text style={[s.bulletText, { color: C.cu }]}>
                                    <Text style={s.bold}>Layover: </Text>
                                    {layTxt}
                                  </Text>
                                </View>
                              )}
                              <View style={s.bulletRow}>
                                <Text style={s.bulletDot}>•</Text>
                                <Text style={s.bulletText}>
                                  <Text style={s.bold}>Leg {li + 1} ({lg.airline || d.airline || "Flight"} {lg.flightNumber || ""}): </Text>
                                  {lg.from || "—"} to {lg.to || "—"}
                                  {segTime ? ` | ${segTime}` : ""}
                                  {lg.duration ? ` (${lg.duration})` : ""}
                                </Text>
                              </View>
                            </React.Fragment>
                          );
                        })}
                        {baggageText && (
                          <View style={s.bulletRow}>
                            <Text style={s.bulletDot}>•</Text>
                            <Text style={s.bulletText}>
                              <Text style={s.bold}>Baggage: </Text>
                              {baggageText}
                            </Text>
                          </View>
                        )}
                      </>
                    ) : (
                    <>
                      <View style={s.bulletRow}>
                        <Text style={s.bulletDot}>•</Text>
                        <Text style={s.bulletText}>
                          <Text style={s.bold}>Airline: </Text>
                          {d.airline || "Airline"}
                          {d.flightNumber ? ` (${d.flightNumber})` : ""}
                          {d.aircraft ? ` · ${d.aircraft}` : ""}
                        </Text>
                      </View>
                      {(d.from || d.to) && (
                        <View style={s.bulletRow}>
                          <Text style={s.bulletDot}>•</Text>
                          <Text style={s.bulletText}>
                            <Text style={s.bold}>Route: </Text>
                            {d.from || "—"} to {d.to || "—"}
                          </Text>
                        </View>
                      )}
                      {(d.schedule || d.duration || (d.layover && (!d.stops || /non[\s-]*stop|direct/i.test(String(d.stops))))) && (
                        <View style={s.bulletRow}>
                          <Text style={s.bulletDot}>•</Text>
                          <Text style={s.bulletText}>
                            <Text style={s.bold}>Timing: </Text>
                            {d.schedule || "As per schedule"}
                            {(d.duration || ((!d.stops || /non[\s-]*stop|direct/i.test(String(d.stops))) ? d.layover : ""))
                              ? ` | Duration: ${d.duration || d.layover}`
                              : ""}
                          </Text>
                        </View>
                      )}
                      {d.layover && d.stops && !/non[\s-]*stop|direct/i.test(String(d.stops)) && (
                        <View style={s.bulletRow}>
                          <Text style={s.bulletDot}>•</Text>
                          <Text style={s.bulletText}>
                            <Text style={s.bold}>Layover: </Text>
                            {d.layover}
                          </Text>
                        </View>
                      )}
                      {baggageText && (
                        <View style={s.bulletRow}>
                          <Text style={s.bulletDot}>•</Text>
                          <Text style={s.bulletText}>
                            <Text style={s.bold}>Baggage: </Text>
                            {baggageText}
                          </Text>
                        </View>
                      )}
                    </>
                    )
                  ) : srv.serviceType === "visa" ? (
                    <>
                      <View style={s.bulletRow}>
                        <Text style={s.bulletDot}>•</Text>
                        <Text style={s.bulletText}>
                          <Text style={s.bold}>Visa: </Text>
                          {d.country || "International"} · {d.visaType || "Visa Assistance"}
                          {d.entryType ? ` (${d.entryType})` : ""}
                        </Text>
                      </View>
                      {d.stayValidity && (
                        <View style={s.bulletRow}>
                          <Text style={s.bulletDot}>•</Text>
                          <Text style={s.bulletText}>
                            <Text style={s.bold}>Validity &amp; Stay: </Text>
                            {d.stayValidity}
                          </Text>
                        </View>
                      )}
                      {d.processingTime && (
                        <View style={s.bulletRow}>
                          <Text style={s.bulletDot}>•</Text>
                          <Text style={s.bulletText}>
                            <Text style={s.bold}>Processing: </Text>
                            {d.processingTime}
                            {d.biometricsMode ? ` · ${d.biometricsMode}` : ""}
                          </Text>
                        </View>
                      )}
                      {(d.checklistSummary || d.inclusions) && (
                        <View style={s.bulletRow}>
                          <Text style={s.bulletDot}>•</Text>
                          <Text style={s.bulletText}>
                            <Text style={s.bold}>Checklist: </Text>
                            {d.checklistSummary || d.inclusions}
                          </Text>
                        </View>
                      )}
                    </>
                  ) : srv.serviceType === "insurance" ? (
                    <>
                      <View style={s.bulletRow}>
                        <Text style={s.bulletDot}>•</Text>
                        <Text style={s.bulletText}>
                          <Text style={s.bold}>Insurer &amp; Plan: </Text>
                          {d.insurer || "Travel Insurance"}
                          {d.planName ? ` · ${d.planName}` : ""}
                        </Text>
                      </View>
                      {d.coverageAmount && (
                        <View style={s.bulletRow}>
                          <Text style={s.bulletDot}>•</Text>
                          <Text style={s.bulletText}>
                            <Text style={s.bold}>Coverage: </Text>
                            {d.coverageAmount}
                            {d.region ? ` (${d.region})` : ""}
                          </Text>
                        </View>
                      )}
                      {(d.startDate || d.endDate) && (
                        <View style={s.bulletRow}>
                          <Text style={s.bulletDot}>•</Text>
                          <Text style={s.bulletText}>
                            <Text style={s.bold}>Policy Period: </Text>
                            {d.startDate || fmtDateNice(srv.serviceDate)} to {d.endDate || "—"}
                          </Text>
                        </View>
                      )}
                      {(d.benefitsSummary || d.inclusions) && (
                        <View style={s.bulletRow}>
                          <Text style={s.bulletDot}>•</Text>
                          <Text style={s.bulletText}>
                            <Text style={s.bold}>Benefits: </Text>
                            {d.benefitsSummary || d.inclusions}
                          </Text>
                        </View>
                      )}
                    </>
                  ) : srv.serviceType === "other" ? (
                    <>
                      <View style={s.bulletRow}>
                        <Text style={s.bulletDot}>•</Text>
                        <Text style={s.bulletText}>
                          <Text style={s.bold}>Service: </Text>
                          {d.serviceCategoryLabel || "Agency Concierge"}
                          {d.serviceName ? ` · ${d.serviceName}` : ""}
                        </Text>
                      </View>
                      {(d.provider || d.validity) && (
                        <View style={s.bulletRow}>
                          <Text style={s.bulletDot}>•</Text>
                          <Text style={s.bulletText}>
                            <Text style={s.bold}>Specs: </Text>
                            {[d.provider, d.validity, d.fulfilmentMode].filter(Boolean).join(" · ")}
                          </Text>
                        </View>
                      )}
                      {(d.deliverablesSummary || d.inclusions) && (
                        <View style={s.bulletRow}>
                          <Text style={s.bulletDot}>•</Text>
                          <Text style={s.bulletText}>
                            <Text style={s.bold}>Deliverables: </Text>
                            {d.deliverablesSummary || d.inclusions}
                          </Text>
                        </View>
                      )}
                    </>
                  ) : (
                    <>
                      <View style={s.bulletRow}>
                        <Text style={s.bulletDot}>•</Text>
                        <Text style={s.bulletText}>
                          <Text style={s.bold}>Service: </Text>
                          {SERVICE_CONFIG[srv.serviceType].label}
                        </Text>
                      </View>
                      {Object.entries(d)
                        .filter(([k, v]) => {
                          if (typeof v !== "string" && typeof v !== "number") return false;
                          const str = String(v).trim();
                          if (!str || /^https?:\/\//i.test(str)) return false;
                          return !["showRemarkToCustomer", "hasOptions", "microServiceType"].includes(k);
                        })
                        .slice(0, 4)
                        .map(([k, v]) => (
                          <View style={s.bulletRow} key={k}>
                            <Text style={s.bulletDot}>•</Text>
                            <Text style={s.bulletText}>
                              <Text style={s.bold}>{k.replace(/([A-Z])/g, " $1")}: </Text>
                              {String(v)}
                            </Text>
                          </View>
                        ))}
                    </>
                  )}

                  {srv.images && srv.images.length > 0 && (
                    <View style={{ flexDirection: "row", gap: 6, marginTop: 6, marginLeft: 8 }}>
                      {srv.images
                        .map((u) => toPdfImageUrl(u))
                        .filter(Boolean)
                        .slice(0, 3)
                        .map((u, si) => (
                          <Image
                            key={si}
                            src={u!}
                            style={{ width: 95, height: 56, borderRadius: 4, objectFit: "cover" }}
                          />
                        ))}
                    </View>
                  )}

                  {(() => {
                    const displayItemPrice =
                      Number(srv.sellingPrice) > 0
                        ? Number(srv.sellingPrice)
                        : (grp.items.length === 1 && !hasMultipleOptions ? fin.sellingTotal : 0);
                    return (
                      <View style={s.bulletRow}>
                        <Text style={s.bulletDot}>•</Text>
                        <Text style={s.bulletText}>
                          <Text style={s.bold}>Fare ({paxLabel}): </Text>
                          Rs. {fmtRs(displayItemPrice)} (Rs. {fmtPerPaxRs(displayItemPrice, paxCount)} per person)
                        </Text>
                      </View>
                    );
                  })()}
                </View>
              );
            })}
          </View>
        ))}

        {/* Total Cost Summary */}
        <View style={s.summaryBox} wrap={false}>
          <Text style={s.summaryTitle}>Total Cost Summary</Text>
          {hasMultipleOptions ? (
            grouped.map((g) => (
              <View style={s.bulletRow} key={g.optionName}>
                <Text style={s.bulletDot}>•</Text>
                <Text style={s.bulletText}>
                  <Text style={s.bold}>{g.optionName}: </Text>
                  Rs. {fmtRs(g.total)} (Rs. {fmtPerPaxRs(g.total, paxCount)} per person)
                </Text>
              </View>
            ))
          ) : (
            <>
              <View style={s.bulletRow}>
                <Text style={s.bulletDot}>•</Text>
                <Text style={s.bulletText}>
                  <Text style={s.bold}>Total for {paxLabel}: </Text>
                  Rs. {fmtRs(fin.sellingTotal)}
                </Text>
              </View>
              <View style={s.bulletRow}>
                <Text style={s.bulletDot}>•</Text>
                <Text style={s.bulletText}>
                  <Text style={s.bold}>Per Person Cost: </Text>
                  Rs. {fmtPerPaxRs(fin.sellingTotal, paxCount)}
                </Text>
              </View>
            </>
          )}
        </View>

        <Text style={s.disclaimer}>
          {booking.notes ||
            "Please note that fares are dynamic and subject to availability at the time of booking. Let us know once you review this so we can proceed further."}
        </Text>

        <Text style={s.footer}>
          {COMPANY_BILLING_INFO.legalName} · {COMPANY_BILLING_INFO.website} · Quotation Proposal ({booking.id})
        </Text>
      </Page>
    </Document>
  );
};

export async function generateMicroQuotationPdf(booking: MicroBookingRecord): Promise<void> {
  const blob = await pdf(<MicroQuotationDocument booking={booking} />).toBlob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Quote_${booking.id}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
