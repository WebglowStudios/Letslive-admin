import {
  COMPANY_BILLING_INFO,
  INDIAN_STATES,
  numberToIndianRupeesWords,
} from "@/components/micro-bookings/mockData";

export { COMPANY_BILLING_INFO, INDIAN_STATES, numberToIndianRupeesWords };

export type AdminTaxMode = "inclusive" | "exclusive" | "none";

export type AdminTaxLineCategory =
  | "package"
  | "flight"
  | "train"
  | "bus"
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
  const paymentMade = round2(Number(data.paymentMade) || 0);
  const balanceDue = round2(Math.max(0, grandTotal - paymentMade));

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

export function buildTaxInvoiceFromOperation({
  op,
  transports,
  accommodations,
  activities,
  customerPayments,
}: BuildOperationInvoiceInput): AdminTaxInvoiceData {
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

  const getPaidVal = (p: any) =>
    p.paidAmount !== undefined && p.paidAmount !== null && p.paidAmount > 0
      ? Number(p.paidAmount)
      : p.status === "paid"
      ? Number(p.amount) || 0
      : 0;

  const totalBilledFromPayments = (customerPayments || []).reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const totalPaidFromPayments = (customerPayments || []).reduce((s, p) => s + getPaidVal(p), 0);
  const targetTotalBilled =
    totalBilledFromPayments > 0
      ? totalBilledFromPayments
      : Number(op?.effectiveSelling) || Number(op?.sellingPrice) || Number(bkg?.totalAmount) || 0;
  const totalPaid =
    customerPayments && customerPayments.length > 0
      ? totalPaidFromPayments
      : Number(op?.totalReceived) ?? Number(bkg?.paidAmount) ?? 0;

  const refId = op?.operationId || bkg?.bookingId || "";
  const todayIso = new Date().toISOString().slice(0, 10);
  const startFmt = formatShortDate(op?.travelDates?.start || bkg?.travelDate);
  const endFmt = formatShortDate(op?.travelDates?.end || bkg?.returnDate);
  const travelDatesLabel = startFmt && endFmt && endFmt !== startFmt ? `${startFmt} → ${endFmt}` : startFmt;

  const lines: AdminTaxLineItem[] = [];

  // 1. Flights / Trains / Intercity Buses
  const flightTransports = (transports || []).filter((t) => t.type === "flight");
  const trainTransports = (transports || []).filter((t) => t.type === "train");
  const busTransports = (transports || []).filter((t) => t.type === "bus");
  const roadTransports = (transports || []).filter(
    (t) => t.type !== "flight" && t.type !== "train" && t.type !== "bus"
  );

  const flightPaymentBilled = (customerPayments || [])
    .filter((p) => p.category === "flight" || (p.milestone || "").toLowerCase().includes("flight"))
    .reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const flightItemsSelling = flightTransports.reduce((s, t) => s + (Number(t.sellingPrice) || 0), 0);
  const pkgFlightTotal =
    (op?.customPricing?.flightPrice !== undefined ? Number(op.customPricing.flightPrice) : Number(pkg?.flightPrice) || 0) *
    (priceUnit === "group" ? 1 : mult);
  const flightAmount = flightItemsSelling > 0 ? flightItemsSelling : Math.max(pkgFlightTotal, flightPaymentBilled);

  if (flightTransports.length > 0 || flightAmount > 0 || pkg?.flights?.length > 0) {
    const specs: string[] = [];
    flightTransports.forEach((t) => {
      (t.legs || []).forEach((leg: any) => {
        const route = [leg.from, leg.to].filter(Boolean).join(" → ");
        const meta = [leg.airline || t.airline || t.title, leg.flightNumber || t.flightNumber, leg.pnr || t.pnr ? `PNR: ${leg.pnr || t.pnr}` : "", leg.date ? formatShortDate(leg.date) : ""]
          .filter(Boolean)
          .join(" | ");
        if (route || meta) specs.push(`${route}${route && meta ? " — " : ""}${meta}`);
      });
    });
    if (specs.length === 0 && Array.isArray(pkg?.flights)) {
      pkg.flights.forEach((f: any) => {
        const route = [f.from, f.to].filter(Boolean).join(" → ");
        const meta = [f.airline, f.flightNumber || f.flightNo].filter(Boolean).join(" ");
        if (route || meta) specs.push(`${route}${route && meta ? " — " : ""}${meta}`);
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
      gstRate: flightAmount > 0 ? 0 : 0,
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
    const trainAmount = trainTransports.reduce((s, t) => s + (Number(t.sellingPrice) || 0), 0);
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

  // 2. Hotels & Accommodation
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

  if ((accommodations && accommodations.length > 0) || hotelAmount > 0 || (pkg?.stays && pkg.stays.length > 0)) {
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
    lines.push({
      id: "line-hotels",
      category: "hotel",
      title: "Hotel & Accommodation Stays",
      specs: specs.length > 0 ? specs : ["Hotel accommodation as per itinerary"],
      hsnSac: CATEGORY_HSN_SAC_DEFAULTS.hotel.code,
      qty: Math.max(1, totalNights || 1),
      qtyUnit: "Night",
      sellingAmount: hotelAmount,
      gstRate: 5,
      taxMode: hotelAmount > 0 ? "inclusive" : "none",
    });
  }

  // 3. Sightseeing, Activities & Ground Transfers
  const actSelling = (activities || []).reduce((s, a) => {
    const transferSelling = (a.transfers || []).reduce((ts: number, tr: any) => ts + (tr.hasPricing ? Number(tr.sellingPrice) || 0 : 0), 0);
    return s + (Number(a.sellingPrice) || 0) + transferSelling;
  }, 0);
  const roadSelling = roadTransports.reduce((s, t) => s + (Number(t.sellingPrice) || 0), 0);
  const pkgLandRaw =
    op?.customPricing?.landPrice !== undefined
      ? Number(op.customPricing.landPrice)
      : Number(pkg?.landCost) || Number(pkg?.activityAndTransportPrice) || (Number(pkg?.activityPrice) || 0) + (Number(pkg?.transferPrice) || 0);
  const pkgLandTotal = pkgLandRaw * (priceUnit === "group" ? 1 : mult);
  const landPaymentBilled = (customerPayments || [])
    .filter((p) => p.category === "land" || (p.milestone || "").toLowerCase().includes("land"))
    .reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const landAmount = actSelling + roadSelling > 0 ? actSelling + roadSelling : Math.max(pkgLandTotal, landPaymentBilled);

  const actSpecs: string[] = [];
  (activities || []).slice(0, 6).forEach((a: any, i: number) => {
    if (a.title) actSpecs.push(`${a.tripDay || `Day ${i + 1}`}: ${a.title}`);
  });
  if ((activities || []).length > 6) {
    actSpecs.push(`+ ${activities.length - 6} more itinerary day(s) & sightseeing`);
  }
  roadTransports.forEach((t: any) => {
    const legsTxt = (t.legs || []).map((l: any) => [l.from, l.to].filter(Boolean).join(" → ")).filter(Boolean).join(", ");
    if (t.title || legsTxt) actSpecs.push(`Transfer: ${t.title || legsTxt}`);
  });

  if (landAmount > 0 || actSpecs.length > 0) {
    lines.push({
      id: "line-land-activities",
      category: "activity",
      title: "Ground Transfers, Sightseeing & Activities",
      specs: actSpecs.length > 0 ? actSpecs : ["Private / SIC transfers and sightseeing as per itinerary"],
      hsnSac: CATEGORY_HSN_SAC_DEFAULTS.activity.code,
      qty: pax,
      qtyUnit: "Pax",
      sellingAmount: landAmount,
      gstRate: 5,
      taxMode: landAmount > 0 ? "inclusive" : "none",
    });
  }

  // 4. Visa
  const visaPaymentBilled = (customerPayments || [])
    .filter((p) => p.category === "visa" || (p.milestone || "").toLowerCase().includes("visa"))
    .reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const pkgVisaTotal =
    (op?.customPricing?.visaPrice !== undefined ? Number(op.customPricing.visaPrice) : Number(pkg?.visaPrice) || 0) *
    (priceUnit === "group" ? 1 : mult);
  const visaAmount = Math.max(pkgVisaTotal, visaPaymentBilled, Number(op?.visaCost) || 0);

  if (visaAmount > 0) {
    lines.push({
      id: "line-visa",
      category: "visa",
      title: "Visa Processing & Assistance",
      specs: [`For ${pax} traveller(s)`, op?.visaPaymentStatus ? `Status: ${String(op.visaPaymentStatus).toUpperCase()}` : ""].filter(Boolean),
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

  // 5. Travel Insurance
  const insAmount =
    op?.customPricing?.insurancePrice !== undefined
      ? Number(op.customPricing.insurancePrice)
      : Number(op?.insuranceCost) || 0;
  if (insAmount > 0) {
    lines.push({
      id: "line-insurance",
      category: "insurance",
      title: "Travel & Medical Insurance",
      specs: [`Coverage for ${pax} traveller(s)`],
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

  // 7. Reconcile package selling price if individual component prices were 0 or partial.
  // Consolidate 0-priced included components into the main Package line specs so there are no confusing ₹0.00 rows.
  const allocatedSum = lines.filter((l) => !l.excluded).reduce((s, l) => s + (Number(l.sellingAmount) || 0), 0);
  const unallocated = round2(targetTotalBilled - allocatedSum);
  let finalLines = lines;
  if (unallocated > 0.5) {
    const zeroIncluded = lines.filter((l) => !l.excluded && (Number(l.sellingAmount) || 0) <= 0);
    const bundledSpecs: string[] = [];
    zeroIncluded.forEach((zl) => {
      const detail = (zl.specs || []).slice(0, 3).join("; ");
      bundledSpecs.push(detail ? `${zl.title}: ${detail}` : zl.title);
    });
    finalLines = lines.filter((l) => l.excluded || (Number(l.sellingAmount) || 0) > 0);
    const pkgTitle = pkg?.name ? `Tour Package — ${pkg.name}` : `Complete Tour Package (${op?.destination || "Trip"})`;
    finalLines.unshift({
      id: "line-package-base",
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
    });
  } else if (lines.filter((l) => !l.excluded).length === 0) {
    finalLines = [
      ...lines,
      {
        id: "line-package-base",
        category: "package",
        title: pkg?.name || `Tour Package (${op?.destination || "Trip"})`,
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
  return {
    ...draft,
    ...saved,
    paymentMade: draft.paymentMade,
    lines: Array.isArray(saved.lines) && saved.lines.length > 0 ? saved.lines : draft.lines,
    excludedNotes: Array.isArray(saved.excludedNotes) ? saved.excludedNotes : draft.excludedNotes,
  };
}

export function buildTaxInvoiceFromBooking(booking: any): AdminTaxInvoiceData {
  const opSum = booking?.operationSummary;
  if (opSum) {
    return buildTaxInvoiceFromOperation({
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
    });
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
    lines.push({
      id: "line-bkg-flight",
      category: "flight",
      title: "Airfare / Flight Tickets",
      specs: Array.isArray(pkg?.flights) && pkg.flights.length > 0
        ? pkg.flights.map((f: any) => [f.from, f.to].filter(Boolean).join(" → ")).filter(Boolean)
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

  if (hotelPrice > 0 || (pkg?.stays && pkg.stays.length > 0) || (booking?.selectedHotelOptions && booking.selectedHotelOptions.length > 0)) {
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
      gstRate: 5,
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

  const allocated = lines.filter((l) => !l.excluded).reduce((s, l) => s + l.sellingAmount, 0);
  const remaining = round2(totalAmount - allocated);
  let finalLines = lines;
  if (remaining > 0.5 || lines.filter((l) => !l.excluded).length === 0) {
    const zeroIncluded = lines.filter((l) => !l.excluded && (Number(l.sellingAmount) || 0) <= 0);
    const bundledSpecs: string[] = [];
    zeroIncluded.forEach((zl) => {
      const detail = (zl.specs || []).slice(0, 3).join("; ");
      bundledSpecs.push(detail ? `${zl.title}: ${detail}` : zl.title);
    });
    finalLines = lines.filter((l) => l.excluded || (Number(l.sellingAmount) || 0) > 0);
    finalLines.unshift({
      id: "line-bkg-package",
      category: "package",
      title: pkg?.name ? `Tour Package — ${pkg.name}` : "Tour Package Booking",
      specs: [
        travelDatesLabel ? `Travel Dates: ${travelDatesLabel} | Travellers: ${pax} Pax` : `Travellers: ${pax} Pax`,
        ...bundledSpecs,
      ].filter(Boolean),
      hsnSac: CATEGORY_HSN_SAC_DEFAULTS.package.code,
      qty: pax,
      qtyUnit: "Pax",
      sellingAmount: remaining > 0 ? remaining : totalAmount,
      gstRate: 5,
      taxMode: (remaining > 0 ? remaining : totalAmount) > 0 ? "inclusive" : "none",
    });
  }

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
    paymentMade: paidAmount,
    lines: finalLines,
    excludedNotes: Array.isArray(pkg?.exclusions)
      ? pkg.exclusions.map((e: any) => String(e || "").trim()).filter(Boolean)
      : [],
  };
}
