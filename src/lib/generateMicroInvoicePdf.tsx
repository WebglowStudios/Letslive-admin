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
  computeMicroTaxSummary,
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

function fmtRs(val: number): string {
  return (Number(val) || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function fmtDateSafe(d?: string): string {
  if (!d) return "—";
  try {
    const dt = new Date(d);
    if (isNaN(dt.getTime())) return d;
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(dt);
  } catch {
    return d;
  }
}

const s = StyleSheet.create({
  page: {
    backgroundColor: C.white,
    fontFamily: "Helvetica",
    fontSize: 8.5,
    color: C.ink,
    padding: 28,
  },
  accentBar: {
    height: 4,
    backgroundColor: C.gn,
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  companyName: {
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
    color: C.gn,
    marginBottom: 3,
  },
  companyLine: {
    fontSize: 8,
    color: C.ink2,
    lineHeight: 1.35,
  },
  invoiceTitle: {
    fontSize: 20,
    fontFamily: "Helvetica-Bold",
    color: C.gn,
    textAlign: "right",
  },
  previewPill: {
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    color: "#92400e",
    backgroundColor: "#fef3c7",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 3,
    marginTop: 4,
    alignSelf: "flex-end",
  },
  metaGrid: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: C.line,
    backgroundColor: C.bg,
  },
  metaHalf: {
    width: "50%",
    padding: 8,
    gap: 3,
  },
  metaHalfLeft: {
    borderRightWidth: 1,
    borderRightColor: C.line,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  metaLabel: {
    color: C.ink3,
    fontSize: 8,
  },
  metaVal: {
    fontFamily: "Helvetica-Bold",
    color: C.ink,
    fontSize: 8,
  },
  billToBox: {
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: C.gn,
    color: C.white,
    paddingVertical: 6,
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
  },
  thCell: {
    paddingHorizontal: 4,
  },
  trRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
    paddingVertical: 6,
  },
  tdCell: {
    paddingHorizontal: 4,
    fontSize: 8,
  },
  bottomGrid: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  bottomLeft: {
    width: "58%",
    padding: 10,
    borderRightWidth: 1,
    borderRightColor: C.line,
    gap: 6,
  },
  bottomRight: {
    width: "42%",
    padding: 10,
    gap: 4,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 2,
  },
  grandRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 5,
    borderTopWidth: 1,
    borderTopColor: C.line,
    marginTop: 2,
  },
  balanceBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#f0fafa",
    padding: 6,
    borderRadius: 3,
    marginTop: 3,
  },
  footer: {
    marginTop: 14,
    textAlign: "center",
    fontSize: 7.5,
    color: C.ink3,
  },
});

const MicroInvoiceDocument = ({ booking }: { booking: MicroBookingRecord }) => {
  const tax = computeMicroTaxSummary(booking);

  return (
    <Document>
      <Page size="A4" style={s.page}>
        <View style={s.accentBar} />

        {/* Header */}
        <View style={s.headerRow}>
          <View style={{ width: "64%", flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
            <Image
              src={getLogoImg("logo.png")}
              style={{ width: 58, height: 50, objectFit: "contain" }}
            />
            <View style={{ flex: 1 }}>
              <Text style={s.companyName}>{COMPANY_BILLING_INFO.legalName}</Text>
              {COMPANY_BILLING_INFO.addressLines.map((line, i) => (
                <Text key={i} style={s.companyLine}>{line}</Text>
              ))}
              <Text style={[s.companyLine, { fontFamily: "Helvetica-Bold", marginTop: 2 }]}>
                GSTIN: {COMPANY_BILLING_INFO.gstin}
              </Text>
              <Text style={s.companyLine}>
                {COMPANY_BILLING_INFO.phone} | {COMPANY_BILLING_INFO.email} | {COMPANY_BILLING_INFO.website}
              </Text>
            </View>
          </View>
          <View style={{ width: "33%" }}>
            <Text style={s.invoiceTitle}>TAX INVOICE</Text>
            <Text style={s.previewPill}>TEST PREVIEW · {booking.id}</Text>
          </View>
        </View>

        {/* Metadata */}
        <View style={s.metaGrid}>
          <View style={[s.metaHalf, s.metaHalfLeft]}>
            <View style={s.metaRow}>
              <Text style={s.metaLabel}>Invoice #</Text>
              <Text style={s.metaVal}>{tax.invoiceNumber}</Text>
            </View>
            <View style={s.metaRow}>
              <Text style={s.metaLabel}>Invoice Date</Text>
              <Text style={s.metaVal}>{fmtDateSafe(tax.invoiceDate)}</Text>
            </View>
            <View style={s.metaRow}>
              <Text style={s.metaLabel}>Terms</Text>
              <Text style={s.metaVal}>{tax.terms}</Text>
            </View>
            <View style={s.metaRow}>
              <Text style={s.metaLabel}>Due Date</Text>
              <Text style={s.metaVal}>{fmtDateSafe(tax.dueDate)}</Text>
            </View>
          </View>
          <View style={s.metaHalf}>
            <View style={s.metaRow}>
              <Text style={s.metaLabel}>Place Of Supply</Text>
              <Text style={s.metaVal}>{tax.placeOfSupply}</Text>
            </View>
            <View style={s.metaRow}>
              <Text style={s.metaLabel}>Trip / Booking Ref</Text>
              <Text style={[s.metaVal, { color: C.gn }]}>{tax.tripPnr}</Text>
            </View>
            <View style={s.metaRow}>
              <Text style={s.metaLabel}>Tax Supply Type</Text>
              <Text style={s.metaVal}>{tax.isInterState ? "Inter-State (IGST)" : "Intra-State (CGST + SGST)"}</Text>
            </View>
          </View>
        </View>

        {/* Bill To */}
        <View style={s.billToBox}>
          <View>
            <Text style={{ fontSize: 7, color: C.ink3, textTransform: "uppercase" }}>Bill To</Text>
            <Text style={{ fontSize: 10.5, fontFamily: "Helvetica-Bold", marginTop: 2 }}>{booking.guestName}</Text>
            <Text style={{ fontSize: 8, color: C.ink2, marginTop: 1 }}>
              {booking.guestPhone}{booking.guestEmail ? ` | ${booking.guestEmail}` : ""}
            </Text>
            {booking.billingAddress ? (
              <Text style={{ fontSize: 8, color: C.ink3, marginTop: 1 }}>{booking.billingAddress}</Text>
            ) : null}
          </View>
          {booking.customerGstin ? (
            <View style={{ alignItems: "flex-end" }}>
              <Text style={{ fontSize: 7, color: C.ink3, textTransform: "uppercase" }}>Customer GSTIN</Text>
              <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold", marginTop: 2 }}>{booking.customerGstin}</Text>
            </View>
          ) : null}
        </View>

        {/* Line Items Table */}
        <View style={s.tableHeader}>
          <Text style={[s.thCell, { width: "5%", textAlign: "center" }]}>#</Text>
          <Text style={[s.thCell, { width: tax.isInterState ? "41%" : "33%" }]}>Description</Text>
          <Text style={[s.thCell, { width: "10%", textAlign: "center" }]}>HSN/SAC</Text>
          <Text style={[s.thCell, { width: "9%", textAlign: "right" }]}>Qty</Text>
          <Text style={[s.thCell, { width: "11%", textAlign: "right" }]}>Rate</Text>
          {tax.isInterState ? (
            <>
              <Text style={[s.thCell, { width: "6%", textAlign: "center" }]}>IGST%</Text>
              <Text style={[s.thCell, { width: "7%", textAlign: "right" }]}>IGST</Text>
            </>
          ) : (
            <>
              <Text style={[s.thCell, { width: "5%", textAlign: "center" }]}>CG%</Text>
              <Text style={[s.thCell, { width: "6%", textAlign: "right" }]}>CGST</Text>
              <Text style={[s.thCell, { width: "5%", textAlign: "center" }]}>SG%</Text>
              <Text style={[s.thCell, { width: "6%", textAlign: "right" }]}>SGST</Text>
            </>
          )}
          <Text style={[s.thCell, { width: "10%", textAlign: "right" }]}>Amount</Text>
        </View>

        {tax.lines.map((line) => (
          <View style={s.trRow} key={line.service.id} wrap={false}>
            <Text style={[s.tdCell, { width: "5%", textAlign: "center", color: C.ink3 }]}>{line.index}</Text>
            <View style={[s.tdCell, { width: tax.isInterState ? "41%" : "33%" }]}>
              <Text style={{ fontFamily: "Helvetica-Bold", color: C.ink, marginBottom: 2 }}>{line.service.title}</Text>
              {line.specs.map((sp, i) => (
                <Text key={i} style={{ fontSize: 7.2, color: C.ink3, lineHeight: 1.3 }}>{sp}</Text>
              ))}
            </View>
            <Text style={[s.tdCell, { width: "10%", textAlign: "center", color: C.ink2 }]}>{line.hsnSac}</Text>
            <Text style={[s.tdCell, { width: "9%", textAlign: "right", color: C.ink2 }]}>
              {line.qty.toFixed(2)}{"\n"}{line.qtyUnit}
            </Text>
            <Text style={[s.tdCell, { width: "11%", textAlign: "right", color: C.ink2 }]}>{fmtRs(line.rate)}</Text>
            {tax.isInterState ? (
              <>
                <Text style={[s.tdCell, { width: "6%", textAlign: "center" }]}>{line.igstRate > 0 ? `${line.igstRate}%` : "-"}</Text>
                <Text style={[s.tdCell, { width: "7%", textAlign: "right" }]}>{line.igstAmount > 0 ? fmtRs(line.igstAmount) : "-"}</Text>
              </>
            ) : (
              <>
                <Text style={[s.tdCell, { width: "5%", textAlign: "center" }]}>{line.cgstRate > 0 ? `${line.cgstRate}%` : "-"}</Text>
                <Text style={[s.tdCell, { width: "6%", textAlign: "right" }]}>{line.cgstAmount > 0 ? fmtRs(line.cgstAmount) : "-"}</Text>
                <Text style={[s.tdCell, { width: "5%", textAlign: "center" }]}>{line.sgstRate > 0 ? `${line.sgstRate}%` : "-"}</Text>
                <Text style={[s.tdCell, { width: "6%", textAlign: "right" }]}>{line.sgstAmount > 0 ? fmtRs(line.sgstAmount) : "-"}</Text>
              </>
            )}
            <Text style={[s.tdCell, { width: "10%", textAlign: "right", fontFamily: "Helvetica-Bold" }]}>{fmtRs(line.lineTotal)}</Text>
          </View>
        ))}

        {/* Bottom Split */}
        <View style={s.bottomGrid} wrap={false}>
          <View style={s.bottomLeft}>
            <View>
              <Text style={{ fontSize: 7.5, color: C.ink3 }}>Total In Words</Text>
              <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-BoldOblique", marginTop: 2 }}>{tax.totalInWords}</Text>
            </View>
            <Text style={{ fontSize: 8, color: C.ink2 }}>Thanks for your business.</Text>
            <View style={{ backgroundColor: C.bg, padding: 6, borderRadius: 3 }}>
              <Text style={{ fontSize: 7.5, fontFamily: "Helvetica-Bold", color: C.gn, marginBottom: 2 }}>
                BANK DETAILS
              </Text>
              <Text style={{ fontSize: 7.5, color: C.ink2, lineHeight: 1.35 }}>
                Name - {COMPANY_BILLING_INFO.bank.accountName}{"\n"}
                Account Number - {COMPANY_BILLING_INFO.bank.accountNumber} ({COMPANY_BILLING_INFO.bank.accountType}){"\n"}
                Customer ID - {COMPANY_BILLING_INFO.bank.customerId} | IFSC - {COMPANY_BILLING_INFO.bank.ifsc}{"\n"}
                Bank - {COMPANY_BILLING_INFO.bank.bankName} | Branch - {COMPANY_BILLING_INFO.bank.branch}
              </Text>
            </View>
          </View>

          <View style={s.bottomRight}>
            <View style={s.totalRow}>
              <Text style={{ color: C.ink2 }}>
                Sub Total {tax.hasInclusive ? "(Tax Inclusive)" : tax.hasExclusive ? "(Tax Exclusive)" : ""}
              </Text>
              <Text style={{ fontFamily: "Helvetica-Bold" }}>{fmtRs(tax.subTotal)}</Text>
            </View>

            {tax.isInterState ? (
              tax.totalIgst > 0 && (
                <View style={s.totalRow}>
                  <Text style={{ color: C.ink2 }}>IGST ({tax.igstSummaryRate}%)</Text>
                  <Text>{fmtRs(tax.totalIgst)}</Text>
                </View>
              )
            ) : (
              <>
                {tax.totalCgst > 0 && (
                  <View style={s.totalRow}>
                    <Text style={{ color: C.ink2 }}>CGST ({tax.cgstSummaryRate}%)</Text>
                    <Text>{fmtRs(tax.totalCgst)}</Text>
                  </View>
                )}
                {tax.totalSgst > 0 && (
                  <View style={s.totalRow}>
                    <Text style={{ color: C.ink2 }}>SGST ({tax.sgstSummaryRate}%)</Text>
                    <Text>{fmtRs(tax.totalSgst)}</Text>
                  </View>
                )}
              </>
            )}

            <View style={s.grandRow}>
              <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 10 }}>Total</Text>
              <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 10 }}>Rs. {fmtRs(tax.grandTotal)}</Text>
            </View>

            <View style={s.totalRow}>
              <Text style={{ color: "#047857" }}>Payment Made</Text>
              <Text style={{ color: "#047857", fontFamily: "Helvetica-Bold" }}>(-) {fmtRs(tax.paymentMade)}</Text>
            </View>

            <View style={s.balanceBox}>
              <Text style={{ fontFamily: "Helvetica-Bold", color: C.gn }}>Balance Due</Text>
              <Text style={{ fontFamily: "Helvetica-Bold", color: C.gn }}>Rs. {fmtRs(tax.balanceDue)}</Text>
            </View>
          </View>
        </View>

        <Text style={s.footer}>
          {COMPANY_BILLING_INFO.legalName} | {COMPANY_BILLING_INFO.website} | Tax Invoice Preview (GSTIN {COMPANY_BILLING_INFO.gstin})
        </Text>
      </Page>
    </Document>
  );
};

export async function generateMicroInvoicePdf(booking: MicroBookingRecord): Promise<void> {
  const tax = computeMicroTaxSummary(booking);
  const blob = await pdf(<MicroInvoiceDocument booking={booking} />).toBlob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${tax.invoiceNumber}_${booking.id}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
