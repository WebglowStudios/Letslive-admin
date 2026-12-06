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
import { buildMicroVoucherViewModel, MicroVoucherViewModel } from "@/components/micro-bookings/voucherLayout";

const P = {
  bg: "#0c2422",
  card: "#12302d",
  cardDark: "#102b28",
  border: "#254e49",
  mint: "#2dd4a8",
  white: "#ffffff",
  sage: "#93bab5",
  muted: "#6ea09a",
  gold: "#F5A623",
};

const styles = StyleSheet.create({
  page: {
    backgroundColor: P.bg,
    padding: 0,
    fontFamily: "Helvetica",
    color: P.white,
  },
  heroContainer: {
    height: 215,
    position: "relative",
    backgroundColor: "#10322f",
    overflow: "hidden",
  },
  heroImage: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: 215,
    objectFit: "cover",
    opacity: 0.78,
  },
  heroTopBar: {
    position: "absolute",
    top: 22,
    left: 28,
    right: 28,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  heroBottomOverlay: {
    position: "absolute",
    bottom: 14,
    left: 28,
    right: 28,
  },
  body: {
    paddingHorizontal: 28,
    paddingTop: 6,
    paddingBottom: 22,
  },
  sectionEyebrow: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    color: P.sage,
    letterSpacing: 1.2,
    marginBottom: 7,
    textTransform: "uppercase",
  },
});

const PdfQrMatrix = ({ seed, size = 54 }: { seed: string; size?: number }) => {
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
          fill: isFinder ? "#004d5e" : "#0a1a1f",
        });
      }
    }
  }

  return (
    <View style={{ backgroundColor: "#ffffff", padding: 4, borderRadius: 6 }}>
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
    <View style={{ backgroundColor: "#ffffff", paddingHorizontal: 5, paddingVertical: 3, borderRadius: 4 }}>
      <Svg width={totalW} height={18} viewBox={`0 0 ${totalW} 18`}>
        {bars.map((b, i) => (
          <Rect key={i} x={b.x} y={1} width={b.w} height={16} fill="#0a1a1f" />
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
          fill={P.sage}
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
      {/* BAND 1: Scenic Hero Header + Smooth Stepped Fade into #0c2422 */}
      <View style={styles.heroContainer}>
        {heroDataUri ? <Image src={heroDataUri} style={styles.heroImage} /> : null}
        {/* Stepped dark-teal fade bands (since react-pdf has no linear-gradient) */}
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(12,36,34,0.22)" }} />
        <View style={{ position: "absolute", top: 90, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(12,36,34,0.35)" }} />
        <View style={{ position: "absolute", top: 135, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(12,36,34,0.52)" }} />
        <View style={{ position: "absolute", top: 170, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(12,36,34,0.78)" }} />
        <View style={{ position: "absolute", top: 196, left: 0, right: 0, bottom: 0, backgroundColor: P.bg }} />

        {/* Top Brand + QR */}
        <View style={styles.heroTopBar}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Text style={{ fontSize: 16, fontFamily: "Helvetica-Bold", color: P.white }}>LetsLive</Text>
            <Text style={{ fontSize: 16, fontFamily: "Helvetica-Bold", color: P.gold }}> Tours</Text>
            <View
              style={{
                marginLeft: 8,
                paddingHorizontal: 6,
                paddingVertical: 2,
                borderRadius: 4,
                backgroundColor: "rgba(245,166,35,0.22)",
                borderWidth: 1,
                borderColor: "rgba(245,166,35,0.5)",
              }}
            >
              <Text style={{ fontSize: 6.5, fontFamily: "Helvetica-Bold", color: P.gold }}>
                TESTING PREVIEW VOUCHER
              </Text>
            </View>
          </View>
          <PdfQrMatrix seed={vm.qrSeed} size={48} />
        </View>

        {/* Bottom Hero Title Block */}
        <View style={styles.heroBottomOverlay}>
          <View
            style={{
              alignSelf: "flex-start",
              borderWidth: 1,
              borderColor: "rgba(255,255,255,0.3)",
              backgroundColor: "rgba(12,36,34,0.68)",
              paddingHorizontal: 9,
              paddingVertical: 3.5,
              borderRadius: 4,
              marginBottom: 8,
            }}
          >
            <Text style={{ fontSize: 7.5, fontFamily: "Helvetica-Bold", color: P.white, letterSpacing: 1 }}>
              {vm.badgeText}
            </Text>
          </View>
          <Text style={{ fontSize: 22, fontFamily: "Helvetica-Bold", color: P.white, lineHeight: 1.15 }}>
            {vm.headline}
          </Text>
          <Text style={{ fontSize: 9.5, color: "#cde5e2", marginTop: 4 }}>
            {vm.subtitle}
          </Text>
        </View>
      </View>

      <View style={styles.body}>
        {/* BAND 2: Large Mint Price + Right Stacked Meta Pills */}
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14, gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 26, fontFamily: "Helvetica-Bold", color: P.mint }}>
              {vm.priceText}
            </Text>
            <Text style={{ fontSize: 8, color: P.sage, marginTop: 2 }}>
              {vm.priceSubline}
            </Text>
          </View>

          <View style={{ gap: 5, minWidth: 155 }}>
            {vm.rightPills.map((pill, idx) => (
              <View
                key={idx}
                style={{
                  backgroundColor: P.card,
                  borderWidth: 1,
                  borderColor: P.border,
                  borderRadius: 6,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <Text style={{ fontSize: 7.5, color: P.muted }}>{pill.label}</Text>
                <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold", color: P.white }}>
                  {pill.value}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* BAND 3: 4-Column Quick Spec Strip */}
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 16 }}>
          {vm.specs4.map((spec, idx) => (
            <View
              key={idx}
              style={{
                flex: 1,
                backgroundColor: P.card,
                borderWidth: 1,
                borderColor: P.border,
                borderRadius: 8,
                paddingHorizontal: 10,
                paddingVertical: 8,
              }}
            >
              <Text style={{ fontSize: 7.2, color: P.muted, marginBottom: 3 }}>{spec.label}</Text>
              <Text style={{ fontSize: 9, fontFamily: "Helvetica-Bold", color: P.white, lineHeight: 1.3 }}>
                {spec.value}
              </Text>
            </View>
          ))}
        </View>

        {/* BAND 4: Primary Highlight Cards (2-column grid supporting 2 or 4+ cards) */}
        <View style={{ marginBottom: 14 }}>
          <Text style={styles.sectionEyebrow}>{vm.primarySectionTitle}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {vm.primaryCards.map((card, idx) => (
              <View
                key={idx}
                style={{
                  width: "48.8%",
                  backgroundColor: P.card,
                  borderWidth: 1,
                  borderColor: P.border,
                  borderRadius: 9,
                  padding: 10,
                }}
              >
                <Text style={{ fontSize: 6.8, fontFamily: "Helvetica-Bold", color: P.mint, letterSpacing: 0.6, marginBottom: 3 }}>
                  {card.eyebrow}
                </Text>
                <Text style={{ fontSize: 10, fontFamily: "Helvetica-Bold", color: P.white, lineHeight: 1.25 }}>
                  {card.title}
                </Text>
                <Text style={{ fontSize: 7.8, color: P.sage, marginTop: 2.5, lineHeight: 1.3 }}>
                  {card.subtitle}
                </Text>
                {card.stars ? <StarRow count={card.stars} /> : null}
              </View>
            ))}
          </View>
        </View>

        {/* BAND 5: Wrapped Pill Chips */}
        <View style={{ marginBottom: 16 }}>
          <Text style={styles.sectionEyebrow}>{vm.chipsSectionTitle}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {vm.chips.map((chip, idx) => (
              <View
                key={idx}
                style={{
                  backgroundColor: P.card,
                  borderWidth: 1,
                  borderColor: P.border,
                  borderRadius: 6,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                }}
              >
                <Text style={{ fontSize: 8, color: "#dff3f0" }}>{chip}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* BAND 6: 2-Column Bulleted Terms Card + Barcode */}
        <View>
          <Text style={styles.sectionEyebrow}>{vm.bulletsSectionTitle}</Text>
          <View
            style={{
              backgroundColor: P.cardDark,
              borderWidth: 1,
              borderColor: P.border,
              borderRadius: 10,
              padding: 13,
            }}
          >
            <View style={{ flexDirection: "row", gap: 16 }}>
              <View style={{ flex: 1, gap: 5 }}>
                {vm.bulletsLeft.map((item, idx) => (
                  <View key={idx} style={{ flexDirection: "row", alignItems: "flex-start", gap: 6 }}>
                    <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: P.mint, marginTop: 4 }} />
                    <Text style={{ flex: 1, fontSize: 8.2, color: "#cde5e2", lineHeight: 1.35 }}>{item}</Text>
                  </View>
                ))}
              </View>
              <View style={{ flex: 1, gap: 5 }}>
                {vm.bulletsRight.map((item, idx) => (
                  <View key={idx} style={{ flexDirection: "row", alignItems: "flex-start", gap: 6 }}>
                    <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: P.mint, marginTop: 4 }} />
                    <Text style={{ flex: 1, fontSize: 8.2, color: "#cde5e2", lineHeight: 1.35 }}>{item}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View
              style={{
                marginTop: 10,
                paddingTop: 9,
                borderTopWidth: 1,
                borderTopColor: P.border,
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Text style={{ fontSize: 7.5, color: P.sage }}>
                Issued by LetsLive Tours · Client Pass: letslivetours.com/{booking.shortCode}
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Text style={{ fontSize: 7.5, fontFamily: "Helvetica-Bold", color: P.white }}>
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
