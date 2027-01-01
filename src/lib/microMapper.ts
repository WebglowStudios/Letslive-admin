import type {
  MicroBookingRecord,
  MicroBookingStatus,
  MicroCustomerPayment,
  MicroServiceItem,
  MicroServiceType,
  MicroTraveller,
} from "@/components/micro-bookings/mockData";
import { HSN_SAC_DEFAULTS, SERVICE_CONFIG } from "@/components/micro-bookings/mockData";

/**
 * Converts a live backend Operation (+ its child transports, accommodations, activities,
 * and customerPayments) into a MicroBookingRecord compatible with MicroQuotationCard,
 * MicroVoucherPreviewCard, generateMicroQuotationPdf, generateMicroVoucherPdf, and
 * generateMicroInvoicePdf.
 */
function collectImages(...sources: unknown[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const push = (val: unknown) => {
    if (typeof val !== "string") return;
    const clean = val.trim();
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    out.push(clean);
  };
  for (const src of sources) {
    if (Array.isArray(src)) {
      src.forEach(push);
    } else {
      push(src);
    }
  }
  return out;
}

export function operationToMicroRecord(params: {
  op: any;
  transports?: any[];
  accommodations?: any[];
  activities?: any[];
  customerPayments?: any[];
}): MicroBookingRecord {
  const { op, transports = [], accommodations = [], activities = [], customerPayments = [] } = params;
  const meta = op?.microMeta || {};
  const bookingMode = meta.bookingMode || (op?.status === "planning" ? "quote" : "confirmed");

  const leadName =
    op?.customers?.[0]?.name ||
    op?.customer?.name ||
    "Guest";
  const guestPhone = op?.customers?.[0]?.phone || op?.customer?.phone || "";
  const guestEmail = op?.customers?.[0]?.email || op?.customer?.email || "";

  const travellers: MicroTraveller[] = Array.isArray(meta.travellers) && meta.travellers.length > 0
    ? meta.travellers.map((t: any, idx: number) => {
        const composed = [t.firstName, t.lastName].filter(Boolean).join(" ").trim();
        return {
          id: t.id || `T-${idx + 1}`,
          name: composed || t.name || (idx === 0 ? leadName : `Guest ${idx + 1}`),
          firstName: t.firstName || undefined,
          lastName: t.lastName || undefined,
          type: t.type === "child" || t.type === "infant" ? t.type : "adult",
          gender: t.gender || undefined,
          dob: t.dob ? String(t.dob).split("T")[0] : undefined,
          age: t.age,
          phone: t.phone || (idx === 0 ? guestPhone : undefined),
          email: t.email || (idx === 0 ? guestEmail : undefined),
          panCard: t.panCard || undefined,
          passportNumber: t.passportNumber || t.idNumber || undefined,
          passportExpiry: t.passportExpiry ? String(t.passportExpiry).split("T")[0] : undefined,
          issuingCountry: t.issuingCountry || undefined,
          idNumber: t.idNumber || t.passportNumber || undefined,
        };
      })
    : [{
        id: "T-1",
        name: leadName,
        type: "adult",
        phone: guestPhone,
      }];

  const mapTaxMode = (m?: string, rate?: number): "inclusive" | "exclusive" | "none" => {
    if (!rate || rate <= 0) return "none";
    if (m === "exclusive" || m === "none") return m;
    return "inclusive";
  };

  const services: MicroServiceItem[] = [];

  transports.forEach((tr: any, idx: number) => {
    const leg = (tr.legs && tr.legs[0]) || {};
    const svcType: MicroServiceType = tr.type === "train" ? "train" : tr.type === "flight" ? "flight" : "cab";
    const def = HSN_SAC_DEFAULTS[svcType];
    const details: Record<string, any> = { ...(tr.details || {}) };

    if (svcType === "flight") {
      const trLegs: any[] = Array.isArray(tr.legs) ? tr.legs : [];
      if (trLegs.length > 1) {
        const lastLeg = trLegs[trLegs.length - 1] || leg;
        details.legs = trLegs.map((lg: any, li: number) => ({
          date: lg.date ? String(lg.date).split("T")[0] : (tr.serviceDate ? String(tr.serviceDate).split("T")[0] : ""),
          airline: lg.airline || tr.airline || details.airline || "",
          flightNumber: lg.flightNumber || (li === 0 ? tr.flightNumber : "") || "",
          pnr: lg.pnr || tr.pnr || details.pnr || "",
          from: lg.from || "",
          to: lg.to || "",
          departureTime: lg.departureTime || "",
          arrivalTime: lg.arrivalTime || "",
          duration: lg.duration || "",
          layoverNote: lg.notes || "",
        }));
        details.from = leg.from || details.from || "";
        details.to = lastLeg.to || details.to || "";
        details.stops = `${trLegs.length - 1} Stop${trLegs.length - 1 > 1 ? "s" : ""}`;
        if (leg.departureTime || lastLeg.arrivalTime) {
          details.schedule = `${leg.departureTime || ""} → ${lastLeg.arrivalTime || ""}`.trim();
        }
      } else {
        if (!details.airline && (tr.airline || leg.airline)) details.airline = tr.airline || leg.airline || "";
        if (!details.flightNumber && (tr.flightNumber || leg.flightNumber)) details.flightNumber = tr.flightNumber || leg.flightNumber || "";
        if (!details.pnr && (tr.pnr || leg.pnr)) details.pnr = tr.pnr || leg.pnr || "";
      if (!details.pnr && Array.isArray(tr.legs)) {
        const legPnrs = Array.from(new Set(tr.legs.map((l: any) => String(l?.pnr || "").trim()).filter(Boolean)));
        if (legPnrs.length > 0) details.pnr = legPnrs.join(" · ");
      }
        if (!details.from && leg.from) details.from = leg.from;
        if (!details.to && leg.to) details.to = leg.to;
        if (!details.schedule && (leg.departureTime || leg.arrivalTime)) {
          details.schedule = `${leg.departureTime || ""} → ${leg.arrivalTime || ""}`.trim();
        }
        if (!details.duration && leg.duration) details.duration = leg.duration;
      }
      if (!details.airline && (tr.airline || leg.airline)) details.airline = tr.airline || leg.airline || "";
      if (!details.flightNumber && (tr.flightNumber || leg.flightNumber)) details.flightNumber = tr.flightNumber || leg.flightNumber || "";
      if (!details.pnr && (tr.pnr || leg.pnr)) details.pnr = tr.pnr || leg.pnr || "";
      if (!details.pnr && Array.isArray(tr.legs)) {
        const legPnrs = Array.from(new Set(tr.legs.map((l: any) => String(l?.pnr || "").trim()).filter(Boolean)));
        if (legPnrs.length > 0) details.pnr = legPnrs.join(" · ");
      }
    } else if (svcType === "train") {
      if (!details.trainNameNo && (tr.airline || tr.title)) details.trainNameNo = tr.airline || tr.title;
      if (!details.pnr && (tr.pnr || leg.pnr)) details.pnr = tr.pnr || leg.pnr || "";
      if (!details.pnr && Array.isArray(tr.legs)) {
        const legPnrs = Array.from(new Set(tr.legs.map((l: any) => String(l?.pnr || "").trim()).filter(Boolean)));
        if (legPnrs.length > 0) details.pnr = legPnrs.join(" · ");
      }
      if (!details.from && leg.from) details.from = leg.from;
      if (!details.to && leg.to) details.to = leg.to;
      if (!details.schedule && (leg.departureTime || leg.arrivalTime)) {
        details.schedule = `${leg.departureTime || ""} → ${leg.arrivalTime || ""}`.trim();
      }
      if (!details.travelClass && leg.vehicleType) details.travelClass = leg.vehicleType;
    } else {
      if (!details.transportMode) details.transportMode = tr.type === "bus" ? "AC Bus / Volvo Coach" : tr.type === "ferry" ? "Ferry / Speed Boat" : "Private Car / SUV";
      if (!details.vehicleType && (leg.vehicleType || tr.flightNumber)) details.vehicleType = leg.vehicleType || tr.flightNumber || "";
      const firstCustomLeg = Array.isArray((details as any).legs) ? (details as any).legs[0] : undefined;
      if (!details.pickup && (leg.from || firstCustomLeg?.from)) details.pickup = leg.from || firstCustomLeg?.from || "";
      if (!details.drop && (leg.to || firstCustomLeg?.to)) details.drop = leg.to || firstCustomLeg?.to || "";
      if (!details.driverName && (leg.driverName || tr.airline)) details.driverName = leg.driverName || tr.airline || "";
      if (!details.driverPhone && leg.driverContact) details.driverPhone = leg.driverContact;
      if (!details.vehicleNumber && leg.vehicleNumber) details.vehicleNumber = leg.vehicleNumber;
      const sDate = details.startDate || (tr.serviceDate ? String(tr.serviceDate).split("T")[0] : "");
      const eDate = details.endDate || "";
      if (sDate && eDate && eDate > sDate && !details.dateTime) {
        const ms = new Date(eDate).getTime() - new Date(sDate).getTime();
        const days = !isNaN(ms) && ms >= 0 ? Math.round(ms / 86400000) + 1 : 0;
        const fmtD = (iso: string) =>
          new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(iso));
        details.dateTime = `${fmtD(sDate)} → ${fmtD(eDate)}${days > 1 ? ` (${days} Days)` : ""}`;
      }
    }

    const serviceDate =
      tr.serviceDate ||
      (leg.date ? String(leg.date).split("T")[0] : "") ||
      (op?.travelDates?.start ? String(op.travelDates.start).split("T")[0] : "");

    const gstRate = typeof tr.gstRate === "number" ? tr.gstRate : def.defaultGstRate;

    services.push({
      id: tr._id || `TR-${idx + 1}`,
      serviceType: svcType,
      title: tr.title || `${SERVICE_CONFIG[svcType].shortLabel} Service`,
      serviceDate,
      vendorName: tr.vendorName || "Direct Vendor",
      sellingPrice: Number(tr.sellingPrice) || 0,
      vendorCost: Number(tr.vendorCost) || 0,
      vendorPaid: Number(tr.paidAmount) || (tr.paymentStatus === "paid" ? Number(tr.vendorCost) || 0 : 0),
      referenceCode: tr.referenceCode || tr.pnr || leg.pnr || op?.operationId || "",
      hsnSac: tr.hsnSac || def.code,
      qty: Number(tr.qty) || (svcType === "cab" ? 1 : travellers.length),
      qtyUnit: tr.qtyUnit || def.unit,
      gstRate,
      taxMode: mapTaxMode(tr.taxMode, gstRate),
      logoUrl: tr.logoUrl,
      images: collectImages((tr.details as any)?.images),
      optionGroup: tr.optionGroup || "Primary Itinerary",
      details,
    });
  });

  accommodations.forEach((acc: any, idx: number) => {
    const def = HSN_SAC_DEFAULTS.hotel;
    const details: Record<string, string> = { ...(acc.details || {}) };
    if (!details.hotelName && acc.name) details.hotelName = acc.name;
    if (!details.city && acc.area) details.city = acc.area;
    if (Array.isArray((details as any).roomCategories)) {
      details.roomCategories = (details as any).roomCategories
        .map((c: any) => `${c?.rooms || 1}x ${c?.roomType || "Room"}`.trim())
        .filter(Boolean)
        .join(", ");
    }
    if (!details.roomCategories && (acc.roomCategory || (details as any).roomCategory)) {
      details.roomCategories = acc.roomCategory || (details as any).roomCategory;
    }
    if (!details.mealPlan && acc.mealPlan) details.mealPlan = acc.mealPlan;
    if (!details.confirmationNo && acc.confirmationNumber) details.confirmationNo = acc.confirmationNumber;
    if (!details.checkIn && acc.checkIn) details.checkIn = String(acc.checkIn).split("T")[0];
    if (!details.checkOut && acc.checkOut) details.checkOut = String(acc.checkOut).split("T")[0];
    if (!details.nights && acc.nights) details.nights = `${acc.nights} Nights`;

    const serviceDate =
      acc.serviceDate ||
      (acc.checkIn ? String(acc.checkIn).split("T")[0] : "") ||
      (op?.travelDates?.start ? String(op.travelDates.start).split("T")[0] : "");
    const gstRate = typeof acc.gstRate === "number" ? acc.gstRate : def.defaultGstRate;

    services.push({
      id: acc._id || `ACC-${idx + 1}`,
      serviceType: "hotel",
      title: acc.name ? `${acc.name}${acc.area ? `, ${acc.area}` : ""}` : "Hotel Stay",
      serviceDate,
      vendorName: acc.vendorName || "Direct Hotel",
      sellingPrice: Number(acc.sellingPrice) || 0,
      vendorCost: Number(acc.vendorCost) || 0,
      vendorPaid: Number(acc.paidAmount) || (acc.paymentStatus === "paid" ? Number(acc.vendorCost) || 0 : 0),
      referenceCode: acc.referenceCode || acc.confirmationNumber || op?.operationId || "",
      hsnSac: acc.hsnSac || def.code,
      qty: Number(acc.qty) || acc.rooms || 1,
      qtyUnit: acc.qtyUnit || def.unit,
      gstRate,
      taxMode: mapTaxMode(acc.taxMode, gstRate),
      images: collectImages((acc.details as any)?.images),
      optionGroup: acc.optionGroup || "Primary Itinerary",
      details,
    });
  });

  activities.forEach((act: any, idx: number) => {
    const rawCat = String(act.serviceCategory || (act.details as any)?.microServiceType || "activity").toLowerCase();
    const actType: MicroServiceType =
      rawCat === "visa" ? "visa" : rawCat === "insurance" ? "insurance" : rawCat === "other" ? "other" : "activity";
    const def = HSN_SAC_DEFAULTS[actType];
    const details: Record<string, string> = { ...(act.details || {}) };
    if (actType === "activity" && !details.activityName && act.title) details.activityName = act.title;
    if (Array.isArray((details as any).checklist) && !details.checklistSummary) {
      details.checklistSummary = (details as any).checklist.join(" · ");
    }
    if (Array.isArray((details as any).benefits) && !details.benefitsSummary) {
      details.benefitsSummary = (details as any).benefits.join(" · ");
    }
    if (Array.isArray((details as any).deliverables) && !details.deliverablesSummary) {
      details.deliverablesSummary = (details as any).deliverables.join(" · ");
    }
    if (Array.isArray((details as any).inclusionsList) && !details.inclusions) {
      details.inclusions = (details as any).inclusionsList.join(" · ");
    }
    if (!details.inclusions && act.description) details.inclusions = act.description;
    if (!details.timeSlot && act.duration && actType === "activity") details.timeSlot = act.duration;
    if (!details.date && act.date) details.date = String(act.date).split("T")[0];

    const serviceDate =
      act.serviceDate ||
      (act.date ? String(act.date).split("T")[0] : "") ||
      (op?.travelDates?.start ? String(op.travelDates.start).split("T")[0] : "");
    const gstRate = typeof act.gstRate === "number" ? act.gstRate : def.defaultGstRate;

    const fallbackLabel =
      actType === "visa"
        ? "Visa Assistance"
        : actType === "insurance"
          ? "Travel Insurance"
          : actType === "other"
            ? "Agency Concierge Service"
            : "Activity / Pass";

    services.push({
      id: act._id || `ACT-${idx + 1}`,
      serviceType: actType,
      title: act.title || fallbackLabel,
      serviceDate,
      vendorName: act.vendorName || (actType === "activity" ? "Activity Operator" : "Agency Partner"),
      sellingPrice: Number(act.sellingPrice) || 0,
      vendorCost: Number(act.vendorCost) || 0,
      vendorPaid: Number(act.paidAmount) || (act.paymentStatus === "paid" ? Number(act.vendorCost) || 0 : 0),
      referenceCode: act.referenceCode || op?.operationId || "",
      hsnSac: act.hsnSac || def.code,
      qty: Number(act.qty) || travellers.length,
      qtyUnit: act.qtyUnit || def.unit,
      gstRate,
      taxMode: mapTaxMode(act.taxMode, gstRate),
      images: collectImages(
        (act.details as any)?.images,
        Array.isArray((act.details as any)?.activityItems)
          ? (act.details as any).activityItems.flatMap((it: any) => [it?.image, ...(Array.isArray(it?.images) ? it.images : [])])
          : []
      ),
      optionGroup: act.optionGroup || "Primary Itinerary",
      details,
    });
  });

  const firstService = services[0];
  const primaryType: MicroServiceType =
    (op?.microServiceTypes?.[0] as MicroServiceType) ||
    firstService?.serviceType ||
    "flight";

  const statusMap: Record<string, MicroBookingStatus> = {
    planning: bookingMode === "quote" ? "quote" : "draft",
    booked: "confirmed",
    "vendor-confirmed": "voucher-issued",
    "ready-to-go": "voucher-issued",
    "in-progress": "in-progress",
    completed: "completed",
  };

  const mappedPayments: MicroCustomerPayment[] = customerPayments.map((cp: any) => ({
    id: cp._id,
    milestone: cp.milestone || "Payment",
    amount: Number(cp.amount) || 0,
    paidAmount: Number(cp.paidAmount) || 0,
    mode: cp.paymentMode || "Razorpay Link",
    transactionId: cp.transactionId || "",
    financeStatus:
      cp.financeStatus === "approved" || cp.financeStatus === "pending_approval"
        ? cp.financeStatus
        : "none",
    date: cp.paidDate
      ? String(cp.paidDate).split("T")[0]
      : cp.dueDate
      ? String(cp.dueDate).split("T")[0]
      : op?.createdAt
      ? String(op.createdAt).split("T")[0]
      : "",
  }));

  const uniqueVendors = Array.from(new Set(services.map((s) => s.vendorName).filter(Boolean)));
  const pendingPay = customerPayments.find((cp: any) => cp.paymentLink && cp.status !== "paid");
  const websiteBase =
    (typeof process !== "undefined" && process.env.NEXT_PUBLIC_FRONTEND_URL && !process.env.NEXT_PUBLIC_FRONTEND_URL.includes("localhost")
      ? process.env.NEXT_PUBLIC_FRONTEND_URL.replace(/\/$/, "")
      : "https://letslivetours.com");

  const custLead = op?.customers?.[0] || op?.customer || {};
  const rosterAdults = travellers.filter((t) => t.type === "adult").length;
  const rosterChildren = travellers.filter((t) => t.type === "child").length;
  const rosterInfants = travellers.filter((t) => t.type === "infant").length;
  const resolvedAdults = Math.max(1, Number(meta.adultsCount ?? custLead.adults) || 0, rosterAdults);
  const resolvedChildren = Math.max(0, Number(meta.childrenCount ?? custLead.children) || 0, rosterChildren);
  const resolvedInfants = Math.max(0, Number(meta.infantsCount ?? custLead.infants) || 0, rosterInfants);
  const resolvedPax = Math.max(
    1,
    Number(meta.paxCount ?? custLead.pax) || 0,
    resolvedAdults + resolvedChildren + resolvedInfants,
    travellers.length
  );

  return {
    id: op?.operationId || op?._id || "MB",
    shortCode: op?.operationId || op?._id || "",
    serviceType: primaryType,
    title: meta.title || op?.destination || firstService?.title || op?.operationId || "Micro Booking",
    guestName: leadName,
    guestPhone,
    guestEmail,
    pax: resolvedPax,
    adults: resolvedAdults,
    children: resolvedChildren,
    infants: resolvedInfants,
    travellers,
    serviceDate: op?.travelDates?.start ? String(op.travelDates.start).split("T")[0] : (firstService?.serviceDate || ""),
    endDate: op?.travelDates?.end ? String(op.travelDates.end).split("T")[0] : undefined,
    status: statusMap[op?.status] || "confirmed",
    salesperson: op?.salesperson ? `${op.salesperson.firstName || ""} ${op.salesperson.lastName || ""}`.trim() : "",
    opsAssignee: op?.assignedTo ? `${op.assignedTo.firstName || ""} ${op.assignedTo.lastName || ""}`.trim() : "",
    vendorName: uniqueVendors.length > 1 ? `Multiple Vendors (${uniqueVendors.length})` : (uniqueVendors[0] || "Direct Vendor"),
    sellingPrice:
      services.reduce((s, x) => s + x.sellingPrice, 0) ||
      Number(op?.sellingPrice) ||
      customerPayments.reduce((s, cp: any) => s + (Number(cp.amount) || 0), 0),
    vendorCost: Number(op?.totalVendorCost) || services.reduce((s, x) => s + x.vendorCost, 0),
    vendorPaid: services.reduce((s, x) => s + (x.vendorPaid || 0), 0),
    paymentLink:
      pendingPay?.paymentLink ||
      `${websiteBase}/micro-booking/${op?._id}${op?.publicToken ? `?token=${op.publicToken}` : ""}`,
    createdAt: op?.createdAt || new Date().toISOString(),
    heroImage: meta.heroImage || "",
    galleryImages: collectImages(meta.galleryImages),
    details: firstService?.details || {},
    services,
    customerPayments: mappedPayments,
    invoiceNumber: op?.taxInvoice?.invoiceNumber,
    invoiceDate: op?.taxInvoice?.invoiceDate,
    placeOfSupply: meta.placeOfSupply || op?.taxInvoice?.placeOfSupply,
    customerGstin: meta.customerGstin || op?.taxInvoice?.customerGstin,
    billingAddress: meta.billingAddress || op?.taxInvoice?.billingAddress,
    notes: meta.notes,
  };
}
