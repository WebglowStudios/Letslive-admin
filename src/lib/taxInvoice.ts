import {
  COMPANY_BILLING_INFO,
  INDIAN_STATES,
  numberToIndianRupeesWords,
} from "@/components/micro-bookings/mockData";

export { COMPANY_BILLING_INFO, INDIAN_STATES, numberToIndianRupeesWords };

export type AdminTaxMode = "inclusive" | "exclusive" | "none";

export type AdminInvoiceItemMode =
  | "consolidated"
  | "category"
  | "individual_hotels"
  | "fully_itemized";

export type AdminTaxLineCategory =
  | "package"
  | "flight"
  | "train"
  | "bus"
  | "ferry"
  | "hotel"
  | "transfer"
  | "activity"
  | "visa"
  | "insurance"
  | "misc"
  | "custom";

export interface AdminTaxLineItem {
  id: string;
  category: AdminTaxLineCategory;
  title: string;
  specs: string[];
  hsnSac: string;
  qty: number;
  qtyUnit: string;
  sellingAmount: number;
  gstRate: number; // 0 | 5 | 12 | 18
  taxMode: AdminTaxMode;
  excluded?: boolean;
  excludedReason?: string;
}

export interface AdminTaxInvoiceData {
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  terms: string;
  placeOfSupply: string;
  tripRef: string;
  destination: string;
  travelDatesLabel?: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  billingAddress?: string;
  customerGstin?: string;
  tcsRate?: number; // 0 | 5 | 20 (optional TCS for overseas tour packages)
  itemDisplayMode?: AdminInvoiceItemMode;
  combineTransport?: boolean; // when true, merges flight/train/bus/ferry into one combined Transport row
  targetBilledAmount?: number; // reference Booking / Ops billed total for reconciliation warnings
  paymentMade: number;
  lines: AdminTaxLineItem[];
  excludedNotes: string[];
  notes?: string;
}

export interface ComputedAdminTaxLine extends AdminTaxLineItem {
  index: number;
  rate: number;
  baseAmount: number;
  cgstRate: number;
  cgstAmount: number;
  sgstRate: number;
  sgstAmount: number;
  igstRate: number;
  igstAmount: number;
  lineTotal: number;
}

export interface TaxSlabBreakdown {
  gstRate: number;
  cgstRate: number;
  cgstAmount: number;
  sgstRate: number;
  sgstAmount: number;
  igstRate: number;
  igstAmount: number;
}

export interface ComputedAdminTaxSummary {
  isInterState: boolean;
  lines: ComputedAdminTaxLine[];
  excludedLines: AdminTaxLineItem[];
  taxSlabs: TaxSlabBreakdown[];
  subTotal: number;
  totalCgst: number;
  totalSgst: number;
  totalIgst: number;
  tcsRate: number;
  tcsAmount: number;
  grandTotal: number;
  paymentMade: number;
  balanceDue: number;
  excessPaid: number;
  hasExclusive: boolean;
  hasInclusive: boolean;
  totalInWords: string;
}

export const CATEGORY_HSN_SAC_DEFAULTS: Record<
  AdminTaxLineCategory,
  { code: string; unit: string; gstRate: number; taxMode: AdminTaxMode; label: string }
> = {
  package: { code: "998552", unit: "Pax", gstRate: 5, taxMode: "inclusive", label: "Tour Package" },
  flight: { code: "996451", unit: "Pax", gstRate: 0, taxMode: "none", label: "Flight Tickets" },
  train: { code: "996421", unit: "Pax", gstRate: 0, taxMode: "none", label: "Train Tickets" },
  bus: { code: "996412", unit: "Pax", gstRate: 5, taxMode: "inclusive", label: "Intercity Bus" },
  ferry: { code: "996415", unit: "Pax", gstRate: 5, taxMode: "inclusive", label: "Ferry / Cruise" },
  hotel: { code: "996311", unit: "Night", gstRate: 12, taxMode: "inclusive", label: "Hotel / Stay" },
  transfer: { code: "998559", unit: "Vehicle", gstRate: 18, taxMode: "inclusive", label: "Transfers / Cab" },
  activity: { code: "998555", unit: "Pax", gstRate: 5, taxMode: "inclusive", label: "Sightseeing & Activities" },
  visa: { code: "998555", unit: "Pax", gstRate: 18, taxMode: "inclusive", label: "Visa Service" },
  insurance: { code: "997131", unit: "Pax", gstRate: 18, taxMode: "inclusive", label: "Travel Insurance" },
  misc: { code: "998555", unit: "Item", gstRate: 18, taxMode: "inclusive", label: "Misc Expense" },
  custom: { code: "998555", unit: "Item", gstRate: 5, taxMode: "inclusive", label: "Custom Service" },
};

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

function formatShortDate(d?: string | Date): string {
  if (!d) return "";
  try {
    const dt = new Date(d);
    if (isNaN(dt.getTime())) return String(d);
    return dt.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    });
  } catch {
    return String(d);
  }
}

/** Formats flight leg details with explicit From, To, Flight Number, and PNR labels for Tax Invoice descriptions. */
function formatFlightInvoiceSpec(opts: {
  from?: string;
  to?: string;
  airline?: string;
  flightNumber?: string;
  pnr?: string;
  date?: string | Date;
}): string {
  const from = String(opts.from || "").trim();
  const to = String(opts.to || "").trim();
  const airline = String(opts.airline || "").trim();
  const flightNumber = String(opts.flightNumber || "").trim();
  const pnr = String(opts.pnr || "").trim();
  const dateLabel = opts.date ? formatShortDate(opts.date) : "";

  return [
    from ? `From: ${from}` : "",
    to ? `To: ${to}` : "",
    flightNumber
      ? `Flight No: ${flightNumber}${airline ? ` (${airline})` : ""}`
      : airline
      ? `Airline: ${airline}`
      : "",
    pnr ? `PNR: ${pnr}` : "",
    dateLabel,
  ]
    .filter(Boolean)
    .join(" | ");
}

export function computeAdminTaxSummary(data: AdminTaxInvoiceData): ComputedAdminTaxSummary {
  const placeOfSupply = data.placeOfSupply || COMPANY_BILLING_INFO.defaultPlaceOfSupply;
  const isInterState = !placeOfSupply.includes(`(${COMPANY_BILLING_INFO.homeStateCode})`);

  const activeItems = (data.lines || []).filter((l) => !l.excluded);
  const excludedLines = (data.lines || []).filter((l) => Boolean(l.excluded));

  const lines: ComputedAdminTaxLine[] = activeItems.map((item, idx) => {
    const def = CATEGORY_HSN_SAC_DEFAULTS[item.category || "custom"] || CATEGORY_HSN_SAC_DEFAULTS.custom;
    const hsnSac = item.hsnSac ?? def.code;
    const qtyUnit = item.qtyUnit ?? def.unit;
    const qty = Math.max(1, Number(item.qty) || 1);
    const gstRate = item.gstRate !== undefined ? Number(item.gstRate) : def.gstRate;
    const taxMode: AdminTaxMode = gstRate <= 0 ? "none" : item.taxMode ?? def.taxMode;

    const enteredSelling = Number(item.sellingAmount) || 0;
    let baseAmount = enteredSelling;
    let totalTax = 0;
    let lineTotal = enteredSelling;

    if (taxMode === "inclusive" && gstRate > 0) {
      baseAmount = round2(enteredSelling / (1 + gstRate / 100));
      totalTax = round2(enteredSelling - baseAmount);
      lineTotal = round2(enteredSelling);
    } else if (taxMode === "exclusive" && gstRate > 0) {
      baseAmount = round2(enteredSelling);
      totalTax = round2((enteredSelling * gstRate) / 100);
      lineTotal = round2(baseAmount + totalTax);
    }

    const cgstRate = !isInterState && gstRate > 0 ? gstRate / 2 : 0;
    const sgstRate = !isInterState && gstRate > 0 ? gstRate / 2 : 0;
    const igstRate = isInterState && gstRate > 0 ? gstRate : 0;

    const cgstAmount = !isInterState && totalTax > 0 ? round2(totalTax / 2) : 0;
    const sgstAmount = !isInterState && totalTax > 0 ? round2(totalTax - cgstAmount) : 0;
    const igstAmount = isInterState && totalTax > 0 ? round2(totalTax) : 0;

    const rate = qty > 0 ? round2(baseAmount / qty) : baseAmount;

    return {
      ...item,
      index: idx + 1,
      hsnSac,
      qty,
      qtyUnit,
      gstRate,
      taxMode,
      rate,
      baseAmount,
      cgstRate,
      cgstAmount,
      sgstRate,
      sgstAmount,
      igstRate,
      igstAmount,
      lineTotal,
    };
  });

  const subTotal = round2(lines.reduce((s, l) => s + l.baseAmount, 0));
  const totalCgst = round2(lines.reduce((s, l) => s + l.cgstAmount, 0));
  const totalSgst = round2(lines.reduce((s, l) => s + l.sgstAmount, 0));
  const totalIgst = round2(lines.reduce((s, l) => s + l.igstAmount, 0));
  const preTcsTotal = round2(lines.reduce((s, l) => s + l.lineTotal, 0));

  const tcsRate = Math.max(0, Number(data.tcsRate) || 0);
  const tcsAmount = tcsRate > 0 ? round2((preTcsTotal * tcsRate) / 100) : 0;
  const grandTotal = round2(preTcsTotal + tcsAmount);
  const paymentMade = round2(Math.max(0, Number(data.paymentMade) || 0));
  const balanceDue = round2(Math.max(0, grandTotal - paymentMade));
  const excessPaid = round2(Math.max(0, paymentMade - grandTotal));

  const hasExclusive = lines.some((l) => l.taxMode === "exclusive");
  const hasInclusive = lines.some((l) => l.taxMode === "inclusive");

  const slabMap = new Map<number, TaxSlabBreakdown>();
  for (const l of lines) {
    if (l.gstRate <= 0 || (l.cgstAmount === 0 && l.sgstAmount === 0 && l.igstAmount === 0)) continue;
    const existing = slabMap.get(l.gstRate);
    if (existing) {
      existing.cgstAmount = round2(existing.cgstAmount + l.cgstAmount);
      existing.sgstAmount = round2(existing.sgstAmount + l.sgstAmount);
      existing.igstAmount = round2(existing.igstAmount + l.igstAmount);
    } else {
      slabMap.set(l.gstRate, {
        gstRate: l.gstRate,
        cgstRate: l.cgstRate,
        cgstAmount: l.cgstAmount,
        sgstRate: l.sgstRate,
        sgstAmount: l.sgstAmount,
        igstRate: l.igstRate,
        igstAmount: l.igstAmount,
      });
    }
  }
  const taxSlabs = Array.from(slabMap.values()).sort((a, b) => a.gstRate - b.gstRate);

  return {
    isInterState,
    lines,
    excludedLines,
    taxSlabs,
    subTotal,
    totalCgst,
    totalSgst,
    totalIgst,
    tcsRate,
    tcsAmount,
    grandTotal,
    paymentMade,
    balanceDue,
    excessPaid,
    hasExclusive,
    hasInclusive,
    totalInWords: numberToIndianRupeesWords(grandTotal),
  };
}

function getUnitMultiplier(priceUnit?: string, paxCount = 1): number {
  const unit = (priceUnit || "person").toLowerCase();
  if (unit === "couple") return Math.max(1, Math.ceil(paxCount / 2));
  if (unit === "group" || unit === "family") return 1;
  return Math.max(1, paxCount);
}

function defaultInvoiceNumber(refId: string): string {
  const digits = (refId || "").replace(/[^0-9]/g, "").slice(-5);
  return digits ? `INV-${digits}` : `INV-${new Date().getFullYear()}`;
}

export interface BuildOperationInvoiceInput {
  op: any;
  transports: any[];
  accommodations: any[];
  activities: any[];
  customerPayments: any[];
}

const TRANSPORT_LINE_CATEGORIES = new Set<AdminTaxLineCategory>(["flight", "train", "bus", "ferry"]);

export function combineTransportInvoiceLines(lines: AdminTaxLineItem[], defaultPax = 1): AdminTaxLineItem[] {
  const activeTransport = lines.filter((l) => !l.excluded && TRANSPORT_LINE_CATEGORIES.has(l.category));
  if (activeTransport.length <= 1 && activeTransport[0]?.id === "line-transport-combined") {
    return lines;
  }
  if (activeTransport.length === 0) return lines;

  const totalSelling = round2(activeTransport.reduce((s, l) => s + (Number(l.sellingAmount) || 0), 0));
  const modeLabels = Array.from(
    new Set(
      activeTransport.map((l) =>
        l.category === "flight"
          ? "Flights"
          : l.category === "train"
          ? "Trains"
          : l.category === "bus"
          ? "Bus"
          : "Ferry"
      )
    )
  );
  const combinedSpecs: string[] = [];
  activeTransport.forEach((l) => {
    const detail = (l.specs || []).slice(0, 3).join("; ");
    combinedSpecs.push(detail ? `${l.title}: ${detail}` : l.title);
  });

  const hasTaxableCarrier = activeTransport.some(
    (l) => (l.category === "bus" || l.category === "ferry") && (Number(l.sellingAmount) || 0) > 0
  );
  const firstIdx = lines.findIndex((l) => !l.excluded && TRANSPORT_LINE_CATEGORIES.has(l.category));
  const remaining = lines.filter((l) => l.excluded || !TRANSPORT_LINE_CATEGORIES.has(l.category));

  const combinedRow: AdminTaxLineItem = {
    id: "line-transport-combined",
    category: "transfer",
    title: `Transport Services (${modeLabels.join(" · ")})`,
    specs: combinedSpecs,
    hsnSac: CATEGORY_HSN_SAC_DEFAULTS.transfer.code,
    qty: Math.max(1, defaultPax || activeTransport[0]?.qty || 1),
    qtyUnit: "Pax",
    sellingAmount: totalSelling,
    gstRate: totalSelling > 0 && hasTaxableCarrier ? 5 : 0,
    taxMode: totalSelling > 0 && hasTaxableCarrier ? "inclusive" : "none",
    excluded: false,
  };

  const insertAt = Math.min(Math.max(0, firstIdx), remaining.length);
  return [...remaining.slice(0, insertAt), combinedRow, ...remaining.slice(insertAt)];
}

function pickFiniteNonNegative(...candidates: unknown[]): number {
  for (const c of candidates) {
    if (c === undefined || c === null || c === "") continue;
    const n = Number(c);
    if (Number.isFinite(n) && n >= 0) return n;
  }
  return 0;
}

function reconcileInvoiceLines(params: {
  rawLines: AdminTaxLineItem[];
  targetTotalBilled: number;
  pkgName?: string;
  destination?: string;
  travelDatesLabel?: string;
  pax: number;
  mode: AdminInvoiceItemMode;
  baseLineId?: string;
}): AdminTaxLineItem[] {
  const { rawLines, targetTotalBilled, pkgName, destination, travelDatesLabel, pax, mode, baseLineId = "line-package-base" } = params;
  const excludedOnly = rawLines.filter((l) => Boolean(l.excluded));
  const includedOnly = rawLines.filter((l) => !l.excluded);
  const pkgTitle = pkgName ? `Tour Package — ${pkgName}` : `Complete Tour Package (${destination || "Trip"})`;

  if (mode === "consolidated") {
    const summarySpecs: string[] = [
      travelDatesLabel ? `Travel Dates: ${travelDatesLabel} | Travellers: ${pax} Pax` : `Travellers: ${pax} Pax`,
    ];
    includedOnly.forEach((il) => {
      const detail = (il.specs || []).slice(0, 2).join("; ");
      summarySpecs.push(detail ? `${il.title}: ${detail}` : il.title);
    });
    return [
      {
        id: baseLineId,
        category: "package",
        title: pkgTitle,
        specs: summarySpecs,
        hsnSac: CATEGORY_HSN_SAC_DEFAULTS.package.code,
        qty: pax,
        qtyUnit: "Pax",
        sellingAmount: targetTotalBilled,
        gstRate: 5,
        taxMode: targetTotalBilled > 0 ? "inclusive" : "none",
      },
      ...excludedOnly,
    ];
  }

  const preserveZeroHotels = mode === "individual_hotels" || mode === "fully_itemized";
  const allocatedSum = includedOnly.reduce((s, l) => s + (Number(l.sellingAmount) || 0), 0);
  const unallocated = round2(targetTotalBilled - allocatedSum);

  if (unallocated > 0.5) {
    const keepLine = (l: AdminTaxLineItem) =>
      Boolean(l.excluded) ||
      (Number(l.sellingAmount) || 0) > 0 ||
      (preserveZeroHotels && (l.category === "hotel" || mode === "fully_itemized"));

    const collapsed = includedOnly.filter((l) => !keepLine(l));
    const bundledSpecs: string[] = [];
    collapsed.forEach((zl) => {
      const detail = (zl.specs || []).slice(0, 3).join("; ");
      bundledSpecs.push(detail ? `${zl.title}: ${detail}` : zl.title);
    });

    const kept = rawLines.filter(keepLine);
    return [
      {
        id: baseLineId,
        category: "package",
        title: pkgTitle,
        specs: [
          travelDatesLabel ? `Travel Dates: ${travelDatesLabel} | Travellers: ${pax} Pax` : `Travellers: ${pax} Pax`,
          ...bundledSpecs,
        ].filter(Boolean),
        hsnSac: CATEGORY_HSN_SAC_DEFAULTS.package.code,
        qty: pax,
        qtyUnit: "Pax",
        sellingAmount: unallocated,
        gstRate: 5,
        taxMode: "inclusive",
      },
      ...kept,
    ];
  }

  if (includedOnly.length === 0) {
    return [
      ...excludedOnly,
      {
        id: baseLineId,
        category: "package",
        title: pkgTitle,
        specs: [`${pax} Pax`],
        hsnSac: CATEGORY_HSN_SAC_DEFAULTS.package.code,
        qty: pax,
        qtyUnit: "Pax",
        sellingAmount: targetTotalBilled,
        gstRate: 5,
        taxMode: targetTotalBilled > 0 ? "inclusive" : "none",
      },
    ];
  }

  return rawLines;
}

export function buildTaxInvoiceFromOperation(
  {
    op,
    transports,
    accommodations,
    activities,
    customerPayments,
  }: BuildOperationInvoiceInput,
  mode: AdminInvoiceItemMode = "category"
): AdminTaxInvoiceData {
  const bkg = op?.booking || (op?.bookings && op.bookings[0]) || null;
  const pkg = bkg?.package || op?.package || null;
  const leadCust =
    (op?.customers && op.customers.length > 0 && op.customers[0]?.name?.trim() ? op.customers[0] : null) ||
    op?.customer ||
    null;

  const pax = Math.max(
    1,
    op?.customers && op.customers.length > 0
      ? op.customers.reduce((s: number, c: any) => s + (Number(c.pax) || 0), 0)
      : Number(leadCust?.pax) || 1
  );
  const priceUnit = op?.priceUnit || pkg?.priceUnit || "person";
  const mult = getUnitMultiplier(priceUnit, pax);

  const getPaidVal = (p: any) => {
    if (p?.financeStatus === "pending_approval" || p?.financeStatus === "rejected") return 0;
    return p.paidAmount !== undefined && p.paidAmount !== null && p.paidAmount > 0
      ? Number(p.paidAmount)
      : p.status === "paid"
      ? Number(p.amount) || 0
      : 0;
  };

  const bookingsTotalSum = Array.isArray(op?.bookings) && op.bookings.length > 0
    ? op.bookings.reduce((s: number, b: any) => s + (Number(b?.totalAmount) || 0), 0)
    : Number(bkg?.totalAmount) || 0;
  const bookingsPaidSum = Array.isArray(op?.bookings) && op.bookings.length > 0
    ? op.bookings.reduce((s: number, b: any) => s + (Number(b?.paidAmount) || 0), 0)
    : Number(bkg?.paidAmount) || 0;

  const totalBilledFromPayments = (customerPayments || []).reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const totalPaidFromPayments = (customerPayments || []).reduce((s, p) => s + getPaidVal(p), 0);
  const targetTotalBilled =
    totalBilledFromPayments > 0
      ? totalBilledFromPayments
      : pickFiniteNonNegative(op?.effectiveSelling, op?.sellingPrice, bookingsTotalSum);
  const totalPaid =
    customerPayments && customerPayments.length > 0
      ? totalPaidFromPayments
      : pickFiniteNonNegative(op?.totalReceived, bookingsPaidSum);

  const refId = op?.operationId || bkg?.bookingId || "";
  const todayIso = new Date().toISOString().slice(0, 10);
  const startFmt = formatShortDate(op?.travelDates?.start || bkg?.travelDate);
  const endFmt = formatShortDate(op?.travelDates?.end || bkg?.returnDate);
  const travelDatesLabel = startFmt && endFmt && endFmt !== startFmt ? `${startFmt} → ${endFmt}` : startFmt;

  const lines: AdminTaxLineItem[] = [];

function resolveMicroDetailsSelling(item: any, fallbackPriceUnit: string, paxCount: number): number {
  const unitVal = Number(item?.details?.unitSellingPrice);
  if (Number.isFinite(unitVal) && unitVal > 0) {
    const itemUnit = String(item?.details?.priceUnit || fallbackPriceUnit || "person");
    const itemMult = getUnitMultiplier(itemUnit, paxCount);
    return Math.round(unitVal * itemMult);
  }
  const detSelling = Number(item?.details?.sellingPrice);
  return Number.isFinite(detSelling) && detSelling > 0 ? Math.round(detSelling) : 0;
}

function resolveSplitFlightAmounts(
  flightTransports: any[],
  flightAmount: number,
  priceUnit: string,
  pax: number
): number[] {
  if (flightTransports.length === 0) return [];
  if (flightTransports.length === 1) {
    const direct = Math.max(0, Number(flightTransports[0]?.sellingPrice) || 0);
    const det = resolveMicroDetailsSelling(flightTransports[0], priceUnit, pax);
    return [direct > 0 ? direct : det > 0 ? det : flightAmount];
  }

  const directPrices = flightTransports.map((t) => Math.max(0, Number(t?.sellingPrice) || 0));
  const detailPrices = flightTransports.map((t) => resolveMicroDetailsSelling(t, priceUnit, pax));
  const directPositiveCount = directPrices.filter((v) => v > 0).length;
  const directMax = Math.max(...directPrices, 0);
  const detailPositiveCount = detailPrices.filter((v) => v > 0).length;
  const detailSum = detailPrices.reduce((s, v) => s + v, 0);

  // If direct prices are missing or collapsed into a single card while per-flight details prices exist, prefer details
  const directIsCollapsed =
    directPositiveCount === 0 ||
    (directPositiveCount === 1 && flightAmount > 0 && directMax >= flightAmount - 1);
  if (directIsCollapsed && detailPositiveCount > 1 && (flightAmount <= 0 || Math.abs(detailSum - flightAmount) <= pax + 1)) {
    return detailPrices;
  }

  const resolved = directPrices.map((d, i) => (d > 0 ? d : detailPrices[i]));
  const resolvedSum = resolved.reduce((s, v) => s + v, 0);
  const zeroIndices = resolved.map((v, i) => (v <= 0 ? i : -1)).filter((i) => i !== -1);

  if (zeroIndices.length > 0 && flightAmount > resolvedSum + 0.5) {
    const remainder = Math.round(flightAmount - resolvedSum);
    const share = Math.floor(remainder / zeroIndices.length);
    let leftover = remainder - share * zeroIndices.length;
    zeroIndices.forEach((zIdx) => {
      resolved[zIdx] = share + (leftover > 0 ? 1 : 0);
      if (leftover > 0) leftover -= 1;
    });
  }

  return resolved;
}

  // 1. Flights / Trains / Intercity Buses / Ferries
  const flightTransports = (transports || []).filter((t) => t.type === "flight");
  const trainTransports = (transports || []).filter((t) => t.type === "train");
  const busTransports = (transports || []).filter((t) => t.type === "bus");
  const ferryTransports = (transports || []).filter((t) => t.type === "ferry" || t.type === "cruise");
  const roadTransports = (transports || []).filter(
    (t) => t.type !== "flight" && t.type !== "train" && t.type !== "bus" && t.type !== "ferry" && t.type !== "cruise"
  );

  const isTrainMilestone = (p: any) => (p.milestone || "").toLowerCase().includes("train");
  const isBusMilestone = (p: any) => (p.milestone || "").toLowerCase().includes("bus");
  const isFerryMilestone = (p: any) => (p.milestone || "").toLowerCase().includes("ferry") || (p.milestone || "").toLowerCase().includes("cruise");
  const flightPaymentBilled = (customerPayments || [])
    .filter((p) => {
      const m = (p.milestone || "").toLowerCase();
      if (isTrainMilestone(p) || isBusMilestone(p) || isFerryMilestone(p)) return false;
      return p.category === "flight" || ((!p.category || p.category === "all") && m.includes("flight"));
    })
    .reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const flightItemsSelling = flightTransports.reduce((s, t) => {
    const direct = Math.max(0, Number(t.sellingPrice) || 0);
    return s + (direct > 0 ? direct : resolveMicroDetailsSelling(t, priceUnit, pax));
  }, 0);
  const pkgFlightTotal =
    (op?.customPricing?.flightPrice !== undefined && (flightTransports.length > 0 || trainTransports.length === 0)
      ? Number(op.customPricing.flightPrice)
      : (Number(pkg?.flightPrice) || 0)) *
    (priceUnit === "group" ? 1 : mult);
  const isFlightManualOverride = Boolean(op?.customPricing?.flightManualOverride);
  const flightAmount = isFlightManualOverride && (flightTransports.length > 0 || trainTransports.length === 0)
    ? pkgFlightTotal
    : flightPaymentBilled > 0
      ? Math.max(pkgFlightTotal, flightPaymentBilled)
      : (pkgFlightTotal > 0 ? pkgFlightTotal : flightItemsSelling);

  const itemizeFlights =
    mode === "fully_itemized" ||
    (mode !== "consolidated" &&
      (op?.operationCategory === "micro" || (flightTransports.length > 1 && flightItemsSelling > 0)));

  if (itemizeFlights) {
    const perFlightAmounts = resolveSplitFlightAmounts(flightTransports, flightAmount, priceUnit, pax);
    flightTransports.forEach((t: any, idx: number) => {
      const legs = Array.isArray(t.legs) ? t.legs : [];
      const specs = legs
        .map((leg: any) =>
          formatFlightInvoiceSpec({
            from: leg.from,
            to: leg.to,
            airline: leg.airline || t.airline,
            flightNumber: leg.flightNumber || t.flightNumber,
            pnr: leg.pnr || t.pnr || t.referenceCode,
            date: leg.date || t.serviceDate,
          })
        )
        .filter(Boolean);
      if (specs.length === 0) {
        const fallbackSpec = formatFlightInvoiceSpec({
          airline: t.airline || (!t.flightNumber ? t.title : ""),
          flightNumber: t.flightNumber,
          pnr: t.pnr || t.referenceCode,
          date: t.serviceDate,
        });
        if (fallbackSpec) specs.push(fallbackSpec);
      }
      const amt = perFlightAmounts[idx] ?? 0;
      lines.push({
        id: `line-flight-${t._id || idx}`,
        category: "flight",
        title:
          flightTransports.length > 1
            ? `Flight ${idx + 1} — ${t.title || "Airfare / Ticket"}`
            : (t.title ? `Airfare — ${t.title}` : "Airfare / Flight Tickets"),
        specs: specs.length > 0 ? specs : ["Flight ticket as per booking"],
        hsnSac: CATEGORY_HSN_SAC_DEFAULTS.flight.code,
        qty: pax,
        qtyUnit: "Pax",
        sellingAmount: amt,
        gstRate: 0,
        taxMode: "none",
      });
    });
    if (flightTransports.length === 0 && (flightAmount > 0 || pkg?.flightsIncluded === false || pkg?.flights?.length > 0)) {
      const specs = Array.isArray(pkg?.flights)
        ? pkg.flights
            .map((f: any) =>
              formatFlightInvoiceSpec({
                from: f.from,
                to: f.to,
                airline: f.airline,
                flightNumber: f.flightNumber || f.flightNo,
                pnr: f.pnr,
                date: f.date,
              })
            )
            .filter(Boolean)
        : [];
      lines.push({
        id: "line-flights",
        category: "flight",
        title: "Airfare / Flight Tickets",
        specs: specs.length > 0 ? specs : ["Flight sectors as per itinerary"],
        hsnSac: CATEGORY_HSN_SAC_DEFAULTS.flight.code,
        qty: pax,
        qtyUnit: "Pax",
        sellingAmount: flightAmount,
        gstRate: 0,
        taxMode: "none",
        excluded: pkg?.flightsIncluded === false && flightAmount === 0,
        excludedReason: pkg?.flightsIncluded === false && flightAmount === 0 ? "Airfare not included in package (booked directly)" : undefined,
      });
    }
  } else if (flightTransports.length > 0 || flightAmount > 0 || pkg?.flights?.length > 0) {
    const specs: string[] = [];
    flightTransports.forEach((t) => {
      const legs = Array.isArray(t.legs) ? t.legs : [];
      if (legs.length > 0) {
        legs.forEach((leg: any) => {
          const line = formatFlightInvoiceSpec({
            from: leg.from,
            to: leg.to,
            airline: leg.airline || t.airline,
            flightNumber: leg.flightNumber || t.flightNumber,
            pnr: leg.pnr || t.pnr || t.referenceCode,
            date: leg.date || t.serviceDate,
          });
          if (line) specs.push(line);
        });
      } else {
        const line = formatFlightInvoiceSpec({
          airline: t.airline || (!t.flightNumber ? t.title : ""),
          flightNumber: t.flightNumber,
          pnr: t.pnr || t.referenceCode,
          date: t.serviceDate,
        });
        if (line) specs.push(line);
      }
    });
    if (specs.length === 0 && Array.isArray(pkg?.flights)) {
      pkg.flights.forEach((f: any) => {
        const line = formatFlightInvoiceSpec({
          from: f.from,
          to: f.to,
          airline: f.airline,
          flightNumber: f.flightNumber || f.flightNo,
          pnr: f.pnr,
          date: f.date,
        });
        if (line) specs.push(line);
      });
    }
    lines.push({
      id: "line-flights",
      category: "flight",
      title: "Airfare / Flight Tickets",
      specs: specs.length > 0 ? specs : ["Flight sectors as per booking itinerary"],
      hsnSac: CATEGORY_HSN_SAC_DEFAULTS.flight.code,
      qty: pax,
      qtyUnit: "Pax",
      sellingAmount: flightAmount,
      gstRate: 0,
      taxMode: "none",
      excluded: pkg?.flightsIncluded === false && flightAmount === 0,
      excludedReason: pkg?.flightsIncluded === false && flightAmount === 0 ? "Airfare not included in package (booked directly)" : undefined,
    });
  } else if (pkg?.flightsIncluded === false) {
    lines.push({
      id: "line-flights-excluded",
      category: "flight",
      title: "Airfare / Flight Tickets",
      specs: ["Domestic / International flights not included in this package"],
      hsnSac: CATEGORY_HSN_SAC_DEFAULTS.flight.code,
      qty: pax,
      qtyUnit: "Pax",
      sellingAmount: 0,
      gstRate: 0,
      taxMode: "none",
      excluded: true,
      excludedReason: "Excluded — Payable separately by client",
    });
  }

  if (trainTransports.length > 0) {
    const trainPaymentBilled = (customerPayments || [])
      .filter((p) => isTrainMilestone(p) || (p.category === "flight" && flightTransports.length === 0 && !isBusMilestone(p) && !isFerryMilestone(p)))
      .reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const trainItemsSelling = trainTransports.reduce((s, t) => s + (Number(t.sellingPrice) || 0), 0);
    const pkgTrainTotal =
      (flightTransports.length === 0 && op?.customPricing?.flightPrice !== undefined
        ? Number(op.customPricing.flightPrice)
        : (pkg?.trainsIncluded ? Number(pkg?.trainPrice) || 0 : 0)) *
      (priceUnit === "group" ? 1 : mult);
    const trainAmount = isFlightManualOverride && flightTransports.length === 0
      ? pkgTrainTotal
      : trainPaymentBilled > 0
        ? Math.max(pkgTrainTotal, trainPaymentBilled)
        : (pkgTrainTotal > 0 ? pkgTrainTotal : trainItemsSelling);
    const specs = trainTransports.flatMap((t) =>
      (t.legs || []).map((leg: any) =>
        [leg.from && leg.to ? `${leg.from} → ${leg.to}` : t.title, leg.airline || t.airline, leg.pnr || t.pnr ? `PNR: ${leg.pnr || t.pnr}` : "", leg.date ? formatShortDate(leg.date) : ""]
          .filter(Boolean)
          .join(" | ")
      )
    );
    lines.push({
      id: "line-trains",
      category: "train",
      title: "Rail / Train Journey",
      specs,
      hsnSac: CATEGORY_HSN_SAC_DEFAULTS.train.code,
      qty: pax,
      qtyUnit: "Pax",
      sellingAmount: trainAmount,
      gstRate: 0,
      taxMode: "none",
    });
  }

  if (busTransports.length > 0) {
    const busAmount = busTransports.reduce((s, t) => s + (Number(t.sellingPrice) || 0), 0);
    const specs = busTransports.flatMap((t) =>
      (t.legs || []).map((leg: any) =>
        [leg.from && leg.to ? `${leg.from} → ${leg.to}` : t.title, leg.vehicleType, leg.pnr || t.pnr ? `Ref: ${leg.pnr || t.pnr}` : "", leg.date ? formatShortDate(leg.date) : ""]
          .filter(Boolean)
          .join(" | ")
      )
    );
    lines.push({
      id: "line-buses",
      category: "bus",
      title: "Intercity Bus / Coach",
      specs,
      hsnSac: CATEGORY_HSN_SAC_DEFAULTS.bus.code,
      qty: pax,
      qtyUnit: "Pax",
      sellingAmount: busAmount,
      gstRate: 5,
      taxMode: busAmount > 0 ? "inclusive" : "none",
    });
  }

  if (ferryTransports.length > 0) {
    if (mode === "fully_itemized") {
      ferryTransports.forEach((t: any, idx: number) => {
        const amt = Number(t.sellingPrice) || 0;
        const specs = (t.legs || []).map((leg: any) =>
          [leg.from && leg.to ? `${leg.from} → ${leg.to}` : t.title, leg.airline || t.airline || leg.vehicleType, leg.pnr || t.pnr ? `PNR/Ref: ${leg.pnr || t.pnr}` : "", leg.date ? formatShortDate(leg.date) : ""]
            .filter(Boolean)
            .join(" | ")
        ).filter(Boolean);
        lines.push({
          id: `line-ferry-${t._id || idx}`,
          category: "ferry",
          title: t.title || `Ferry / Cruise #${idx + 1}`,
          specs: specs.length > 0 ? specs : ["Ferry / Cruise tickets as per itinerary"],
          hsnSac: CATEGORY_HSN_SAC_DEFAULTS.ferry.code,
          qty: pax,
          qtyUnit: "Pax",
          sellingAmount: amt,
          gstRate: amt > 0 ? 5 : 0,
          taxMode: amt > 0 ? "inclusive" : "none",
        });
      });
    } else {
      const ferryAmount = ferryTransports.reduce((s, t) => s + (Number(t.sellingPrice) || 0), 0);
      const specs = ferryTransports.flatMap((t) =>
        (t.legs || []).map((leg: any) =>
          [leg.from && leg.to ? `${leg.from} → ${leg.to}` : t.title, leg.airline || t.airline || leg.vehicleType, leg.pnr || t.pnr ? `PNR/Ref: ${leg.pnr || t.pnr}` : "", leg.date ? formatShortDate(leg.date) : ""]
            .filter(Boolean)
            .join(" | ")
        )
      );
      lines.push({
        id: "line-ferries",
        category: "ferry",
        title: "Ferry / Cruise Tickets",
        specs: specs.length > 0 ? specs : ["Ferry / Cruise transfers as per itinerary"],
        hsnSac: CATEGORY_HSN_SAC_DEFAULTS.ferry.code,
        qty: pax,
        qtyUnit: "Pax",
        sellingAmount: ferryAmount,
        gstRate: ferryAmount > 0 ? 5 : 0,
        taxMode: ferryAmount > 0 ? "inclusive" : "none",
      });
    }
  }

  // 2. Hotels & Accommodation (respects pkg.mergeHotelAndActivity when Hotels + Activities are combined)
  const getActCategory = (a: any) => String(a?.serviceCategory || a?.details?.microServiceType || "activity").toLowerCase();
  const sightseeingActivities = (activities || []).filter((a) => !["visa", "insurance", "other"].includes(getActCategory(a)));
  const visaActivities = (activities || []).filter((a) => getActCategory(a) === "visa");
  const insuranceActivities = (activities || []).filter((a) => getActCategory(a) === "insurance");
  const otherAgencyActivities = (activities || []).filter((a) => getActCategory(a) === "other");

  const actSelling = sightseeingActivities.reduce((s, a) => {
    const transferSelling = (a.transfers || []).reduce((ts: number, tr: any) => ts + (tr.hasPricing ? Number(tr.sellingPrice) || 0 : 0), 0);
    return s + (Number(a.sellingPrice) || 0) + transferSelling;
  }, 0);
  const roadSelling = roadTransports.reduce((s, t) => s + (Number(t.sellingPrice) || 0), 0);

  const hotelItemsSelling = (accommodations || []).reduce((s, a) => s + (Number(a.sellingPrice) || 0), 0);
  const hotelPaymentBilled = (customerPayments || [])
    .filter((p) => p.category === "hotel" || (p.milestone || "").toLowerCase().includes("hotel"))
    .reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const totalHotelUpgrades = Array.isArray(op?.bookings) && op.bookings.length > 0
    ? op.bookings.reduce((s: number, b: any) => s + (Number(b.hotelUpgradeTotal) || 0), 0)
    : Number(bkg?.hotelUpgradeTotal) || 0;
  const pkgHotelTotal =
    (op?.customPricing?.hotelPrice !== undefined ? Number(op.customPricing.hotelPrice) : Number(pkg?.hotelPrice) || 0) *
      (priceUnit === "group" ? 1 : mult) +
    totalHotelUpgrades;
  const hotelAmount = hotelItemsSelling > 0 ? hotelItemsSelling : Math.max(pkgHotelTotal, hotelPaymentBilled);
  const isMergedHotelLandPkg = Boolean(pkg?.mergeHotelAndActivity && hotelItemsSelling === 0 && actSelling + roadSelling === 0);

  const buildActivitySpecRows = (): string[] => {
    const out: string[] = [];
    sightseeingActivities.slice(0, 6).forEach((a: any, i: number) => {
      if (a.title) out.push(`${a.tripDay || `Day ${i + 1}`}: ${a.title}`);
    });
    if (sightseeingActivities.length > 6) {
      out.push(`+ ${sightseeingActivities.length - 6} more itinerary day(s) & sightseeing`);
    }
    roadTransports.forEach((t: any) => {
      const legsTxt = (t.legs || []).map((l: any) => [l.from, l.to].filter(Boolean).join(" → ")).filter(Boolean).join(", ");
      if (t.title || legsTxt) out.push(`Transfer: ${t.title || legsTxt}`);
    });
    return out;
  };

  const showIndividualHotels = mode === "individual_hotels" || mode === "fully_itemized";
  if (showIndividualHotels && ((accommodations && accommodations.length > 0) || (pkg?.stays && pkg.stays.length > 0))) {
    if (accommodations && accommodations.length > 0) {
      accommodations.forEach((a: any, idx: number) => {
        const nights = Math.max(1, Number(a.nights) || 1);
        const amt = Number(a.sellingPrice) || (idx === 0 && hotelItemsSelling === 0 ? hotelAmount : 0);
        const specs = [
          a.area ? `Location: ${a.area}` : "",
          a.roomCategory ? `${a.rooms > 1 ? `${a.rooms}x ` : ""}${a.roomCategory}` : "",
          a.mealPlan ? `Meal: ${a.mealPlan}` : "",
          a.checkIn ? `${formatShortDate(a.checkIn)} → ${formatShortDate(a.checkOut)}` : "",
        ].filter(Boolean);
        lines.push({
          id: `line-hotel-${a._id || idx}`,
          category: "hotel",
          title: `Hotel — ${a.name || `Stay #${idx + 1}`}`,
          specs: specs.length > 0 ? specs : [`${nights} Night(s) stay`],
          hsnSac: CATEGORY_HSN_SAC_DEFAULTS.hotel.code,
          qty: nights,
          qtyUnit: "Night",
          sellingAmount: amt,
          gstRate: amt > 0 ? 5 : 0,
          taxMode: amt > 0 ? "inclusive" : "none",
        });
      });
    } else if (Array.isArray(pkg?.stays)) {
      pkg.stays.forEach((st: any, idx: number) => {
        const nights = Math.max(1, Number(st.nights) || 1);
        const amt = idx === 0 ? hotelAmount : 0;
        const specs = [st.stayLocation, st.roomType, st.mealPlan].filter(Boolean);
        lines.push({
          id: `line-stay-${idx}`,
          category: "hotel",
          title: `Hotel — ${st.hotelName || st.name || `Stay #${idx + 1}`}`,
          specs: specs.length > 0 ? specs : [`${nights} Night(s) stay`],
          hsnSac: CATEGORY_HSN_SAC_DEFAULTS.hotel.code,
          qty: nights,
          qtyUnit: "Night",
          sellingAmount: amt,
          gstRate: amt > 0 ? 5 : 0,
          taxMode: amt > 0 ? "inclusive" : "none",
        });
      });
    }
  } else if ((accommodations && accommodations.length > 0) || hotelAmount > 0 || (pkg?.stays && pkg.stays.length > 0)) {
    const specs: string[] = [];
    let totalNights = 0;
    if (accommodations && accommodations.length > 0) {
      accommodations.forEach((a: any) => {
        const nights = Number(a.nights) || 0;
        totalNights += nights;
        const row = [
          a.name || "Hotel Stay",
          a.area ? `(${a.area})` : "",
          a.roomCategory ? `${a.rooms > 1 ? `${a.rooms}x ` : ""}${a.roomCategory}` : "",
          a.mealPlan || "",
          a.checkIn ? `${formatShortDate(a.checkIn)} → ${formatShortDate(a.checkOut)}` : "",
        ]
          .filter(Boolean)
          .join(" · ");
        if (row) specs.push(row);
      });
    } else if (Array.isArray(pkg?.stays)) {
      pkg.stays.forEach((st: any) => {
        totalNights += Number(st.nights) || 0;
        const row = [st.hotelName || st.name, st.stayLocation, st.roomType, st.nights ? `${st.nights}N` : ""].filter(Boolean).join(" · ");
        if (row) specs.push(row);
      });
    }
    if (isMergedHotelLandPkg) {
      const mergedActSpecs = buildActivitySpecRows();
      if (mergedActSpecs.length > 0) specs.push(...mergedActSpecs);
    }
    lines.push({
      id: "line-hotels",
      category: "hotel",
      title: isMergedHotelLandPkg ? "Hotels, Activities & Ground Transport" : "Hotel & Accommodation Stays",
      specs: specs.length > 0 ? specs : ["Hotel accommodation as per itinerary"],
      hsnSac: CATEGORY_HSN_SAC_DEFAULTS.hotel.code,
      qty: Math.max(1, totalNights || 1),
      qtyUnit: "Night",
      sellingAmount: hotelAmount,
      gstRate: hotelAmount > 0 ? 5 : 0,
      taxMode: hotelAmount > 0 ? "inclusive" : "none",
    });
  }

  // 3. Sightseeing, Activities & Ground Transfers (exclude micro visa/insurance/other concierge rows handled in sections 4-6)
  const pkgLandRaw =
    op?.customPricing?.landPrice !== undefined
      ? Number(op.customPricing.landPrice)
      : Number(pkg?.landCost) || Number(pkg?.activityAndTransportPrice) || (Number(pkg?.activityPrice) || 0) + (Number(pkg?.transferPrice) || 0);
  const pkgLandTotal = pkgLandRaw * (priceUnit === "group" ? 1 : mult);
  const landPaymentBilled = (customerPayments || [])
    .filter((p) => p.category === "land" || (p.milestone || "").toLowerCase().includes("land"))
    .reduce((s, p) => s + (Number(p.amount) || 0), 0);
  let landAmount = isMergedHotelLandPkg
    ? 0
    : actSelling + roadSelling > 0
      ? actSelling + roadSelling
      : Math.max(pkgLandTotal, landPaymentBilled);

  // Guard against double-counting when package stays + flights already fill or exceed targetTotalBilled
  // and a stale landPrice / partial "Land" payment milestone would push total over targetTotalBilled
  if (!isMergedHotelLandPkg && actSelling + roadSelling === 0 && landAmount > 0 && targetTotalBilled > 0) {
    const usedByTransportAndHotel = lines
      .filter((l) => !l.excluded)
      .reduce((s, l) => s + (Number(l.sellingAmount) || 0), 0);
    if (usedByTransportAndHotel + landAmount > targetTotalBilled + 0.5) {
      const remainingBeforeLand = Math.max(0, round2(targetTotalBilled - usedByTransportAndHotel));
      if (hotelAmount > 0 && remainingBeforeLand < landAmount) {
        landAmount = remainingBeforeLand;
      }
    }
  }

  if (mode === "fully_itemized" && (sightseeingActivities.length > 0 || roadTransports.length > 0)) {
    roadTransports.forEach((t: any, idx: number) => {
      const amt = Number(t.sellingPrice) || 0;
      const legsTxt = (t.legs || []).map((l: any) => [l.from, l.to].filter(Boolean).join(" → ")).filter(Boolean);
      lines.push({
        id: `line-road-${t._id || idx}`,
        category: "transfer",
        title: `Transfer — ${t.title || `Ground Transport #${idx + 1}`}`,
        specs: legsTxt.length > 0 ? legsTxt : ["Private / SIC transfer"],
        hsnSac: CATEGORY_HSN_SAC_DEFAULTS.transfer.code,
        qty: 1,
        qtyUnit: "Vehicle",
        sellingAmount: amt,
        gstRate: amt > 0 ? 5 : 0,
        taxMode: amt > 0 ? "inclusive" : "none",
      });
    });
    sightseeingActivities.forEach((a: any, idx: number) => {
      const transferSelling = (a.transfers || []).reduce((ts: number, tr: any) => ts + (tr.hasPricing ? Number(tr.sellingPrice) || 0 : 0), 0);
      const amt = (Number(a.sellingPrice) || 0) + transferSelling;
      lines.push({
        id: `line-act-${a._id || idx}`,
        category: "activity",
        title: `${a.tripDay ? `${a.tripDay}: ` : ""}${a.title || `Itinerary Activity #${idx + 1}`}`,
        specs: [a.location, a.notes].filter(Boolean),
        hsnSac: CATEGORY_HSN_SAC_DEFAULTS.activity.code,
        qty: pax,
        qtyUnit: "Pax",
        sellingAmount: amt,
        gstRate: amt > 0 ? 5 : 0,
        taxMode: amt > 0 ? "inclusive" : "none",
      });
    });
  } else if (!isMergedHotelLandPkg || showIndividualHotels) {
    const actSpecs = buildActivitySpecRows();

    if (landAmount > 0 || (actSpecs.length > 0 && !isMergedHotelLandPkg)) {
      lines.push({
        id: "line-land-activities",
        category: "activity",
        title: "Ground Transfers, Sightseeing & Activities",
        specs:
          actSpecs.length > 0
            ? actSpecs
            : ["Private / SIC transfers and sightseeing as per itinerary"],
        hsnSac: CATEGORY_HSN_SAC_DEFAULTS.activity.code,
        qty: pax,
        qtyUnit: "Pax",
        sellingAmount: landAmount,
        gstRate: landAmount > 0 ? 5 : 0,
        taxMode: landAmount > 0 ? "inclusive" : "none",
      });
    }
  }

  // 4. Visa
  const visaItemsSelling = visaActivities.reduce((s, a) => s + (Number(a.sellingPrice) || 0), 0);
  const visaPaymentBilled = (customerPayments || [])
    .filter((p) => p.category === "visa" || (p.milestone || "").toLowerCase().includes("visa"))
    .reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const pkgVisaTotal =
    (op?.customPricing?.visaPrice !== undefined ? Number(op.customPricing.visaPrice) : Number(pkg?.visaPrice) || 0) *
    (priceUnit === "group" ? 1 : mult);
  const usedBeforeVisa = lines
    .filter((l) => !l.excluded)
    .reduce((s, l) => s + (Number(l.sellingAmount) || 0), 0);
  const remainingForVisa = targetTotalBilled > 0 ? Math.max(0, round2(targetTotalBilled - usedBeforeVisa)) : Infinity;
  const fallbackOpsVisaCost =
    pkg?.visaIncluded !== false &&
    pkgVisaTotal === 0 &&
    visaPaymentBilled === 0 &&
    Number(op?.visaCost) > 0 &&
    Number(op?.visaCost) <= remainingForVisa
      ? Number(op.visaCost)
      : 0;
  const visaAmount = visaItemsSelling > 0 ? visaItemsSelling : Math.max(pkgVisaTotal, visaPaymentBilled, fallbackOpsVisaCost);

  if (visaAmount > 0) {
    const visaSpecs = visaActivities.length > 0
      ? visaActivities.map((va: any) => [va.details?.country, va.details?.visaType, va.details?.entryType, va.details?.processingTime].filter(Boolean).join(" · ") || va.title)
      : [`For ${pax} traveller(s)`, op?.visaPaymentStatus ? `Status: ${String(op.visaPaymentStatus).toUpperCase()}` : ""].filter(Boolean);
    lines.push({
      id: "line-visa",
      category: "visa",
      title: visaActivities[0]?.title || "Visa Processing & Assistance",
      specs: visaSpecs,
      hsnSac: CATEGORY_HSN_SAC_DEFAULTS.visa.code,
      qty: pax,
      qtyUnit: "Pax",
      sellingAmount: visaAmount,
      gstRate: 18,
      taxMode: "inclusive",
    });
  } else if (pkg?.isInternational && pkg?.visaIncluded === false) {
    lines.push({
      id: "line-visa-excluded",
      category: "visa",
      title: "Visa Charges",
      specs: ["Visa fee & embassy charges excluded from package"],
      hsnSac: CATEGORY_HSN_SAC_DEFAULTS.visa.code,
      qty: pax,
      qtyUnit: "Pax",
      sellingAmount: 0,
      gstRate: 0,
      taxMode: "none",
      excluded: true,
      excludedReason: "Excluded — Client / Separate billing",
    });
  }

  // 5. Travel Insurance (only bill to customer if explicitly sold/quoted/paid — NEVER leak internal vendor op.insuranceCost when excluded)
  const insItemsSelling = insuranceActivities.reduce((s, a) => s + (Number(a.sellingPrice) || 0), 0);
  const insPaymentBilled = (customerPayments || [])
    .filter((p) => p.category === "insurance" || (p.milestone || "").toLowerCase().includes("insurance"))
    .reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const customInsPrice =
    op?.customPricing?.insurancePrice !== undefined
      ? Number(op.customPricing.insurancePrice) || 0
      : 0;
  const insAmount = insItemsSelling > 0
    ? insItemsSelling
    : Math.max(customInsPrice, insPaymentBilled);
  if (insAmount > 0) {
    const insSpecs = insuranceActivities.length > 0
      ? insuranceActivities.map((ia: any) => [ia.details?.insurer, ia.details?.planName, ia.details?.coverageAmount, ia.details?.region].filter(Boolean).join(" · ") || ia.title)
      : [`Coverage for ${pax} traveller(s)`];
    lines.push({
      id: "line-insurance",
      category: "insurance",
      title: insuranceActivities[0]?.title || "Travel & Medical Insurance",
      specs: insSpecs,
      hsnSac: CATEGORY_HSN_SAC_DEFAULTS.insurance.code,
      qty: pax,
      qtyUnit: "Pax",
      sellingAmount: insAmount,
      gstRate: 18,
      taxMode: "inclusive",
    });
  } else if (pkg?.isInternational) {
    lines.push({
      id: "line-insurance-excluded",
      category: "insurance",
      title: "Travel Insurance",
      specs: ["Personal overseas travel & medical insurance"],
      hsnSac: CATEGORY_HSN_SAC_DEFAULTS.insurance.code,
      qty: pax,
      qtyUnit: "Pax",
      sellingAmount: 0,
      gstRate: 0,
      taxMode: "none",
      excluded: true,
      excludedReason: "Excluded unless added separately",
    });
  }

  // 5b. Other Third-Party Agency Services (Forex / eSIM / Passport / Lounge / Attestation)
  otherAgencyActivities.forEach((oa: any, idx: number) => {
    const amt = Number(oa.sellingPrice) || 0;
    const oaSpecs = [oa.details?.serviceCategoryLabel, oa.details?.provider, oa.details?.validity, oa.details?.fulfilmentMode].filter(Boolean);
    lines.push({
      id: `line-agency-${oa._id || idx}`,
      category: "misc",
      title: oa.title || "Travel Agency Service",
      specs: oaSpecs.length > 0 ? oaSpecs : ["Ancillary agency facilitation"],
      hsnSac: oa.hsnSac || CATEGORY_HSN_SAC_DEFAULTS.misc.code,
      qty: Number(oa.qty) || pax,
      qtyUnit: oa.qtyUnit || "Pax",
      sellingAmount: amt,
      gstRate: typeof oa.gstRate === "number" ? oa.gstRate : (amt > 0 ? 18 : 0),
      taxMode: oa.taxMode || (amt > 0 ? "inclusive" : "none"),
    });
  });

  // 6. Miscellaneous Charges / Expenses
  (op?.miscCharges || []).forEach((mc: any, idx: number) => {
    const amt = Number(mc.amount) || 0;
    if (mc.label || amt > 0) {
      lines.push({
        id: `line-misc-${idx}`,
        category: "misc",
        title: mc.label || `Additional Expense #${idx + 1}`,
        specs: [mc.isVendorCost ? "Additional service charge" : "Client add-on charge"],
        hsnSac: CATEGORY_HSN_SAC_DEFAULTS.misc.code,
        qty: 1,
        qtyUnit: "Item",
        sellingAmount: amt,
        gstRate: 18,
        taxMode: amt > 0 ? "inclusive" : "none",
      });
    }
  });

  // 7. Reconcile package selling price according to selected itemDisplayMode
  const finalLines = reconcileInvoiceLines({
    rawLines: lines,
    targetTotalBilled,
    pkgName: pkg?.name,
    destination: op?.destination || "",
    travelDatesLabel,
    pax,
    mode,
    baseLineId: "line-package-base",
  });

  const pkgExclusions: string[] = Array.isArray(pkg?.exclusions)
    ? pkg.exclusions.map((e: any) => String(e || "").trim()).filter(Boolean)
    : [];

  return {
    invoiceNumber: defaultInvoiceNumber(refId),
    invoiceDate: todayIso,
    dueDate: todayIso,
    terms: "Due on Receipt",
    placeOfSupply: COMPANY_BILLING_INFO.defaultPlaceOfSupply,
    tripRef: refId,
    destination: op?.destination || "",
    travelDatesLabel,
    customerName: leadCust?.name || "Valued Customer",
    customerPhone: leadCust?.phone || "",
    customerEmail: leadCust?.email || "",
    billingAddress: "",
    customerGstin: "",
    tcsRate: 0,
    itemDisplayMode: mode,
    targetBilledAmount: targetTotalBilled,
    paymentMade: totalPaid,
    lines: finalLines,
    excludedNotes: pkgExclusions,
  };
}

export function mergeTaxInvoiceData(
  draft: AdminTaxInvoiceData,
  saved?: Partial<AdminTaxInvoiceData> | null
): AdminTaxInvoiceData {
  if (!saved || typeof saved !== "object") return draft;

  let mergedLines =
    Array.isArray(saved.lines) && saved.lines.length > 0 ? saved.lines : draft.lines;

  // Upgrade previously saved stale flight lines when a single flight held the entire sum or consolidated flight line
  // while live operation transports now have separate positive prices per flight
  if (Array.isArray(saved.lines) && saved.lines.length > 0 && !saved.combineTransport) {
    const savedFlightLines = saved.lines.filter((l) => !l.excluded && l.category === "flight");
    const draftFlightLines = draft.lines.filter((l) => !l.excluded && l.category === "flight");
    const savedHasCollapsedFlights =
      (savedFlightLines.length === 1 && savedFlightLines[0]?.id === "line-flights" && draftFlightLines.length > 1) ||
      (savedFlightLines.length > 1 && savedFlightLines.some((l) => (Number(l.sellingAmount) || 0) <= 0));
    const draftHasAllPositiveFlights =
      draftFlightLines.length > 1 && draftFlightLines.every((l) => (Number(l.sellingAmount) || 0) > 0);
    if (savedHasCollapsedFlights && draftHasAllPositiveFlights) {
      const firstFlightIdx = saved.lines.findIndex((l) => !l.excluded && l.category === "flight");
      const nonFlightLines = saved.lines.filter((l) => l.excluded || l.category !== "flight");
      const insertAt = firstFlightIdx >= 0 ? Math.min(firstFlightIdx, nonFlightLines.length) : 0;
      mergedLines = [
        ...nonFlightLines.slice(0, insertAt),
        ...draftFlightLines,
        ...nonFlightLines.slice(insertAt),
      ];
    }
  }

  return {
    ...draft,
    ...saved,
    paymentMade: draft.paymentMade,
    targetBilledAmount: draft.targetBilledAmount,
    lines: mergedLines,
    excludedNotes: Array.isArray(saved.excludedNotes) ? saved.excludedNotes : draft.excludedNotes,
  };
}

export function buildTaxInvoiceFromBooking(
  booking: any,
  mode: AdminInvoiceItemMode = "category"
): AdminTaxInvoiceData {
  const opSum = booking?.operationSummary;
  if (opSum) {
    return buildTaxInvoiceFromOperation(
      {
        op: {
          ...opSum,
          destination: booking?.destination?.name || booking?.package?.customDestinationText || "",
          customer: {
            name:
              booking?.primaryTraveller?.firstName
                ? `${booking.primaryTraveller.firstName} ${booking.primaryTraveller.lastName || ""}`.trim()
                : `${booking?.user?.firstName || ""} ${booking?.user?.lastName || ""}`.trim() || "Valued Customer",
            email: booking?.primaryTraveller?.email || booking?.contactEmail || booking?.user?.email || "",
            phone: booking?.primaryTraveller?.phone || booking?.contactPhone || booking?.user?.phone || "",
            pax: (booking?.travellers?.adults || 1) + (booking?.travellers?.children || 0) + (booking?.travellers?.infants || 0),
          },
          booking,
        },
        transports: opSum.transports || [],
        accommodations: opSum.accommodations || [],
        activities: opSum.activities || [],
        customerPayments: opSum.customerPayments || [],
      },
      mode
    );
  }

  // Fallback directly from Booking + Package when Operation isn't created yet
  const pkg = booking?.package || {};
  const pax = Math.max(
    1,
    (booking?.travellers?.adults || 1) + (booking?.travellers?.children || 0) + (booking?.travellers?.infants || 0)
  );
  const priceUnit = pkg?.priceUnit || "person";
  const mult = getUnitMultiplier(priceUnit, pax);
  const totalAmount = Number(booking?.totalAmount) || 0;
  const paidAmount = Number(booking?.paidAmount) || 0;
  const refId = booking?.bookingId || String(booking?._id || "").slice(-6).toUpperCase();
  const todayIso = new Date().toISOString().slice(0, 10);
  const startFmt = formatShortDate(booking?.travelDate);
  const endFmt = formatShortDate(booking?.returnDate);
  const travelDatesLabel = startFmt && endFmt && endFmt !== startFmt ? `${startFmt} → ${endFmt}` : startFmt;

  const lines: AdminTaxLineItem[] = [];
  const flightPrice = (Number(pkg?.flightPrice) || 0) * (priceUnit === "group" ? 1 : mult);
  const hotelPrice =
    (Number(pkg?.hotelPrice) || 0) * (priceUnit === "group" ? 1 : mult) + (Number(booking?.hotelUpgradeTotal) || 0);
  const landPrice =
    ((Number(pkg?.landCost) || Number(pkg?.activityAndTransportPrice) || (Number(pkg?.activityPrice) || 0) + (Number(pkg?.transferPrice) || 0)) || 0) *
    (priceUnit === "group" ? 1 : mult);
  const visaPrice = (Number(pkg?.visaPrice) || 0) * (priceUnit === "group" ? 1 : mult);

  if (flightPrice > 0 || pkg?.flightsIncluded === false) {
    const pkgFlightSpecs =
      Array.isArray(pkg?.flights) && pkg.flights.length > 0
        ? pkg.flights
            .map((f: any) =>
              formatFlightInvoiceSpec({
                from: f.from,
                to: f.to,
                airline: f.airline,
                flightNumber: f.flightNumber || f.flightNo,
                pnr: f.pnr,
                date: f.date,
              })
            )
            .filter(Boolean)
        : [];
    lines.push({
      id: "line-bkg-flight",
      category: "flight",
      title: "Airfare / Flight Tickets",
      specs: pkgFlightSpecs.length > 0
        ? pkgFlightSpecs
        : [pkg?.flightsIncluded === false ? "Not included in package" : "As per booking"],
      hsnSac: CATEGORY_HSN_SAC_DEFAULTS.flight.code,
      qty: pax,
      qtyUnit: "Pax",
      sellingAmount: flightPrice,
      gstRate: 0,
      taxMode: "none",
      excluded: pkg?.flightsIncluded === false && flightPrice === 0,
      excludedReason: pkg?.flightsIncluded === false && flightPrice === 0 ? "Excluded — Payable separately" : undefined,
    });
  }

  const showIndividualHotels = mode === "individual_hotels" || mode === "fully_itemized";
  if (showIndividualHotels && ((booking?.selectedHotelOptions && booking.selectedHotelOptions.length > 0) || (pkg?.stays && pkg.stays.length > 0))) {
    const stayList = booking?.selectedHotelOptions && booking.selectedHotelOptions.length > 0
      ? booking.selectedHotelOptions
      : (pkg?.stays || []);
    stayList.forEach((o: any, idx: number) => {
      const stayPkg = Array.isArray(pkg?.stays) ? pkg.stays[o.stayIndex ?? idx] : null;
      const nights = Math.max(1, Number(stayPkg?.nights || o.nights) || 1);
      const amt = idx === 0 ? hotelPrice : 0;
      const specs = [
        o.stayLocation || stayPkg?.stayLocation,
        o.roomType || stayPkg?.roomType,
        o.rating ? `${o.rating} Star` : "",
      ].filter(Boolean);
      lines.push({
        id: `line-bkg-hotel-${idx}`,
        category: "hotel",
        title: `Hotel — ${o.hotelName || o.name || stayPkg?.hotelName || `Stay #${idx + 1}`}`,
        specs: specs.length > 0 ? specs : [`${nights} Night(s)`],
        hsnSac: CATEGORY_HSN_SAC_DEFAULTS.hotel.code,
        qty: nights,
        qtyUnit: "Night",
        sellingAmount: amt,
        gstRate: amt > 0 ? 5 : 0,
        taxMode: amt > 0 ? "inclusive" : "none",
      });
    });
  } else if (hotelPrice > 0 || (pkg?.stays && pkg.stays.length > 0) || (booking?.selectedHotelOptions && booking.selectedHotelOptions.length > 0)) {
    const staySpecs =
      booking?.selectedHotelOptions && booking.selectedHotelOptions.length > 0
        ? booking.selectedHotelOptions.map((o: any) => `${o.stayLocation ? `${o.stayLocation}: ` : ""}${o.hotelName}${o.roomType ? ` (${o.roomType})` : ""}`)
        : (pkg?.stays || []).map((st: any) => [st.hotelName || st.name, st.stayLocation, st.nights ? `${st.nights}N` : ""].filter(Boolean).join(" · "));
    lines.push({
      id: "line-bkg-hotel",
      category: "hotel",
      title: "Hotel & Accommodation Stays",
      specs: staySpecs.length > 0 ? staySpecs : ["Hotels as per itinerary"],
      hsnSac: CATEGORY_HSN_SAC_DEFAULTS.hotel.code,
      qty: Math.max(1, pkg?.duration?.nights || 1),
      qtyUnit: "Night",
      sellingAmount: hotelPrice,
      gstRate: hotelPrice > 0 ? 5 : 0,
      taxMode: hotelPrice > 0 ? "inclusive" : "none",
    });
  }

  if (landPrice > 0) {
    lines.push({
      id: "line-bkg-land",
      category: "activity",
      title: "Ground Transfers, Sightseeing & Activities",
      specs: ["Local transfers and sightseeing as per itinerary"],
      hsnSac: CATEGORY_HSN_SAC_DEFAULTS.activity.code,
      qty: pax,
      qtyUnit: "Pax",
      sellingAmount: landPrice,
      gstRate: 5,
      taxMode: "inclusive",
    });
  }

  if (visaPrice > 0 || (pkg?.isInternational && pkg?.visaIncluded === false)) {
    lines.push({
      id: "line-bkg-visa",
      category: "visa",
      title: "Visa Assistance & Charges",
      specs: [visaPrice > 0 ? `For ${pax} traveller(s)` : "Visa fee excluded from package"],
      hsnSac: CATEGORY_HSN_SAC_DEFAULTS.visa.code,
      qty: pax,
      qtyUnit: "Pax",
      sellingAmount: visaPrice,
      gstRate: visaPrice > 0 ? 18 : 0,
      taxMode: visaPrice > 0 ? "inclusive" : "none",
      excluded: visaPrice === 0 && pkg?.visaIncluded === false,
      excludedReason: visaPrice === 0 && pkg?.visaIncluded === false ? "Excluded — Client responsibility" : undefined,
    });
  }

  const finalLines = reconcileInvoiceLines({
    rawLines: lines,
    targetTotalBilled: totalAmount,
    pkgName: pkg?.name,
    destination: booking?.destination?.name || pkg?.customDestinationText || "",
    travelDatesLabel,
    pax,
    mode,
    baseLineId: "line-bkg-package",
  });

  const custName = booking?.primaryTraveller?.firstName
    ? `${booking.primaryTraveller.firstName} ${booking.primaryTraveller.lastName || ""}`.trim()
    : `${booking?.user?.firstName || ""} ${booking?.user?.lastName || ""}`.trim() || "Valued Customer";

  return {
    invoiceNumber: defaultInvoiceNumber(refId),
    invoiceDate: todayIso,
    dueDate: todayIso,
    terms: "Due on Receipt",
    placeOfSupply: COMPANY_BILLING_INFO.defaultPlaceOfSupply,
    tripRef: refId,
    destination: booking?.destination?.name || pkg?.customDestinationText || "",
    travelDatesLabel,
    customerName: custName,
    customerPhone: booking?.primaryTraveller?.phone || booking?.contactPhone || booking?.user?.phone || "",
    customerEmail: booking?.primaryTraveller?.email || booking?.contactEmail || booking?.user?.email || "",
    billingAddress: "",
    customerGstin: "",
    tcsRate: 0,
    itemDisplayMode: mode,
    targetBilledAmount: totalAmount,
    paymentMade: paidAmount,
    lines: finalLines,
    excludedNotes: Array.isArray(pkg?.exclusions)
      ? pkg.exclusions.map((e: any) => String(e || "").trim()).filter(Boolean)
      : [],
  };
}
