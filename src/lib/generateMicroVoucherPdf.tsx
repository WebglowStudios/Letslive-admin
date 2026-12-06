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
  Rect,
  Path,
} from "@react-pdf/renderer";
import { MicroBookingRecord } from "@/components/micro-bookings/mockData";
import {
  buildMicroVoucherViewModel,
  MicroVoucherViewModel,
} from "@/components/micro-bookings/voucherLayout";

// Brand palette mirrored directly from generatePackagePdf.tsx
const C = {
  gn: "#004d5e",      // primary dark teal
  gn2: "#007a96",     // secondary teal
  gn3: "#00AECC",     // accent cyan-teal
  cu: "#F5A623",      // amber / gold accent
  cuLight: "#FEF3DC", // warm amber tint
  ink: "#0a1a1f",     // primary ink
  ink2: "#1a3a42",    // body ink
  ink3: "#4a7a85",    // muted label
  ink4: "#8ab5be",    // subtle footer/meta
  iv: "#f0fafa",      // soft ivory-cyan card bg
  iv2: "#e0f5f7",     // pill / table tint
  line: "#d4ecf0",    // hairline print border
  white: "#ffffff",
};

const styles = StyleSheet.create({
  page: {
    backgroundColor: C.white,
    padding: 0,
    fontFamily: "Helvetica",
    color: C.ink,
  },
  heroContainer: {
    height: 205,
    position: "relative",
    backgroundColor: "#08151a",
    overflow: "hidden",
  },
  heroImage: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: 205,
    objectFit: "cover",
    opacity: 0.68,
  },
  heroTopBar: {
    position: "absolute",
    top: 20,
    left: 32,
    right: 32,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  heroBottomOverlay: {
    position: "absolute",
    bottom: 16,
    left: 32,
    right: 32,
  },
  body: {
    paddingHorizontal: 32,
    paddingTop: 14,
    paddingBottom: 18,
    backgroundColor: C.white,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginBottom: 7,
  },
  sectionGoldBar: {
    width: 18,
    height: 3,
    backgroundColor: C.cu,
    borderRadius: 2,
  },
  sectionEyebrow: {
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
    color: C.gn,
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
});

const PdfQrMatrix = ({ seed, size = 50 }: { seed: string; size?: number }) => {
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
          w: cellSize - 0.5,
          fill: isFinder ? C.gn : C.ink,
        });
      }
    }
  }

  return (
    <View style={{ backgroundColor: C.white, padding: 4, borderRadius: 6, borderWidth: 1, borderColor: C.line }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {rects.map((r, idx) => (
          <Rect key={idx} x={r.x} y={r.y} width={r.w} height={r.w} fill={r.fill} />
        ))}
      </Svg>
    </View>
  );
};

const PdfBarcode = ({ seed }: { seed: string }) => {
  const bars: { x: number; w: number }[] = [];
  let x = 1;
  for (let i = 0; i < 28; i++) {
    const w = ((seed.charCodeAt(i % seed.length) + i) % 3) + 1.1;
    bars.push({ x, w });
    x += w + 2.0;
  }
  const totalW = Math.ceil(x);
  return (
    <View style={{ backgroundColor: C.white, paddingHorizontal: 5, paddingVertical: 3, borderRadius: 4, borderWidth: 1, borderColor: C.line }}>
      <Svg width={totalW} height={18} viewBox={`0 0 ${totalW} 18`}>
        {bars.map((b, i) => (
          <Rect key={i} x={b.x} y={1} width={b.w} height={16} fill={C.ink} />
        ))}
      </Svg>
    </View>
  );
};

const StarRow = ({ count = 5 }: { count?: number }) => (
  <View style={{ flexDirection: "row", gap: 2, marginTop: 4 }}>
    {Array.from({ length: count }).map((_, i) => (
      <Svg key={i} width={8} height={8} viewBox="0 0 24 24">
        <Path
          d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"
          fill={C.cu}
        />
      </Svg>
    ))}
  </View>
);

const MicroPosterVoucherDoc = ({
  booking,
  vm,
  heroDataUri,
}: {
  booking: MicroBookingRecord;
  vm: MicroVoucherViewModel;
  heroDataUri: string | null;
}) => (
  <Document>
    <Page size="A4" style={styles.page}>
      {/* BAND 1: Scenic Hero Banner (matches Package PDF Cover aesthetic) */}
      <View style={styles.heroContainer}>
        {heroDataUri ? <Image src={heroDataUri} style={styles.heroImage} /> : null}
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(8, 21, 26, 0.42)" }} />
        <View style={{ position: "absolute", top: 105, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0, 48, 60, 0.58)" }} />

        {/* Gold Accent Bar across Bottom of Hero */}
        <View style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 3, backgroundColor: C.cu }} />

        {/* Top Brand + QR */}
        <View style={styles.heroTopBar}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View style={{ backgroundColor: "rgba(8,21,26,0.65)", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6, borderWidth: 1, borderColor: "rgba(255,255,255,0.2)" }}>
              <Text style={{ fontSize: 10, fontFamily: "Helvetica-Bold", color: C.white, letterSpacing: 1.8 }}>
                LET&apos;S LIVE <Text style={{ color: C.cu }}>TOURS</Text>
              </Text>
            </View>
            <View style={{ backgroundColor: C.cu, borderRadius: 20, paddingVertical: 3.5, paddingHorizontal: 9 }}>
              <Text style={{ fontSize: 6.5, fontFamily: "Helvetica-Bold", color: C.ink, letterSpacing: 0.8 }}>
                PREVIEW VOUCHER
              </Text>
            </View>
          </View>
          <PdfQrMatrix seed={vm.qrSeed} size={46} />
        </View>

        {/* Bottom Hero Title Block */}
        <View style={styles.heroBottomOverlay}>
          <View
            style={{
              alignSelf: "flex-start",
              borderWidth: 1,
              borderColor: "rgba(255,255,255,0.35)",
              backgroundColor: "rgba(8,21,26,0.55)",
              paddingHorizontal: 10,
              paddingVertical: 3.5,
              borderRadius: 20,
              marginBottom: 8,
            }}
          >
            <Text style={{ fontSize: 7.5, fontFamily: "Helvetica-Bold", color: C.white, letterSpacing: 1 }}>
              {vm.badgeText}
            </Text>
          </View>
          <Text style={{ fontSize: 21, fontFamily: "Helvetica-Bold", color: C.white, lineHeight: 1.15 }}>
            {vm.headline}
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 }}>
            <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: C.gn3 }} />
            <Text style={{ fontSize: 9.5, fontFamily: "Helvetica-Bold", color: C.gn3 }}>
              {vm.subtitle}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.body}>
        {/* BAND 2: Price Hero Row + Right Stacked Reference Pills */}
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14, gap: 12, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: C.line }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 7.5, fontFamily: "Helvetica-Bold", color: C.ink3, letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 2 }}>
              Confirmed Service Total
            </Text>
            <Text style={{ fontSize: 25, fontFamily: "Helvetica-Bold", color: C.gn }}>
              {vm.priceText}
            </Text>
            <Text style={{ fontSize: 8.2, color: C.ink2, marginTop: 3 }}>
              {vm.priceSubline}
            </Text>
          </View>

          <View style={{ gap: 5, minWidth: 168 }}>
            {vm.rightPills.map((pill, idx) => (
              <View
                key={idx}
                style={{
                  backgroundColor: C.iv,
                  borderWidth: 1,
                  borderColor: C.line,
                  borderLeftWidth: 3,
                  borderLeftColor: idx === 0 ? C.cu : C.gn3,
                  borderRadius: 6,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <Text style={{ fontSize: 7.2, fontFamily: "Helvetica-Bold", color: C.ink3, textTransform: "uppercase" }}>
                  {pill.label}
                </Text>
                <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold", color: C.gn }}>
                  {pill.value}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* BAND 3: 4-Column Glance Spec Grid */}
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 15 }}>
          {vm.specs4.map((spec, idx) => (
            <View
              key={idx}
              style={{
                flex: 1,
                backgroundColor: C.iv,
                borderWidth: 1,
                borderColor: C.line,
                borderLeftWidth: 3,
                borderLeftColor: C.gn3,
                borderRadius: 7,
                paddingHorizontal: 9,
                paddingVertical: 8,
              }}
            >
              <Text style={{ fontSize: 7, fontFamily: "Helvetica-Bold", color: C.ink3, textTransform: "uppercase", letterSpacing: 0.7, marginBottom: 3 }}>
                {spec.label}
              </Text>
              <Text style={{ fontSize: 9, fontFamily: "Helvetica-Bold", color: C.gn, lineHeight: 1.25 }}>
                {spec.value}
              </Text>
            </View>
          ))}
        </View>

        {/* BAND 4: Primary Highlight Cards (2-Column Grid) */}
        <View style={{ marginBottom: 14 }}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionGoldBar} />
            <Text style={styles.sectionEyebrow}>{vm.primarySectionTitle}</Text>
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {vm.primaryCards.map((card, idx) => (
              <View
                key={idx}
                style={{
                  width: "48.8%",
                  backgroundColor: C.white,
                  borderWidth: 1,
                  borderColor: C.line,
                  borderLeftWidth: 3,
                  borderLeftColor: C.cu,
                  borderRadius: 8,
                  padding: 10,
                }}
              >
                <Text style={{ fontSize: 6.8, fontFamily: "Helvetica-Bold", color: C.gn2, letterSpacing: 0.7, marginBottom: 3 }}>
                  {card.eyebrow}
                </Text>
                <Text style={{ fontSize: 10, fontFamily: "Helvetica-Bold", color: C.gn, lineHeight: 1.25 }}>
                  {card.title}
                </Text>
                <Text style={{ fontSize: 7.8, color: C.ink3, marginTop: 2.5, lineHeight: 1.3 }}>
                  {card.subtitle}
                </Text>
                {card.stars ? <StarRow count={card.stars} /> : null}
              </View>
            ))}
          </View>
        </View>

        {/* BAND 5: Wrapped Highlight Pill Chips */}
        <View style={{ marginBottom: 14 }}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionGoldBar} />
            <Text style={styles.sectionEyebrow}>{vm.chipsSectionTitle}</Text>
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {vm.chips.map((chip, idx) => (
              <View
                key={idx}
                style={{
                  backgroundColor: C.iv2,
                  borderWidth: 1,
                  borderColor: C.line,
                  borderRadius: 6,
                  paddingHorizontal: 9,
                  paddingVertical: 4.5,
                }}
              >
                <Text style={{ fontSize: 7.8, fontFamily: "Helvetica-Bold", color: C.gn }}>{chip}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* BAND 6: 2-Column Bulleted Terms Card + Footer & Barcode */}
        <View>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionGoldBar} />
            <Text style={styles.sectionEyebrow}>{vm.bulletsSectionTitle}</Text>
          </View>
          <View
            style={{
              backgroundColor: C.iv,
              borderWidth: 1,
              borderColor: C.line,
              borderRadius: 9,
              padding: 12,
            }}
          >
            <View style={{ flexDirection: "row", gap: 14 }}>
              <View style={{ flex: 1, gap: 5 }}>
                {vm.bulletsLeft.map((item, idx) => (
                  <View key={idx} style={{ flexDirection: "row", alignItems: "flex-start", gap: 6 }}>
                    <View style={{ width: 4.5, height: 4.5, borderRadius: 2.5, backgroundColor: C.cu, marginTop: 3.5 }} />
                    <Text style={{ flex: 1, fontSize: 8, color: C.ink2, lineHeight: 1.35 }}>{item}</Text>
                  </View>
                ))}
              </View>
              <View style={{ flex: 1, gap: 5 }}>
                {vm.bulletsRight.map((item, idx) => (
                  <View key={idx} style={{ flexDirection: "row", alignItems: "flex-start", gap: 6 }}>
                    <View style={{ width: 4.5, height: 4.5, borderRadius: 2.5, backgroundColor: C.gn3, marginTop: 3.5 }} />
                    <Text style={{ flex: 1, fontSize: 8, color: C.ink2, lineHeight: 1.35 }}>{item}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View
              style={{
                marginTop: 10,
                paddingTop: 8,
                borderTopWidth: 1,
                borderTopColor: C.line,
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Text style={{ fontSize: 7.5, color: C.ink3 }}>
                www.letslivetours.com · info@letslivetours.com · Pass: letslivetours.com/{booking.shortCode}
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Text style={{ fontSize: 7.5, fontFamily: "Helvetica-Bold", color: C.gn }}>
                  {booking.id}
                </Text>
                <PdfBarcode seed={vm.refCode} />
              </View>
            </View>
          </View>
        </View>
      </View>
    </Page>
  </Document>
);

async function fetchImageAsDataUri(url: string): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(url, { mode: "cors", signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function generateMicroVoucherPdf(
  booking: MicroBookingRecord,
  serviceId?: string
): Promise<void> {
  const vm = buildMicroVoucherViewModel(booking, serviceId);
  const heroDataUri = await fetchImageAsDataUri(vm.heroImage);

  const blob = await pdf(
    <MicroPosterVoucherDoc booking={booking} vm={vm} heroDataUri={heroDataUri} />
  ).toBlob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const suffix = serviceId
    ? serviceId
    : booking.services && booking.services.length > 1
    ? "combo"
    : booking.serviceType;
  a.download = `Voucher_${booking.id}_${suffix}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
