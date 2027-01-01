import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  Image,
  StyleSheet,
  pdf,
  Svg,
  Path,
  Polygon,
  Link,
} from "@react-pdf/renderer";
import {
  MicroBookingRecord,
  MicroServiceItem,
  SERVICE_CONFIG,
  computeMicroFinancials,
  formatTravellerAgeGender,
  formatTravellerIdLabel,
  getMicroPaxBreakdown,
  getServicesList,
  getTravellersList,
} from "@/components/micro-bookings/mockData";
import { resolveAirlineBrand } from "@/components/micro-bookings/airlineLogos";

const C = {
  gn: "#004d5e",
  gn2: "#007a96",
  gn3: "#00AECC",
  cu: "#F5A623",
  cuLight: "#FEF3DC",
  ink: "#0a1a1f",
  ink2: "#1a3a42",
  ink3: "#4a7a85",
  ink4: "#8ab5be",
  iv: "#f0fafa",
  iv2: "#e0f5f7",
  line: "#d4ecf0",
  white: "#ffffff",
};

const ICONS = {
  flight: "M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z",
  hotel: "M7 13c1.66 0 3-1.34 3-3S8.66 7 7 7s-3 1.34-3 3 1.34 3 3 3zm12-6h-8v7H3V5H1v15h2v-3h18v3h2v-9c0-2.21-1.79-4-4-4z",
  car: "M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z",
  bus: "M4 16c0 .88.39 1.67 1 2.22V20c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h8v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1.78c.61-.55 1-1.34 1-2.22V6c0-3.5-3.58-4-8-4s-8 .5-8 4v10zm3.5 1c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm9 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm1.5-6H6V6h12v5z",
  train: "M12 2c-4 0-8 .5-8 4v9.5C4 17.43 5.57 19 7.5 19L6 20.5v.5h12v-.5L16.5 19c1.93 0 3.5-1.57 3.5-3.5V6c0-3.5-4-4-8-4zM7.5 17c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm3.5-7H6V6h5v4zm4 0h-5V6h5v4zm1.5 7c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z",
  boat: "M20 21c-1.39 0-2.78-.47-4-1.32-2.44 1.71-5.56 1.71-8 0C6.78 20.53 5.39 21 4 21H2v2h2c1.38 0 2.74-.35 4-.99 2.52 1.29 5.48 1.29 8 0 1.26.65 2.62.99 4 .99h2v-2h-2zM3.95 19H4c1.6 0 3.02-.88 4-2 .98 1.12 2.4 2 4 2s3.02-.88 4-2c.98 1.12 2.4 2 4 2h.05l1.89-6.68c.08-.26.06-.54-.06-.78s-.34-.42-.6-.5L20 10.93V7c0-1.1-.9-2-2-2h-3V3h-2v2h-2V3H9v2H6c-1.1 0-2 .9-2 2v3.93l-1.28.11c-.26.08-.48.26-.6.5s-.14.52-.06.78L3.95 19zM6 7h12v4.22l-6-1.5-6 1.5V7z",
  activity: "M13.49 5.48c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm-3.6 13.9l1-4.4 2.1 2v6h2v-7.5l-2.1-2 .6-3c1.3 1.5 3.3 2.5 5.5 2.5v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1l-5.2 2.2v4.7h2v-3.4l1.8-.7-1.6 8.1-4.9-1-.4 2 7 1.4z",
  people: "M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z",
  check: "M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z",
  arrowForward: "M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z",
  location: "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5S10.62 6.5 12 6.5s2.5 1.12 2.5 2.5S13.38 11.5 12 11.5z",
};

const Icon = ({ d, color = C.gn3, size = 12 }: { d: string; color?: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d={d} fill={color} />
  </Svg>
);

export function getTransportIconPath(mode?: string, vehicle?: string): string {
  const txt = `${mode || ""} ${vehicle || ""}`.toLowerCase();
  if (txt.includes("ferry") || txt.includes("boat") || txt.includes("cruise") || txt.includes("catamaran")) {
    return ICONS.boat;
  }
  if (txt.includes("bus") || txt.includes("volvo") || txt.includes("coach") || txt.includes("shuttle") || txt.includes("traveller") || txt.includes("shared")) {
    return ICONS.bus;
  }
  if (txt.includes("train") || txt.includes("rail")) return ICONS.train;
  if (txt.includes("flight") || txt.includes("air")) return ICONS.flight;
  return ICONS.car;
}

const formatDateSafe = (d?: string) => {
  if (!d) return "—";
  try {
    const dt = new Date(d);
    if (isNaN(dt.getTime())) return d;
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(dt);
  } catch {
    return d;
  }
};

function parsePdfAirportEndpoint(rawVal?: string): { cityOnly: string; cityCode: string; airportName: string } {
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

function fmtPdfShortDayDate(rawDate?: string): string {
  if (!rawDate) return "";
  try {
    const dt = new Date(rawDate);
    if (isNaN(dt.getTime())) return "";
    return dt.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
  } catch {
    return "";
  }
}

function fmtPdfMmtDuration(raw?: string): string {
  const s = String(raw || "").trim();
  if (!s) return "Direct";
  const m = s.match(/^(\d{1,2})\s*h(?:\s*(\d{1,2})\s*m)?$/i);
  if (!m) return s;
  const hh = String(Number(m[1])).padStart(2, "0");
  const mm = m[2] !== undefined ? ` ${String(Number(m[2])).padStart(2, "0")} m` : "";
  return `${hh} h${mm}`;
}

const getLogoImg = (file = "logo.png") => {
  if (typeof window !== "undefined" && window.location?.origin) {
    return `${window.location.origin}/${file}`;
  }
  return `/${file}`;
};

const toPdfImageUrl = (url?: string): string | undefined => {
  if (!url || typeof url !== "string") return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  if (trimmed.includes("images.unsplash.com") && !/[?&]fm=/.test(trimmed)) {
    return `${trimmed}${trimmed.includes("?") ? "&" : "?"}fm=jpg`;
  }
  if (/^(https?:|data:|blob:)/i.test(trimmed)) return trimmed;
  return getLogoImg(trimmed.replace(/^\//, ""));
};

const s = StyleSheet.create({
  page: {
    backgroundColor: C.white,
    fontFamily: "Helvetica",
    paddingTop: 50,
    paddingBottom: 56,
    paddingHorizontal: 0,
  },
  pageHeader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 30,
    paddingTop: 14,
  },
  headerLine: {
    height: 2.5,
    backgroundColor: C.gn,
    marginBottom: 6,
    borderRadius: 2,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 14,
  },
  headerBrand: { fontSize: 7.5, fontFamily: "Helvetica-Bold", color: C.gn2, letterSpacing: 2.5, flexShrink: 0 },
  headerSection: { fontSize: 7, fontFamily: "Helvetica-Bold", color: C.ink3, letterSpacing: 0.6, flex: 1, textAlign: "right" },

  headerBlock: {
    backgroundColor: C.gn,
    paddingTop: 28,
    paddingBottom: 58,
    paddingHorizontal: 30,
    marginTop: -50,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  brandTitle: { fontSize: 20, fontFamily: "Helvetica-Bold", color: C.white, letterSpacing: 3.5 },
  tagline: { fontSize: 7.5, color: C.iv2, letterSpacing: 2.5, marginTop: 3 },
  voucherSubtitle: { fontSize: 8.5, fontFamily: "Helvetica-Bold", color: C.cu, letterSpacing: 1.8, marginTop: 10 },

  cardWrapper: { paddingHorizontal: 30, marginTop: -36, marginBottom: 14 },
  mainCard: {
    backgroundColor: C.white,
    borderRadius: 8,
    padding: 18,
    borderWidth: 1,
    borderColor: C.line,
  },
  bookingTitle: { fontSize: 15, fontFamily: "Helvetica-Bold", color: C.gn, lineHeight: 1.25, marginBottom: 8 },
  cardDivider: { height: 1, backgroundColor: C.line, marginVertical: 11 },
  cardRow: { flexDirection: "row", justifyContent: "space-between", gap: 10 },
  cardCol: { flex: 1 },
  cardLabel: { fontSize: 7, fontFamily: "Helvetica-Bold", color: C.ink3, letterSpacing: 0.9, marginBottom: 3, textTransform: "uppercase" },
  cardValue: { fontSize: 9.5, fontFamily: "Helvetica-Bold", color: C.ink2 },

  sectionWrapper: { paddingHorizontal: 30, marginTop: 16 },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 9 },
  sectionTitle: { fontSize: 10.5, fontFamily: "Helvetica-Bold", color: C.gn, textTransform: "uppercase", letterSpacing: 0.9 },

  table: { width: "100%", borderTopWidth: 1, borderTopColor: C.line },
  tableHeaderRow: { flexDirection: "row", backgroundColor: C.iv, borderBottomWidth: 1, borderBottomColor: C.line, paddingVertical: 6.5, paddingHorizontal: 4, alignItems: "center" },
  tableRow: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: C.line, paddingVertical: 7.5, paddingHorizontal: 4, alignItems: "center" },
  th: { fontSize: 6.8, fontFamily: "Helvetica-Bold", color: C.ink, textTransform: "uppercase", letterSpacing: 0.6, paddingRight: 5 },
  td: { fontSize: 7.8, color: C.ink2, paddingRight: 5, lineHeight: 1.3 },

  serviceCard: {
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.line,
    borderLeftWidth: 3,
    borderLeftColor: C.cu,
    borderRadius: 6,
    padding: 11,
    marginBottom: 8,
  },
  badgeChip: {
    backgroundColor: C.iv2,
    borderRadius: 4,
    paddingVertical: 2.5,
    paddingHorizontal: 7,
    borderWidth: 1,
    borderColor: C.line,
  },
  badgeChipText: { fontSize: 7, fontFamily: "Helvetica-Bold", color: C.gn, textTransform: "uppercase", letterSpacing: 0.5 },

  routeRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6, marginBottom: 5 },
  fromBox: { flex: 1, backgroundColor: C.iv, borderRadius: 4, padding: 6, borderWidth: 1, borderColor: C.line },
  toBox: { flex: 1, backgroundColor: C.cuLight, borderRadius: 4, padding: 6, borderWidth: 1, borderColor: "#f5e3c8" },
  routeLbl: { fontSize: 5.5, fontFamily: "Helvetica-Bold", color: C.ink3, letterSpacing: 0.9, marginBottom: 1.5, textTransform: "uppercase" },
  routeVal: { fontSize: 8, fontFamily: "Helvetica-Bold", color: C.gn },

  footer: {
    position: "absolute",
    bottom: 16,
    left: 30,
    right: 30,
    borderTopWidth: 1,
    borderTopColor: C.line,
    paddingTop: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
});

const MicroServiceVoucherDocument = ({
  booking,
  scopedServices,
}: {
  booking: MicroBookingRecord;
  scopedServices: MicroServiceItem[];
}) => {
  const travellers = getTravellersList(booking);
  const fin = computeMicroFinancials(booking);
  const isSingleSubVoucher = scopedServices.length === 1 && fin.isCombo;

  const flights = scopedServices.filter((x) => x.serviceType === "flight");
  const trains = scopedServices.filter((x) => x.serviceType === "train");
  const hotels = scopedServices.filter((x) => x.serviceType === "hotel");
  const transports = scopedServices.filter((x) => x.serviceType === "cab");
  const activities = scopedServices.filter((x) => x.serviceType === "activity");
  const visas = scopedServices.filter((x) => x.serviceType === "visa");
  const insurances = scopedServices.filter((x) => x.serviceType === "insurance");
  const otherServices = scopedServices.filter((x) => x.serviceType === "other");

  const pdfSafe = (text?: string) => String(text || "").replace(/\s*→\s*/g, " - ");
  const docTitle = pdfSafe(isSingleSubVoucher ? scopedServices[0].title : booking.title);
  const hasScopedAmount = isSingleSubVoucher && (Number(scopedServices[0].sellingPrice) || 0) > 0;
  const showBookingTotalsBreakdown = !isSingleSubVoucher || !hasScopedAmount;
  const displayAmount = hasScopedAmount ? Number(scopedServices[0].sellingPrice) : fin.sellingTotal;

  const paxInfo = getMicroPaxBreakdown(booking);
  const paxSummary = paxInfo.summary;

  return (
    <Document>
      <Page size="A4" style={s.page}>
        {/* Page 2+ Running Header */}
        <View
          fixed
          style={s.pageHeader}
          render={({ pageNumber }) => {
            if (pageNumber <= 1) return null;
            const rawGuest = String(booking.guestName || "").toUpperCase().trim();
            const compactGuest = rawGuest.length > 36 ? `${rawGuest.slice(0, 33).trim()}...` : rawGuest;
            return (
              <View>
                <View style={s.headerLine} />
                <View style={s.headerRow}>
                  <Text style={s.headerBrand}>LETS LIVE TOURS</Text>
                  <Text style={s.headerSection}>
                    SERVICE VOUCHER #{booking.id}{compactGuest ? ` — ${compactGuest}` : ""}
                  </Text>
                </View>
              </View>
            );
          }}
        />

        {/* Teal Brand Header Block */}
        <View style={s.headerBlock}>
          <View style={{ flex: 1, paddingRight: 16 }}>
            <Text style={s.brandTitle}>LETS LIVE TOURS</Text>
            <Text style={s.tagline}>EXPLORE THE UNEXPLORED</Text>
            <Text style={s.voucherSubtitle}>
              {isSingleSubVoucher
                ? `${SERVICE_CONFIG[scopedServices[0].serviceType].label.toUpperCase()} VOUCHER`
                : fin.isCombo
                  ? "MULTI-SERVICE CONFIRMATION VOUCHER"
                  : "OFFICIAL SERVICE CONFIRMATION VOUCHER"}
            </Text>
          </View>
          <View style={{ alignItems: "flex-end", gap: 4 }}>
            <View
              style={{
                backgroundColor: "rgba(255,255,255,0.12)",
                borderWidth: 1,
                borderColor: "rgba(255,255,255,0.25)",
                borderRadius: 6,
                paddingHorizontal: 10,
                paddingVertical: 5,
                alignItems: "flex-end",
              }}
            >
              <Text style={{ fontSize: 6.5, color: C.iv2, letterSpacing: 1 }}>BOOKING REF</Text>
              <Text style={{ fontSize: 10, color: C.white, fontFamily: "Helvetica-Bold", marginTop: 1 }}>
                {booking.id}
              </Text>
            </View>
            <Text style={{ fontSize: 6.5, color: C.cu, fontFamily: "Helvetica-Bold", letterSpacing: 0.6 }}>
              PREVIEW · DO NOT ISSUE LIVE
            </Text>
          </View>
        </View>

        {/* Overlapping White Master Card */}
        <View style={s.cardWrapper}>
          <View style={s.mainCard}>
            <Text style={s.bookingTitle}>{docTitle}</Text>

            {/* Service Badges Strip */}
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 4 }}>
              {flights.length > 0 && (
                <View style={s.badgeChip}>
                  <Text style={s.badgeChipText}>FLIGHTS ({flights.length})</Text>
                </View>
              )}
              {trains.length > 0 && (
                <View style={s.badgeChip}>
                  <Text style={s.badgeChipText}>TRAINS ({trains.length})</Text>
                </View>
              )}
              {hotels.length > 0 && (
                <View style={s.badgeChip}>
                  <Text style={s.badgeChipText}>HOTELS ({hotels.length})</Text>
                </View>
              )}
              {transports.length > 0 && (
                <View style={s.badgeChip}>
                  <Text style={s.badgeChipText}>TRANSPORT &amp; TRANSFERS ({transports.length})</Text>
                </View>
              )}
              {activities.length > 0 && (
                <View style={s.badgeChip}>
                  <Text style={s.badgeChipText}>ACTIVITIES ({activities.length})</Text>
                </View>
              )}
              {visas.length > 0 && (
                <View style={s.badgeChip}>
                  <Text style={s.badgeChipText}>VISA ({visas.length})</Text>
                </View>
              )}
              {insurances.length > 0 && (
                <View style={s.badgeChip}>
                  <Text style={s.badgeChipText}>INSURANCE ({insurances.length})</Text>
                </View>
              )}
              {otherServices.length > 0 && (
                <View style={s.badgeChip}>
                  <Text style={s.badgeChipText}>SERVICES ({otherServices.length})</Text>
                </View>
              )}
            </View>

            <View style={s.cardDivider} />

            {/* Core Booking Metadata */}
            <View style={s.cardRow}>
              <View style={s.cardCol}>
                <Text style={s.cardLabel}>Lead Guest</Text>
                <Text style={s.cardValue}>{booking.guestName}</Text>
                <Text style={{ fontSize: 7.5, color: C.ink3, marginTop: 2 }}>{booking.guestPhone}</Text>
              </View>
              <View style={s.cardCol}>
                <Text style={s.cardLabel}>Travellers</Text>
                <Text style={s.cardValue}>{paxSummary}</Text>
                <Text style={{ fontSize: 7.5, color: C.ink3, marginTop: 2 }}>{paxInfo.totalPax} Total Guest(s)</Text>
              </View>
              <View style={s.cardCol}>
                <Text style={s.cardLabel}>Booking Reference</Text>
                <Text style={[s.cardValue, { color: C.gn }]}>{booking.id}</Text>
                <Text style={{ fontSize: 7.5, color: C.ink3, marginTop: 2 }}>
                  {booking.status.replace("-", " ").toUpperCase()}
                </Text>
              </View>
              <View style={s.cardCol}>
                <Text style={s.cardLabel}>Service Period</Text>
                <Text style={s.cardValue}>
                  {formatDateSafe(booking.serviceDate)}
                  {booking.endDate ? ` – ${formatDateSafe(booking.endDate)}` : ""}
                </Text>
              </View>
            </View>

            <View style={s.cardDivider} />

            {/* Payment Row */}
            <View style={s.cardRow}>
              <View style={s.cardCol}>
                <Text style={s.cardLabel}>{hasScopedAmount ? "Service Amount" : "Total Amount"}</Text>
                <Text style={s.cardValue}>Rs. {Math.round(displayAmount).toLocaleString("en-IN")}</Text>
              </View>
              {showBookingTotalsBreakdown && (
                <>
                  <View style={s.cardCol}>
                    <Text style={s.cardLabel}>Paid Amount</Text>
                    <Text style={[s.cardValue, { color: C.gn2 }]}>
                      Rs. {Math.round(fin.paid).toLocaleString("en-IN")}
                    </Text>
                  </View>
                  <View style={s.cardCol}>
                    <Text style={s.cardLabel}>Pending Balance</Text>
                    <Text style={[s.cardValue, { color: fin.pending > 0 ? C.cu : C.gn }]}>
                      {fin.pending > 0 ? `Rs. ${Math.round(fin.pending).toLocaleString("en-IN")}` : "Nil"}
                    </Text>
                  </View>
                </>
              )}
              <View style={s.cardCol}>
                <Text style={s.cardLabel}>Payment Status</Text>
                <Text
                  style={[
                    s.cardValue,
                    { color: fin.paymentState === "paid" ? C.gn : C.cu },
                  ]}
                >
                  {fin.paymentState === "paid" ? "FULLY PAID" : fin.paymentState.toUpperCase()}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* TRIP HERO & GALLERY STRIP */}
        {(toPdfImageUrl(booking.heroImage) || (booking.galleryImages && booking.galleryImages.length > 0)) && (
          <View style={[s.sectionWrapper, { marginTop: 4 }]} wrap={false}>
            {toPdfImageUrl(booking.heroImage) && (
              <Image
                src={toPdfImageUrl(booking.heroImage)!}
                style={{ width: "100%", height: 118, borderRadius: 6, objectFit: "cover", marginBottom: 6 }}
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
                      style={{ flex: 1, height: 60, borderRadius: 5, objectFit: "cover" }}
                    />
                  ))}
              </View>
            )}
          </View>
        )}

        {/* PASSENGER DETAILS TABLE */}
        {travellers.length > 0 && (
          <View style={s.sectionWrapper} wrap={false}>
            <View style={s.sectionHeader}>
              <Icon d={ICONS.people} color={C.gn3} size={13} />
              <Text style={s.sectionTitle}>
                PASSENGER &amp; GUEST ROSTER ({paxInfo.totalPax > travellers.length ? `${travellers.length} of ${paxInfo.totalPax} Listed` : travellers.length})
              </Text>
            </View>
            <View style={s.table}>
              <View style={s.tableHeaderRow}>
                <Text style={[s.th, { width: "7%" }]}>#</Text>
                <Text style={[s.th, { width: "33%" }]}>Passenger Name</Text>
                <Text style={[s.th, { width: "14%" }]}>Category</Text>
                <Text style={[s.th, { width: "18%" }]}>Age / Gender</Text>
                <Text style={[s.th, { width: "28%" }]}>Passport / Govt. ID</Text>
              </View>
              {travellers.map((t, i) => (
                <View style={s.tableRow} key={t.id || i}>
                  <Text style={[s.td, { width: "7%", fontFamily: "Helvetica-Bold", color: C.gn2 }]}>{i + 1}.</Text>
                  <Text style={[s.td, { width: "33%", fontFamily: "Helvetica-Bold" }]}>{t.name}</Text>
                  <Text style={[s.td, { width: "14%", textTransform: "capitalize" }]}>{t.type}</Text>
                  <Text style={[s.td, { width: "18%" }]}>{formatTravellerAgeGender(t)}</Text>
                  <Text style={[s.td, { width: "28%" }]}>{formatTravellerIdLabel(t)}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* FLIGHTS SECTION */}
        {flights.length > 0 && (
          <View style={s.sectionWrapper}>
            <View style={s.sectionHeader}>
              <Icon d={ICONS.flight} color={C.gn3} size={13} />
              <Text style={s.sectionTitle}>FLIGHT SCHEDULE &amp; E-TICKETS</Text>
            </View>
            <View style={{ gap: 10 }}>
              {flights.map((srv, fIdx) => {
                const d = srv.details || {};
                const flLegs: any[] = Array.isArray((d as any).legs) && (d as any).legs.length > 1
                  ? (d as any).legs
                  : [{
                      airline: d.airline,
                      flightNumber: d.flightNumber,
                      from: d.from,
                      to: d.to,
                      departureTime: d.departure,
                      arrivalTime: d.arrival,
                      duration: d.duration,
                    }];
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
                const stopsLabel = isMultiStop ? `${flLegs.length - 1} Stop${flLegs.length - 1 > 1 ? "s" : ""}` : (d.stops || "Non Stop");
                return (
                  <View
                    key={srv.id}
                    style={{
                      borderWidth: 1,
                      borderColor: "#99d5df",
                      borderRadius: 8,
                      backgroundColor: "#f8fcfd",
                      padding: 8,
                      gap: 6,
                    }}
                  >
                    <View
                      wrap={false}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                        paddingBottom: 5,
                        borderBottomWidth: 1,
                        borderBottomColor: C.line,
                      }}
                    >
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flex: 1 }}>
                        <View style={{ backgroundColor: C.gn, borderRadius: 4, paddingVertical: 2, paddingHorizontal: 6 }}>
                          <Text style={{ fontSize: 7, fontFamily: "Helvetica-Bold", color: C.white }}>
                            {`FLIGHT ${fIdx + 1}`}
                          </Text>
                        </View>
                        <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold", color: C.gn, flex: 1 }}>
                          {`${originLabel} to ${destLabel}`}
                        </Text>
                      </View>
                      <View style={{ backgroundColor: isMultiStop ? C.cuLight : C.iv2, borderWidth: 1, borderColor: isMultiStop ? "#f5e3c8" : "#bce3ea", borderRadius: 4, paddingVertical: 2, paddingHorizontal: 6 }}>
                        <Text style={{ fontSize: 7, fontFamily: "Helvetica-Bold", color: isMultiStop ? "#92400e" : C.gn2 }}>
                          {`${stopsLabel}${d.duration ? ` · ${d.duration}` : ""}`}
                        </Text>
                      </View>
                    </View>
                    {flLegs.map((lg, li) => {
                      const segAirline = lg.airline || d.airline;
                      const segFlightNo = lg.flightNumber || (li === 0 ? d.flightNumber : "");
                      const brand = resolveAirlineBrand(segAirline, segFlightNo, srv.logoUrl);
                      const segDep = lg.departureTime || lg.departure || (li === 0 ? d.departure : "");
                      const segArr = lg.arrivalTime || lg.arrival || (li === 0 ? d.arrival : "");
                      const segSched = pdfSafe(
                        [segDep, segArr].filter(Boolean).join(" - ") ||
                          (flLegs.length === 1 ? d.schedule : "") ||
                          formatDateSafe(lg.date || srv.serviceDate)
                      );
                      const layTxt = li > 0 ? (lg.layoverNote || lg.notes || `Layover at ${lg.from || "Transit"} · Change of planes`) : "";
                      return (
                        <React.Fragment key={`${srv.id}-${li}`}>
                          {li > 0 && (
                            <View style={{ backgroundColor: C.cuLight, borderWidth: 1, borderColor: "#f5e3c8", borderRadius: 5, paddingVertical: 4, paddingHorizontal: 8 }}>
                              <Text style={{ fontSize: 7.5, fontFamily: "Helvetica-Bold", color: "#92400e" }}>
                                {`Layover: ${layTxt}`}
                              </Text>
                            </View>
                          )}
                          <View
                            wrap={false}
                            style={{
                              borderWidth: 1,
                              borderColor: "#cbd5e1",
                              borderRadius: 7,
                              backgroundColor: C.white,
                              padding: 10,
                            }}
                          >
                            <View
                              style={{
                                flexDirection: "row",
                                alignItems: "center",
                                justifyContent: "space-between",
                                paddingBottom: 7,
                                marginBottom: 7,
                                borderBottomWidth: 1,
                                borderBottomColor: "#eef2f6",
                              }}
                            >
                              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1 }}>
                                {brand.localImage ? (
                                  <View
                                    style={{
                                      width: 30,
                                      height: 30,
                                      backgroundColor: brand.fullBleed ? brand.primaryColor : C.white,
                                      borderRadius: 6,
                                      borderWidth: brand.fullBleed ? 0 : 0.75,
                                      borderColor: C.line,
                                      overflow: "hidden",
                                      justifyContent: "center",
                                      alignItems: "center",
                                    }}
                                  >
                                    <Image
                                      src={brand.localImage.startsWith("http") ? brand.localImage : getLogoImg(brand.localImage.replace(/^\//, ""))}
                                      style={{ width: 30, height: 30, objectFit: "cover" }}
                                    />
                                  </View>
                                ) : (
                                  <View
                                    style={{
                                      width: 30,
                                      height: 30,
                                      backgroundColor: brand.primaryColor,
                                      borderRadius: 6,
                                      borderWidth: 1,
                                      borderColor: brand.accentColor,
                                      justifyContent: "center",
                                      alignItems: "center",
                                      position: "relative",
                                      overflow: "hidden",
                                    }}
                                  >
                                    <Svg width={30} height={30} viewBox="0 0 34 34" style={{ position: "absolute", top: 0, left: 0 }}>
                                      <Polygon points="22,0 34,0 34,13" fill={brand.accentColor} />
                                    </Svg>
                                    <Text style={{ fontSize: 9.5, fontFamily: "Helvetica-Bold", color: C.white }}>
                                      {brand.code}
                                    </Text>
                                  </View>
                                )}
                                <View style={{ flex: 1 }}>
                                  <Text style={{ fontSize: 9.5, fontFamily: "Helvetica-Bold", color: C.ink }}>
                                    {segAirline || brand.name}
                                  </Text>
                                  <Text style={{ fontSize: 8, color: C.gn2, fontFamily: "Helvetica-Bold", marginTop: 1 }}>
                                    {segFlightNo || "Scheduled Flight"}{lg.duration ? ` · ${lg.duration}` : ""}
                                  </Text>
                                </View>
                              </View>
                              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                                <View style={{ backgroundColor: C.iv, borderWidth: 1, borderColor: C.line, borderRadius: 4, paddingVertical: 2.5, paddingHorizontal: 7 }}>
                                  <Text style={{ fontSize: 7.5, fontFamily: "Helvetica-Bold", color: C.gn }}>
                                    {segSched}
                                  </Text>
                                </View>
                                {(lg.pnr || d.pnr || srv.referenceCode) ? (
                                  <View style={{ backgroundColor: C.gn, borderWidth: 1, borderColor: C.gn, borderRadius: 4, paddingVertical: 2.5, paddingHorizontal: 7 }}>
                                    <Text style={{ fontSize: 7.5, fontFamily: "Helvetica-Bold", color: C.white, letterSpacing: 0.6 }}>
                                      PNR: {lg.pnr || d.pnr || srv.referenceCode}
                                    </Text>
                                  </View>
                                ) : null}
                              </View>
                            </View>

                            {(() => {
                              const schedParts = String(flLegs.length === 1 ? d.schedule || "" : "").split("→").map((x: string) => x.trim());
                              const depDisp = segDep || schedParts[0] || "";
                              const arrDisp = segArr || schedParts[1] || "";
                              const segDayDate = fmtPdfShortDayDate(lg.date || srv.serviceDate);
                              const orig = parsePdfAirportEndpoint(lg.from);
                              const dest = parsePdfAirportEndpoint(lg.to);
                              const durTxt = fmtPdfMmtDuration(lg.duration || (flLegs.length === 1 ? d.duration : ""));
                              return (
                                <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
                                  <View style={{ flex: 1.25 }}>
                                    <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold", color: C.ink }}>{orig.cityCode}</Text>
                                    <Text style={{ fontSize: 8.5, color: C.ink2, marginTop: 2.5 }}>
                                      {depDisp ? <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 10.5, color: C.ink }}>{depDisp}</Text> : null}
                                      {segDayDate ? (depDisp ? `, ${segDayDate}` : segDayDate) : ""}
                                    </Text>
                                    {orig.airportName ? (
                                      <Text style={{ fontSize: 7, color: C.ink3, marginTop: 2.5, lineHeight: 1.35 }}>{orig.airportName}</Text>
                                    ) : null}
                                  </View>
                                  <View style={{ width: 64, alignItems: "center", paddingTop: 6 }}>
                                    <Text style={{ fontSize: 7.5, fontFamily: "Helvetica-Bold", color: C.ink2 }}>{durTxt}</Text>
                                    <View style={{ width: 52, height: 1, backgroundColor: "#cbd5e1", marginTop: 4 }} />
                                  </View>
                                  <View style={{ flex: 1.25 }}>
                                    <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold", color: C.ink }}>{dest.cityCode}</Text>
                                    <Text style={{ fontSize: 8.5, color: C.ink2, marginTop: 2.5 }}>
                                      {arrDisp ? <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 10.5, color: C.ink }}>{arrDisp}</Text> : null}
                                      {segDayDate ? (arrDisp ? `, ${segDayDate}` : segDayDate) : ""}
                                    </Text>
                                    {dest.airportName ? (
                                      <Text style={{ fontSize: 7, color: C.ink3, marginTop: 2.5, lineHeight: 1.35 }}>{dest.airportName}</Text>
                                    ) : null}
                                  </View>
                                </View>
                              );
                            })()}

                            {[d.baggage, d.seats ? `Seats: ${d.seats}` : "", d.cabinClass].filter(Boolean).length > 0 && (
                              <Text style={{ fontSize: 7.5, color: C.ink3, marginTop: 6 }}>
                                {[d.baggage, d.seats ? `Seats: ${d.seats}` : "", d.cabinClass].filter(Boolean).join(" · ")}
                              </Text>
                            )}
                          </View>
                        </React.Fragment>
                      );
                    })}
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* TRAINS SECTION */}
        {trains.length > 0 && (
          <View style={s.sectionWrapper} wrap={false}>
            <View style={s.sectionHeader}>
              <Icon d={ICONS.train} color={C.cu} size={13} />
              <Text style={s.sectionTitle}>RAILWAY SCHEDULE &amp; COACH / BERTHS</Text>
            </View>
            <View style={s.table}>
              <View style={s.tableHeaderRow}>
                <Text style={[s.th, { width: "22%" }]}>Train Name &amp; No.</Text>
                <Text style={[s.th, { width: "13%" }]}>IRCTC PNR</Text>
                <Text style={[s.th, { width: "22%" }]}>Route</Text>
                <Text style={[s.th, { width: "20%" }]}>Schedule</Text>
                <Text style={[s.th, { width: "23%" }]}>Class &amp; Coach/Berth</Text>
              </View>
              {trains.map((srv) => {
                const d = srv.details || {};
                return (
                  <View style={s.tableRow} key={srv.id}>
                    <Text style={[s.td, { width: "22%", fontFamily: "Helvetica-Bold" }]}>{d.trainNameNo || srv.title}</Text>
                    <Text style={[s.td, { width: "13%", fontFamily: "Helvetica-Bold", color: C.cu }]}>
                      {d.pnr || srv.referenceCode}
                    </Text>
                    <Text style={[s.td, { width: "22%" }]}>
                      {d.from || "—"} to {d.to || "—"}
                    </Text>
                    <Text style={[s.td, { width: "20%" }]}>{d.schedule || formatDateSafe(srv.serviceDate)}</Text>
                    <Text style={[s.td, { width: "23%" }]}>
                      {[d.travelClass, d.coachBerth].filter(Boolean).join(" · ") || "—"}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* HOTELS / ACCOMMODATION SECTION */}
        {hotels.length > 0 && (
          <View style={s.sectionWrapper} wrap={false}>
            <View style={s.sectionHeader}>
              <Icon d={ICONS.hotel} color={C.gn3} size={13} />
              <Text style={s.sectionTitle}>ACCOMMODATION &amp; HOTEL RESERVATIONS</Text>
            </View>
            <View style={s.table}>
              <View style={s.tableHeaderRow}>
                <Text style={[s.th, { width: "24%" }]}>Hotel &amp; City</Text>
                <Text style={[s.th, { width: "14%" }]}>Conf. #</Text>
                <Text style={[s.th, { width: "18%" }]}>Check-In</Text>
                <Text style={[s.th, { width: "18%" }]}>Check-Out</Text>
                <Text style={[s.th, { width: "26%" }]}>Rooms &amp; Meal Plan</Text>
              </View>
              {hotels.map((srv) => {
                const d = srv.details || {};
                return (
                  <View style={s.tableRow} key={srv.id}>
                    <Text style={[s.td, { width: "24%", fontFamily: "Helvetica-Bold" }]}>
                      {d.hotelName || srv.title}
                      {d.city ? `\n${d.city}` : ""}
                    </Text>
                    <Text style={[s.td, { width: "14%", fontFamily: "Helvetica-Bold", color: C.gn2 }]}>
                      {d.confirmationNo || srv.referenceCode}
                    </Text>
                    <Text style={[s.td, { width: "18%" }]}>{d.checkIn || formatDateSafe(srv.serviceDate)}</Text>
                    <Text style={[s.td, { width: "18%" }]}>{d.checkOut || "—"}</Text>
                    <Text style={[s.td, { width: "26%" }]}>
                      {[
                        Array.isArray(d.roomCategories)
                          ? (d.roomCategories as any[]).map((c) => `${c?.rooms || 1}x ${c?.roomType || "Room"}`).join(", ")
                          : (d.roomCategories || d.roomCategory),
                        d.mealPlan,
                        d.nights,
                      ]
                        .filter(Boolean)
                        .join("\n") || "—"}
                    </Text>
                  </View>
                );
              })}
            </View>
            {hotels.some((h) => h.images && h.images.length > 0) && (
              <View style={{ flexDirection: "row", gap: 6, marginTop: 8 }}>
                {hotels
                  .flatMap((h) => (h.images || []).map((u) => toPdfImageUrl(u)))
                  .filter(Boolean)
                  .slice(0, 3)
                  .map((u, hi) => (
                    <Image
                      key={hi}
                      src={u!}
                      style={{ flex: 1, height: 62, borderRadius: 5, objectFit: "cover" }}
                    />
                  ))}
              </View>
            )}
          </View>
        )}

        {/* TRANSFERS & LOCAL TRANSPORT SECTION (Bus / Car / Ferry / Shared Vehicle / Etc.) */}
        {transports.length > 0 && (
          <View style={s.sectionWrapper}>
            <View style={s.sectionHeader}>
              <Icon d={ICONS.bus} color={C.gn3} size={13} />
              <Text style={s.sectionTitle}>
                TRANSFERS &amp; TRANSPORT (CAR / BUS / FERRY / SHARED VEHICLES)
              </Text>
            </View>
            {transports.map((srv) => {
              const d = srv.details || {};
              const modeLabel = d.transportMode || "Transport";
              const iconPath = getTransportIconPath(modeLabel, d.vehicleType);
              return (
                <View style={s.serviceCard} key={srv.id} wrap={false}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flex: 1 }}>
                      <Icon d={iconPath} color={C.gn} size={13} />
                      <Text style={{ fontSize: 9.5, fontFamily: "Helvetica-Bold", color: C.gn }}>
                        {srv.title}
                      </Text>
                    </View>
                    <View style={s.badgeChip}>
                      <Text style={s.badgeChipText}>
                        {modeLabel}{d.sharingType ? ` · ${d.sharingType}` : ""}
                      </Text>
                    </View>
                  </View>

                  <View style={s.routeRow}>
                    <View style={s.fromBox}>
                      <Text style={s.routeLbl}>Pickup / Boarding Point</Text>
                      <Text style={s.routeVal}>{d.pickup || "—"}</Text>
                    </View>
                    <Icon d={ICONS.arrowForward} color={C.cu} size={11} />
                    <View style={s.toBox}>
                      <Text style={s.routeLbl}>Drop / Arrival Point</Text>
                      <Text style={s.routeVal}>{d.drop || "—"}</Text>
                    </View>
                  </View>

                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 2 }}>
                    <Text style={{ fontSize: 7.5, color: C.ink2 }}>
                      <Text style={{ fontFamily: "Helvetica-Bold", color: C.ink3 }}>SCHEDULE: </Text>
                      {d.dateTime || formatDateSafe(srv.serviceDate)}
                    </Text>
                    <Text style={{ fontSize: 7.5, color: C.ink2 }}>
                      <Text style={{ fontFamily: "Helvetica-Bold", color: C.ink3 }}>VEHICLE / VESSEL: </Text>
                      {d.vehicleType || "—"}
                    </Text>
                    {d.seatOrTicket && (
                      <Text style={{ fontSize: 7.5, color: C.ink2 }}>
                        <Text style={{ fontFamily: "Helvetica-Bold", color: C.ink3 }}>SEAT / DECK: </Text>
                        {d.seatOrTicket}
                      </Text>
                    )}
                    <Text style={{ fontSize: 7.5, color: C.ink2 }}>
                      <Text style={{ fontFamily: "Helvetica-Bold", color: C.ink3 }}>REF: </Text>
                      {srv.referenceCode}
                    </Text>
                    {(d.driverName || d.driverPhone || d.vehicleNumber) && (
                      <Text style={{ fontSize: 7.5, color: C.ink2 }}>
                        <Text style={{ fontFamily: "Helvetica-Bold", color: C.ink3 }}>DRIVER / OPERATOR: </Text>
                        {[d.driverName, d.driverPhone, d.vehicleNumber ? `No: ${d.vehicleNumber}` : ""]
                          .filter(Boolean)
                          .join(" · ")}
                      </Text>
                    )}
                  </View>
                  {srv.images && srv.images.length > 0 && (
                    <View style={{ flexDirection: "row", gap: 6, marginTop: 6 }}>
                      {srv.images
                        .map((u) => toPdfImageUrl(u))
                        .filter(Boolean)
                        .slice(0, 3)
                        .map((u, ti) => (
                          <Image
                            key={ti}
                            src={u!}
                            style={{ width: 96, height: 54, borderRadius: 4, objectFit: "cover" }}
                          />
                        ))}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}

        {/* ACTIVITIES & SIGHTSEEING SECTION */}
        {activities.length > 0 && (
          <View style={s.sectionWrapper}>
            <View style={s.sectionHeader}>
              <Icon d={ICONS.activity} color={C.cu} size={13} />
              <Text style={s.sectionTitle}>ACTIVITIES, EXCURSIONS &amp; ENTRY PASSES</Text>
            </View>
            {activities.map((srv) => {
              const d = srv.details || {};
              return (
                <View style={[s.serviceCard, { borderLeftColor: C.gn3 }]} key={srv.id} wrap={false}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <Text style={{ fontSize: 9.5, fontFamily: "Helvetica-Bold", color: C.gn, flex: 1 }}>
                      {d.activityName || srv.title}
                    </Text>
                    <View style={s.badgeChip}>
                      <Text style={s.badgeChipText}>PASS REF: {d.ticketCode || srv.referenceCode}</Text>
                    </View>
                  </View>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 5 }}>
                    <Text style={{ fontSize: 7.8, color: C.ink2 }}>
                      <Text style={{ fontFamily: "Helvetica-Bold", color: C.ink3 }}>DATE &amp; SLOT: </Text>
                      {d.date || formatDateSafe(srv.serviceDate)} · {d.timeSlot || "Timed Entry"}
                    </Text>
                    <Text style={{ fontSize: 7.8, color: C.ink2 }}>
                      <Text style={{ fontFamily: "Helvetica-Bold", color: C.ink3 }}>VENUE: </Text>
                      {d.venue || "—"}
                    </Text>
                  </View>
                  {d.inclusions && (
                    <Text style={{ fontSize: 7.5, color: C.ink3, marginTop: 4, lineHeight: 1.35 }}>
                      <Text style={{ fontFamily: "Helvetica-Bold", color: C.gn2 }}>Inclusions: </Text>
                      {d.inclusions}
                    </Text>
                  )}
                  {srv.images && srv.images.length > 0 && (
                    <View style={{ flexDirection: "row", gap: 6, marginTop: 6 }}>
                      {srv.images
                        .map((u) => toPdfImageUrl(u))
                        .filter(Boolean)
                        .slice(0, 3)
                        .map((u, ai) => (
                          <Image
                            key={ai}
                            src={u!}
                            style={{ width: 96, height: 54, borderRadius: 4, objectFit: "cover" }}
                          />
                        ))}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}

        {/* VISA PROCESSING SECTION */}
        {visas.length > 0 && (
          <View style={s.sectionWrapper}>
            <View style={s.sectionHeader}>
              <Icon d={ICONS.check} color={C.gn3} size={13} />
              <Text style={s.sectionTitle}>VISA PROCESSING &amp; DOCUMENTATION</Text>
            </View>
            {visas.map((srv) => {
              const d = srv.details || {};
              const checklistText = d.checklistSummary || d.inclusions || "";
              return (
                <View style={[s.serviceCard, { borderLeftColor: "#7e22ce" }]} key={srv.id} wrap={false}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <Text style={{ fontSize: 9.5, fontFamily: "Helvetica-Bold", color: C.gn, flex: 1 }}>
                      {d.country || "International"} · {d.visaType || srv.title}
                    </Text>
                    <View style={s.badgeChip}>
                      <Text style={s.badgeChipText}>REF: {srv.referenceCode}</Text>
                    </View>
                  </View>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 4 }}>
                    {d.entryType && (
                      <Text style={{ fontSize: 7.5, color: C.ink2 }}>
                        <Text style={{ fontFamily: "Helvetica-Bold", color: C.ink3 }}>ENTRY: </Text>{d.entryType}
                      </Text>
                    )}
                    {d.stayValidity && (
                      <Text style={{ fontSize: 7.5, color: C.ink2 }}>
                        <Text style={{ fontFamily: "Helvetica-Bold", color: C.ink3 }}>VALIDITY: </Text>{d.stayValidity}
                      </Text>
                    )}
                    {d.processingTime && (
                      <Text style={{ fontSize: 7.5, color: C.ink2 }}>
                        <Text style={{ fontFamily: "Helvetica-Bold", color: C.ink3 }}>PROCESSING: </Text>{d.processingTime}
                      </Text>
                    )}
                  </View>
                  {checklistText ? (
                    <Text style={{ fontSize: 7.5, color: C.ink3, marginTop: 4, lineHeight: 1.35 }}>
                      <Text style={{ fontFamily: "Helvetica-Bold", color: C.gn2 }}>Checklist: </Text>{checklistText}
                    </Text>
                  ) : null}
                  {srv.images && srv.images.length > 0 && (
                    <View style={{ flexDirection: "row", gap: 6, marginTop: 6 }}>
                      {srv.images.map((u) => toPdfImageUrl(u)).filter(Boolean).slice(0, 3).map((u, vi) => (
                        <Image key={vi} src={u!} style={{ width: 96, height: 54, borderRadius: 4, objectFit: "cover" }} />
                      ))}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}

        {/* TRAVEL INSURANCE SECTION */}
        {insurances.length > 0 && (
          <View style={s.sectionWrapper}>
            <View style={s.sectionHeader}>
              <Icon d={ICONS.check} color={C.gn3} size={13} />
              <Text style={s.sectionTitle}>TRAVEL &amp; MEDICAL INSURANCE</Text>
            </View>
            {insurances.map((srv) => {
              const d = srv.details || {};
              const benefitsText = d.benefitsSummary || d.inclusions || "";
              return (
                <View style={[s.serviceCard, { borderLeftColor: "#0f766e" }]} key={srv.id} wrap={false}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <Text style={{ fontSize: 9.5, fontFamily: "Helvetica-Bold", color: C.gn, flex: 1 }}>
                      {d.insurer || "Travel Insurance"} {d.planName ? `· ${d.planName}` : ""}
                    </Text>
                    <View style={s.badgeChip}>
                      <Text style={s.badgeChipText}>POLICY REF: {srv.referenceCode}</Text>
                    </View>
                  </View>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 4 }}>
                    {d.coverageAmount && (
                      <Text style={{ fontSize: 7.5, color: C.ink2 }}>
                        <Text style={{ fontFamily: "Helvetica-Bold", color: C.ink3 }}>SUM INSURED: </Text>{d.coverageAmount}
                      </Text>
                    )}
                    {d.region && (
                      <Text style={{ fontSize: 7.5, color: C.ink2 }}>
                        <Text style={{ fontFamily: "Helvetica-Bold", color: C.ink3 }}>REGION: </Text>{d.region}
                      </Text>
                    )}
                    {(d.startDate || d.endDate) && (
                      <Text style={{ fontSize: 7.5, color: C.ink2 }}>
                        <Text style={{ fontFamily: "Helvetica-Bold", color: C.ink3 }}>PERIOD: </Text>{d.startDate || formatDateSafe(srv.serviceDate)} to {d.endDate || "—"}
                      </Text>
                    )}
                  </View>
                  {benefitsText ? (
                    <Text style={{ fontSize: 7.5, color: C.ink3, marginTop: 4, lineHeight: 1.35 }}>
                      <Text style={{ fontFamily: "Helvetica-Bold", color: C.gn2 }}>Benefits: </Text>{benefitsText}
                    </Text>
                  ) : null}
                  {srv.images && srv.images.length > 0 && (
                    <View style={{ flexDirection: "row", gap: 6, marginTop: 6 }}>
                      {srv.images.map((u) => toPdfImageUrl(u)).filter(Boolean).slice(0, 3).map((u, ii) => (
                        <Image key={ii} src={u!} style={{ width: 96, height: 54, borderRadius: 4, objectFit: "cover" }} />
                      ))}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}

        {/* OTHER AGENCY SERVICES SECTION */}
        {otherServices.length > 0 && (
          <View style={s.sectionWrapper}>
            <View style={s.sectionHeader}>
              <Icon d={ICONS.check} color={C.cu} size={13} />
              <Text style={s.sectionTitle}>PASSPORT, FOREX, eSIM &amp; AGENCY SERVICES</Text>
            </View>
            {otherServices.map((srv) => {
              const d = srv.details || {};
              const delivText = d.deliverablesSummary || d.inclusions || "";
              return (
                <View style={[s.serviceCard, { borderLeftColor: "#be123c" }]} key={srv.id} wrap={false}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <Text style={{ fontSize: 9.5, fontFamily: "Helvetica-Bold", color: C.gn, flex: 1 }}>
                      {d.serviceName || srv.title}
                    </Text>
                    <View style={s.badgeChip}>
                      <Text style={s.badgeChipText}>REF: {srv.referenceCode}</Text>
                    </View>
                  </View>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 4 }}>
                    {d.serviceCategoryLabel && (
                      <Text style={{ fontSize: 7.5, color: C.ink2 }}>
                        <Text style={{ fontFamily: "Helvetica-Bold", color: C.ink3 }}>CATEGORY: </Text>{d.serviceCategoryLabel}
                      </Text>
                    )}
                    {d.provider && (
                      <Text style={{ fontSize: 7.5, color: C.ink2 }}>
                        <Text style={{ fontFamily: "Helvetica-Bold", color: C.ink3 }}>PARTNER: </Text>{d.provider}
                      </Text>
                    )}
                    {d.validity && (
                      <Text style={{ fontSize: 7.5, color: C.ink2 }}>
                        <Text style={{ fontFamily: "Helvetica-Bold", color: C.ink3 }}>SPEC: </Text>{d.validity}
                      </Text>
                    )}
                  </View>
                  {delivText ? (
                    <Text style={{ fontSize: 7.5, color: C.ink3, marginTop: 4, lineHeight: 1.35 }}>
                      <Text style={{ fontFamily: "Helvetica-Bold", color: C.gn2 }}>Deliverables: </Text>{delivText}
                    </Text>
                  ) : null}
                  {srv.images && srv.images.length > 0 && (
                    <View style={{ flexDirection: "row", gap: 6, marginTop: 6 }}>
                      {srv.images.map((u) => toPdfImageUrl(u)).filter(Boolean).slice(0, 3).map((u, oi) => (
                        <Image key={oi} src={u!} style={{ width: 96, height: 54, borderRadius: 4, objectFit: "cover" }} />
                      ))}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}

        {/* IMPORTANT NOTES & 24/7 CONCIERGE */}
        <View style={s.sectionWrapper} wrap={false}>
          <View style={s.sectionHeader}>
            <Icon d={ICONS.check} color={C.gn3} size={13} />
            <Text style={s.sectionTitle}>IMPORTANT NOTES &amp; 24/7 ON-TRIP CONCIERGE</Text>
          </View>
          <View
            style={{
              backgroundColor: C.iv,
              borderRadius: 6,
              borderWidth: 1,
              borderColor: C.line,
              padding: 12,
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
            }}
          >
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={{ fontSize: 7.8, color: C.ink2 }}>
                {`• Carry original valid Government Photo ID / Passport for all ${travellers.length} passenger(s) at boarding & check-in.`}
              </Text>
              <Text style={{ fontSize: 7.8, color: C.ink2 }}>
                • Online Pass &amp; Live Updates:{" "}
                <Link src={`https://letslivetours.com/${booking.shortCode}`} style={{ color: C.gn2, textDecoration: "none" }}>
                  letslivetours.com/{booking.shortCode}
                </Link>
              </Text>
              {booking.notes && (
                <Text style={{ fontSize: 7.8, color: C.ink2 }}>• Note: {booking.notes}</Text>
              )}
              <Text style={{ fontSize: 7.8, fontFamily: "Helvetica-Bold", color: C.gn, marginTop: 2 }}>
                24/7 Support: +91 77700 88466 · info@letslivetours.com
              </Text>
            </View>
            <View style={{ alignItems: "flex-end", justifyContent: "center", gap: 4 }}>
              <Image
                src={getLogoImg("logo.png")}
                style={{ width: 82, height: 64, objectFit: "contain" }}
              />
              <Text style={{ fontSize: 6.8, fontFamily: "Helvetica-Bold", color: C.ink3 }}>
                {booking.id}
              </Text>
            </View>
          </View>
        </View>

        {/* Fixed Page Footer */}
        <View style={s.footer} fixed>
          <Text style={{ fontSize: 7, color: C.ink3 }}>
            Lets Live Tours · www.letslivetours.com · Official Booking Voucher (Preview)
          </Text>
          <Text
            style={{ fontSize: 7, fontFamily: "Helvetica-Bold", color: C.ink3 }}
            render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
          />
        </View>
      </Page>
    </Document>
  );
};

export async function generateMicroVoucherPdf(
  booking: MicroBookingRecord,
  serviceId?: string
): Promise<void> {
  const allServices = getServicesList(booking);
  const scopedServices = serviceId
    ? allServices.filter((srv) => srv.id === serviceId)
    : allServices;
  const resolved = scopedServices.length > 0 ? scopedServices : allServices;

  const blob = await pdf(
    <MicroServiceVoucherDocument booking={booking} scopedServices={resolved} />
  ).toBlob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const suffix = serviceId
    ? serviceId
    : resolved.length > 1
      ? "combo"
      : resolved[0].serviceType;
  a.download = `Voucher_${booking.id}_${suffix}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
