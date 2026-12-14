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
  AdminTaxInvoiceData,
  COMPANY_BILLING_INFO,
  computeAdminTaxSummary,
} from "@/lib/taxInvoice";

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
  amberBg: "#fffbeb",
  amberLine: "#fde68a",
  amberInk: "#92400e",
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

function safePdfText(val?: string): string {
  if (!val) return "";
  return String(val)
    .replace(/→/g, "->")
    .replace(/₹/g, "Rs. ")
    .replace(/[—–]/g, "-");
}

function fmtDateSafe(d?: string): string {
  if (!d) return "-";
  try {
    const dt = new Date(d);
    if (isNaN(dt.getTime())) return safePdfText(d);
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    }).format(dt);
  } catch {
    return safePdfText(d);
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
  refPill: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    color: C.gn,
    backgroundColor: "#e6f4f7",
    paddingHorizontal: 7,
    paddingVertical: 2.5,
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
  excludedBox: {
    marginTop: 8,
    marginBottom: 8,
    padding: 8,
    backgroundColor: C.amberBg,
    borderWidth: 1,
    borderColor: C.amberLine,
    borderRadius: 4,
  },
  excludedHeader: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    color: C.amberInk,
    marginBottom: 3,
    textTransform: "uppercase",
  },
  excludedItem: {
    fontSize: 7.5,
    color: C.ink2,
    lineHeight: 1.35,
  },
  bottomGrid: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: C.line,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  bottomLeft: {
    width: "56%",
    padding: 10,
    borderRightWidth: 1,
    borderRightColor: C.line,
    gap: 6,
  },
  bottomRight: {
    width: "44%",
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

const AdminTaxInvoiceDocument = ({ invoice }: { invoice: AdminTaxInvoiceData }) => {
  const tax = computeAdminTaxSummary(invoice);

  return (
    <Document>
      <Page size="A4" style={s.page}>
        <View style={s.accentBar} />

        {/* Header */}
        <View style={s.headerRow}>
          <View style={{ width: "64%", flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
            <Image src={getLogoImg("logo.png")} style={{ width: 58, height: 50, objectFit: "contain" }} />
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
            {invoice.tripRef ? <Text style={s.refPill}>REF: {invoice.tripRef}</Text> : null}
          </View>
        </View>

        {/* Metadata */}
        <View style={s.metaGrid}>
          <View style={[s.metaHalf, s.metaHalfLeft]}>
            <View style={s.metaRow}>
              <Text style={s.metaLabel}>Invoice #</Text>
              <Text style={s.metaVal}>{invoice.invoiceNumber}</Text>
            </View>
            <View style={s.metaRow}>
              <Text style={s.metaLabel}>Invoice Date</Text>
              <Text style={s.metaVal}>{fmtDateSafe(invoice.invoiceDate)}</Text>
            </View>
            <View style={s.metaRow}>
              <Text style={s.metaLabel}>Terms</Text>
              <Text style={s.metaVal}>{safePdfText(invoice.terms)}</Text>
            </View>
            <View style={s.metaRow}>
              <Text style={s.metaLabel}>Due Date</Text>
              <Text style={s.metaVal}>{fmtDateSafe(invoice.dueDate)}</Text>
            </View>
          </View>
          <View style={s.metaHalf}>
            <View style={s.metaRow}>
              <Text style={s.metaLabel}>Place Of Supply</Text>
              <Text style={s.metaVal}>{safePdfText(invoice.placeOfSupply)}</Text>
            </View>
            <View style={s.metaRow}>
              <Text style={s.metaLabel}>Trip / Booking Ref</Text>
              <Text style={[s.metaVal, { color: C.gn }]}>{safePdfText(invoice.tripRef) || "-"}</Text>
            </View>
            {invoice.destination ? (
              <View style={s.metaRow}>
                <Text style={s.metaLabel}>Destination</Text>
                <Text style={s.metaVal}>{safePdfText(invoice.destination)}</Text>
              </View>
            ) : null}
            <View style={s.metaRow}>
              <Text style={s.metaLabel}>Tax Supply Type</Text>
              <Text style={s.metaVal}>
                {tax.isInterState ? "Inter-State (IGST)" : "Intra-State (CGST + SGST)"}
              </Text>
            </View>
          </View>
        </View>

        {/* Bill To */}
        <View style={s.billToBox}>
          <View style={{ maxWidth: "70%" }}>
            <Text style={{ fontSize: 7, color: C.ink3, textTransform: "uppercase" }}>Bill To</Text>
            <Text style={{ fontSize: 10.5, fontFamily: "Helvetica-Bold", marginTop: 2 }}>
              {safePdfText(invoice.customerName)}
            </Text>
            {(invoice.customerPhone || invoice.customerEmail) ? (
              <Text style={{ fontSize: 8, color: C.ink2, marginTop: 1 }}>
                {[invoice.customerPhone, invoice.customerEmail].filter(Boolean).join(" | ")}
              </Text>
            ) : null}
            {invoice.billingAddress ? (
              <Text style={{ fontSize: 8, color: C.ink3, marginTop: 1 }}>{safePdfText(invoice.billingAddress)}</Text>
            ) : null}
            {invoice.travelDatesLabel ? (
              <Text style={{ fontSize: 7.5, color: C.gn, marginTop: 2, fontFamily: "Helvetica-Bold" }}>
                Travel Dates: {safePdfText(invoice.travelDatesLabel)}
              </Text>
            ) : null}
          </View>
          {invoice.customerGstin ? (
            <View style={{ alignItems: "flex-end" }}>
              <Text style={{ fontSize: 7, color: C.ink3, textTransform: "uppercase" }}>Customer GSTIN</Text>
              <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold", marginTop: 2 }}>
                {invoice.customerGstin}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Line Items Table */}
        <View style={s.tableHeader}>
          <Text style={[s.thCell, { width: "5%", textAlign: "center" }]}>#</Text>
          <Text style={[s.thCell, { width: tax.isInterState ? "41%" : "32%" }]}>Description</Text>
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
          <Text style={[s.thCell, { width: "11%", textAlign: "right" }]}>Amount</Text>
        </View>

        {tax.lines.map((line) => (
          <View style={s.trRow} key={line.id} wrap={false}>
            <Text style={[s.tdCell, { width: "5%", textAlign: "center", color: C.ink3 }]}>{line.index}</Text>
            <View style={[s.tdCell, { width: tax.isInterState ? "41%" : "32%" }]}>
              <Text style={{ fontFamily: "Helvetica-Bold", color: C.ink, marginBottom: 2 }}>{safePdfText(line.title)}</Text>
              {line.specs.map((sp, i) => (
                <Text key={i} style={{ fontSize: 7.2, color: C.ink3, lineHeight: 1.3 }}>{safePdfText(sp)}</Text>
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
            <Text style={[s.tdCell, { width: "11%", textAlign: "right", fontFamily: "Helvetica-Bold" }]}>{fmtRs(line.lineTotal)}</Text>
          </View>
        ))}

        {/* Excluded Services / Expenses */}
        {(tax.excludedLines.length > 0 || (invoice.excludedNotes && invoice.excludedNotes.length > 0)) ? (
          <View style={s.excludedBox} wrap={false}>
            <Text style={s.excludedHeader}>Excluded / Not Included in Invoice Total</Text>
            {tax.excludedLines.map((ex) => (
              <Text key={ex.id} style={s.excludedItem}>
                - {safePdfText(ex.title)}{ex.excludedReason ? ` - ${safePdfText(ex.excludedReason)}` : " (Excluded)"}
                {ex.specs?.length ? ` (${safePdfText(ex.specs.join("; "))})` : ""}
              </Text>
            ))}
            {(invoice.excludedNotes || []).map((note, idx) => (
              <Text key={`exnote-${idx}`} style={s.excludedItem}>- {safePdfText(note)}</Text>
            ))}
          </View>
        ) : null}

        {/* Bottom Split */}
        <View style={s.bottomGrid} wrap={false}>
          <View style={s.bottomLeft}>
            <View>
              <Text style={{ fontSize: 7.5, color: C.ink3 }}>Total In Words</Text>
              <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-BoldOblique", marginTop: 2 }}>{tax.totalInWords}</Text>
            </View>
            {invoice.notes ? (
              <Text style={{ fontSize: 7.5, color: C.ink2, lineHeight: 1.3 }}>{safePdfText(invoice.notes)}</Text>
            ) : (
              <Text style={{ fontSize: 8, color: C.ink2 }}>Thanks for choosing {COMPANY_BILLING_INFO.legalName}.</Text>
            )}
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
                Sub Total {tax.hasInclusive ? "(Taxable Value)" : tax.hasExclusive ? "(Tax Exclusive)" : ""}
              </Text>
              <Text style={{ fontFamily: "Helvetica-Bold" }}>{fmtRs(tax.subTotal)}</Text>
            </View>

            {tax.isInterState
              ? tax.taxSlabs.map((slab) => (
                  <View style={s.totalRow} key={`igst-${slab.gstRate}`}>
                    <Text style={{ color: C.ink2 }}>IGST ({slab.igstRate}%)</Text>
                    <Text>{fmtRs(slab.igstAmount)}</Text>
                  </View>
                ))
              : tax.taxSlabs.map((slab) => (
                  <React.Fragment key={`cgst-${slab.gstRate}`}>
                    <View style={s.totalRow}>
                      <Text style={{ color: C.ink2 }}>CGST ({slab.cgstRate}%)</Text>
                      <Text>{fmtRs(slab.cgstAmount)}</Text>
                    </View>
                    <View style={s.totalRow}>
                      <Text style={{ color: C.ink2 }}>SGST ({slab.sgstRate}%)</Text>
                      <Text>{fmtRs(slab.sgstAmount)}</Text>
                    </View>
                  </React.Fragment>
                ))}

            {tax.tcsRate > 0 && tax.tcsAmount > 0 ? (
              <View style={s.totalRow}>
                <Text style={{ color: C.ink2 }}>TCS ({tax.tcsRate}%)</Text>
                <Text>{fmtRs(tax.tcsAmount)}</Text>
              </View>
            ) : null}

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
            {tax.excessPaid > 0 ? (
              <View style={s.totalRow}>
                <Text style={{ color: "#047857", fontFamily: "Helvetica-Bold" }}>Excess Paid / Credit</Text>
                <Text style={{ color: "#047857", fontFamily: "Helvetica-Bold" }}>Rs. {fmtRs(tax.excessPaid)}</Text>
              </View>
            ) : null}
          </View>
        </View>

        <Text style={s.footer}>
          {COMPANY_BILLING_INFO.legalName} | {COMPANY_BILLING_INFO.website} | Tax Invoice (GSTIN {COMPANY_BILLING_INFO.gstin})
        </Text>
      </Page>
    </Document>
  );
};

export async function generateTaxInvoicePdf(invoice: AdminTaxInvoiceData): Promise<void> {
  const blob = await pdf(<AdminTaxInvoiceDocument invoice={invoice} />).toBlob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${invoice.invoiceNumber || "INV"}_${invoice.tripRef || "LETSLIVE"}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
