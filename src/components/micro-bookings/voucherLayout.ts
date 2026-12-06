import {
  MicroBookingRecord,
  MicroServiceItem,
  SERVICE_CONFIG,
  computeMicroFinancials,
  getServicesList,
  getTravellersList,
} from "./mockData";
import { formatDate } from "@/lib/utils";

export interface MicroVoucherViewModel {
  heroImage: string;
  badgeText: string;
  headline: string;
  subtitle: string;
  priceText: string;
  priceSubline: string;
  rightPills: { label: string; value: string }[];
  specs4: { label: string; value: string }[];
  primarySectionTitle: string;
  primaryCards: { eyebrow: string; title: string; subtitle: string; stars?: number }[];
  chipsSectionTitle: string;
  chips: string[];
  bulletsSectionTitle: string;
  bulletsLeft: string[];
  bulletsRight: string[];
  qrSeed: string;
  refCode: string;
}

const HERO_IMAGES_BY_TYPE: Record<string, string> = {
  flight: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&q=80",
  hotel: "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=1200&q=80",
  activity: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=1200&q=80",
  train: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=1200&q=80",
  cab: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=1200&q=80",
};

function buildSingleServiceModel(
  b: MicroBookingRecord,
  srv: MicroServiceItem,
  isSubVoucher: boolean
): MicroVoucherViewModel {
  const cfg = SERVICE_CONFIG[srv.serviceType];
  const fin = computeMicroFinancials(b);
  const travellers = getTravellersList(b);
  const d = srv.details || {};
  const formattedDate = srv.serviceDate ? formatDate(srv.serviceDate) : "TBD";

  const amount = isSubVoucher ? srv.sellingPrice : fin.sellingTotal;
  const priceText = `INR ${Math.round(amount || 0).toLocaleString("en-IN")}`;
  const paidText = `INR ${Math.round(fin.paid).toLocaleString("en-IN")}`;
  const dueText = `INR ${Math.round(fin.pending).toLocaleString("en-IN")}`;
  const paymentSummary = isSubVoucher
    ? `Part of Booking #${b.id} · Service Ref: ${srv.referenceCode}`
    : fin.pending > 0
    ? `Paid ${paidText} · Balance Due ${dueText} · #${b.id}`
    : `Paid in full (${paidText}) · #${b.id}`;

  const guestNamesShort = travellers
    .slice(0, 3)
    .map((t) => t.name)
    .join(", ") + (travellers.length > 3 ? ` +${travellers.length - 3} more` : "");

  const priceSubline = `${travellers.length} ${travellers.length === 1 ? "Guest" : "Guests"} (${guestNamesShort}) · ${paymentSummary}`;

  const rightPills = [
    { label: cfg.refLabel, value: srv.referenceCode || fin.primaryRef },
    { label: "Service Date", value: formattedDate },
  ];

  const travellerBullets = travellers.slice(0, 4).map(
    (t, i) => `${i + 1}. ${t.name} (${t.type}${t.age ? `, ${t.age}y` : ""})${t.idNumber ? ` · ID: ${t.idNumber}` : ""}`
  );
  if (travellers.length > 4) {
    travellerBullets.push(`+ ${travellers.length - 4} more accompanying guest(s)`);
  }

  const baseRightBullets = [
    `Booking Ref: ${b.id} (${b.status.replace("-", " ").toUpperCase()})`,
    `Supplier: ${srv.vendorName}`,
    `24/7 Support: +91 77700 88466`,
    `Email: info@letslivetours.com`,
    ...travellerBullets.slice(0, 2),
  ];

  if (srv.serviceType === "flight") {
    return {
      heroImage: HERO_IMAGES_BY_TYPE.flight,
      badgeText: `FLIGHT E-TICKET · ${travellers.length} ${travellers.length === 1 ? "PASSENGER" : "PASSENGERS"}`,
      headline: `${d.airline || "Flight"} ${d.flightNumber || ""} · ${d.from || "Origin"} → ${d.to || "Dest"}`.trim(),
      subtitle: `${d.schedule || formattedDate} · PNR: ${d.pnr || srv.referenceCode}`,
      priceText,
      priceSubline,
      rightPills,
      specs4: [
        { label: "Airline & Flight", value: `${d.airline || "—"} ${d.flightNumber || ""}`.trim() },
        { label: "Cabin Class", value: d.cabinClass || "Economy" },
        { label: "Baggage", value: d.baggage || "15kg + 7kg" },
        { label: "Seat Assignment", value: d.seats || "At Check-in" },
      ],
      primarySectionTitle: "FLIGHT SECTOR & SCHEDULE",
      primaryCards: [
        {
          eyebrow: `DEPARTURE · ${formattedDate}`,
          title: d.from || "Departure Airport",
          subtitle: d.schedule || "Confirmed Departure",
        },
        {
          eyebrow: `ARRIVAL · PNR ${d.pnr || srv.referenceCode}`,
          title: d.to || "Arrival Airport",
          subtitle: `${d.airline || "Airline"} ${d.flightNumber || ""} · ${d.cabinClass || "Economy"}`,
        },
      ],
      chipsSectionTitle: "PASSENGERS & TICKET HIGHLIGHTS",
      chips: [
        `PNR: ${d.pnr || srv.referenceCode}`,
        d.baggage || "Check-in Baggage",
        d.seats ? `Seats: ${d.seats}` : "Web Check-in Ready",
        ...travellers.map((t) => t.name),
      ],
      bulletsSectionTitle: "PASSENGERS & BOARDING RULES",
      bulletsLeft: [
        ...travellerBullets,
        "Report 2h (Dom) / 3h (Intl) before departure",
      ].slice(0, 5),
      bulletsRight: baseRightBullets,
      qrSeed: `${b.id}-${srv.id}-${srv.referenceCode}`,
      refCode: srv.referenceCode,
    };
  }

  if (srv.serviceType === "hotel") {
    return {
      heroImage: HERO_IMAGES_BY_TYPE.hotel,
      badgeText: `${(d.nights || "STAY").toUpperCase()} · STANDALONE HOTEL`,
      headline: d.hotelName || srv.title,
      subtitle: `${d.city || "Hotel Stay"} · ${d.roomCategories || "Confirmed Room"} · Conf: ${d.confirmationNo || srv.referenceCode}`,
      priceText,
      priceSubline,
      rightPills,
      specs4: [
        { label: "Duration", value: d.nights || "Confirmed Stay" },
        { label: "Meal Plan", value: d.mealPlan || "Room Only" },
        { label: "Rooms", value: d.roomCategories || "Standard Room" },
        { label: "Confirmation #", value: d.confirmationNo || srv.referenceCode },
      ],
      primarySectionTitle: "ACCOMMODATION & STAY DATES",
      primaryCards: [
        {
          eyebrow: "CHECK-IN DETAILS",
          title: d.checkIn || formattedDate,
          subtitle: `${d.hotelName || srv.title} · ${d.city || ""}`,
          stars: 5,
        },
        {
          eyebrow: "CHECK-OUT & ROOMING",
          title: d.checkOut || "Standard 11:00 AM",
          subtitle: `${d.roomCategories || "Reserved Room"} · ${d.mealPlan || ""}`,
          stars: 5,
        },
      ],
      chipsSectionTitle: "GUESTS & STAY INCLUSIONS",
      chips: [
        d.roomCategories || "Reserved Room",
        d.mealPlan || "Breakfast Plan",
        d.nights || "Confirmed Nights",
        `Conf: ${d.confirmationNo || srv.referenceCode}`,
        ...travellers.map((t) => t.name),
      ],
      bulletsSectionTitle: "CHECK-IN TERMS & REGISTERED GUESTS",
      bulletsLeft: [
        ...travellerBullets,
        "Original Photo ID required for all guests at check-in",
      ].slice(0, 5),
      bulletsRight: baseRightBullets,
      qrSeed: `${b.id}-${srv.id}-${srv.referenceCode}`,
      refCode: srv.referenceCode,
    };
  }

  if (srv.serviceType === "activity") {
    const inclusionChips = (d.inclusions || "Priority Entry, Guided Experience")
      .split(/[,·•]/)
      .map((s) => s.trim())
      .filter(Boolean);

    return {
      heroImage: HERO_IMAGES_BY_TYPE.activity,
      badgeText: `SINGLE ACTIVITY · ${travellers.length} ${travellers.length === 1 ? "PASS" : "PASSES"}`,
      headline: d.activityName || srv.title,
      subtitle: `${d.venue || "Attraction Venue"} · ${d.date || formattedDate} · ${d.timeSlot || "Timed Slot"}`,
      priceText,
      priceSubline,
      rightPills,
      specs4: [
        { label: "Event Date", value: d.date || formattedDate },
        { label: "Time Slot", value: d.timeSlot || "Confirmed Slot" },
        { label: "Guests", value: `${travellers.length} ${travellers.length === 1 ? "Guest" : "Guests"}` },
        { label: "Ticket / QR Code", value: d.ticketCode || srv.referenceCode },
      ],
      primarySectionTitle: "VENUE & ENTRY TIMINGS",
      primaryCards: [
        {
          eyebrow: "EXPERIENCE & VENUE",
          title: d.venue || "Activity Venue",
          subtitle: d.activityName || srv.title,
        },
        {
          eyebrow: "TIMED ENTRY & PASS CODE",
          title: d.timeSlot || formattedDate,
          subtitle: `Ticket Code: ${d.ticketCode || srv.referenceCode} · ${travellers.length} Pass(es)`,
        },
      ],
      chipsSectionTitle: "EXPERIENCE INCLUSIONS & PASS HOLDERS",
      chips: [...inclusionChips, `QR: ${d.ticketCode || srv.referenceCode}`, ...travellers.map((t) => t.name)],
      bulletsSectionTitle: "REPORTING & PASS TERMS",
      bulletsLeft: [
        ...travellerBullets,
        "Arrive 20 mins prior to slot with digital QR pass",
      ].slice(0, 5),
      bulletsRight: baseRightBullets,
      qrSeed: `${b.id}-${srv.id}-${srv.referenceCode}`,
      refCode: srv.referenceCode,
    };
  }

  if (srv.serviceType === "train") {
    return {
      heroImage: HERO_IMAGES_BY_TYPE.train,
      badgeText: `RAIL E-TICKET · ${d.travelClass || "RESERVED"}`,
      headline: d.trainNameNo || srv.title,
      subtitle: `${d.from || "Origin"} → ${d.to || "Destination"} · IRCTC PNR: ${d.pnr || srv.referenceCode}`,
      priceText,
      priceSubline,
      rightPills,
      specs4: [
        { label: "IRCTC PNR", value: d.pnr || srv.referenceCode },
        { label: "Travel Class", value: d.travelClass || "Reserved" },
        { label: "Coach & Berth", value: d.coachBerth || "Confirmed" },
        { label: "Passengers", value: `${travellers.length} Passenger(s)` },
      ],
      primarySectionTitle: "RAILWAY SECTOR & BERTH DETAILS",
      primaryCards: [
        {
          eyebrow: `BOARDING · ${formattedDate}`,
          title: d.from || "Boarding Station",
          subtitle: d.schedule || "Confirmed Train Timing",
        },
        {
          eyebrow: `COACH & SEATS · PNR ${d.pnr || srv.referenceCode}`,
          title: d.to || "Destination Station",
          subtitle: `${d.coachBerth || "Coach/Berth Confirmed"} · ${d.travelClass || ""}`,
        },
      ],
      chipsSectionTitle: "PASSENGERS & COACH HIGHLIGHTS",
      chips: [
        `PNR: ${d.pnr || srv.referenceCode}`,
        d.travelClass || "Reserved Class",
        d.coachBerth || "Confirmed Berths",
        ...travellers.map((t) => t.name),
      ],
      bulletsSectionTitle: "BOARDING RULES & PASSENGERS",
      bulletsLeft: [
        ...travellerBullets,
        "Carry original Govt. Photo ID for TTE verification",
      ].slice(0, 5),
      bulletsRight: baseRightBullets,
      qrSeed: `${b.id}-${srv.id}-${srv.referenceCode}`,
      refCode: srv.referenceCode,
    };
  }

  return {
    heroImage: HERO_IMAGES_BY_TYPE.cab,
    badgeText: `PRIVATE TRANSFER · ${d.vehicleType || "DISPATCHED"}`,
    headline: `${d.pickup || "Pickup"} → ${d.drop || "Drop"}`,
    subtitle: `${d.dateTime || formattedDate} · ${d.vehicleType || "Private Cab"}`,
    priceText,
    priceSubline,
    rightPills,
    specs4: [
      { label: "Vehicle Type", value: d.vehicleType || "AC Private Cab" },
      { label: "Driver Name", value: d.driverName || "Assigned" },
      { label: "Driver Contact", value: d.driverPhone || "Shared on Link" },
      { label: "Vehicle Plate", value: d.vehicleNumber || srv.referenceCode },
    ],
    primarySectionTitle: "PICKUP, DROP & CHAUFFEUR DETAILS",
    primaryCards: [
      {
        eyebrow: "PICKUP LOCATION & TIME",
        title: d.pickup || "Pickup Point",
        subtitle: d.dateTime || formattedDate,
      },
      {
        eyebrow: "DROP DESTINATION & VEHICLE",
        title: d.drop || "Drop Point",
        subtitle: `${d.vehicleType || "AC Vehicle"} · Driver: ${d.driverName || "Assigned"}`,
      },
    ],
    chipsSectionTitle: "TRANSFER INCLUSIONS & PASSENGERS",
    chips: [
      d.vehicleType || "Private AC Cab",
      `Driver: ${d.driverName || "Confirmed"}`,
      d.vehicleNumber ? `Plate: ${d.vehicleNumber}` : "GPS Tracked",
      "Fuel, Tolls & Parking Included",
      ...travellers.map((t) => t.name),
    ],
    bulletsSectionTitle: "CHAUFFEUR DISPATCH & GUEST ROSTER",
    bulletsLeft: [
      ...travellerBullets,
      `Driver: ${d.driverName || "Chauffeur"} (${d.driverPhone || "+91 77700 88466"})`,
    ].slice(0, 5),
    bulletsRight: baseRightBullets,
    qrSeed: `${b.id}-${srv.id}-${srv.referenceCode}`,
    refCode: srv.referenceCode,
  };
}

export function buildMicroVoucherViewModel(
  b: MicroBookingRecord,
  serviceId?: string
): MicroVoucherViewModel {
  const services = getServicesList(b);
  const travellers = getTravellersList(b);
  const fin = computeMicroFinancials(b);

  if (serviceId) {
    const target = services.find((s) => s.id === serviceId);
    if (target) {
      return buildSingleServiceModel(b, target, services.length > 1);
    }
  }

  if (services.length <= 1) {
    return buildSingleServiceModel(b, services[0], false);
  }

  // COMBO / MIX-AND-MATCH CONSOLIDATED POSTER VOUCHER
  const primaryHeroType =
    services.find((s) => s.serviceType === "hotel")?.serviceType ||
    services.find((s) => s.serviceType === "activity")?.serviceType ||
    services[0].serviceType;

  const typeLabels = fin.uniqueServiceTypes.map((t) => SERVICE_CONFIG[t].shortLabel.toUpperCase());
  const formattedStart = b.serviceDate ? formatDate(b.serviceDate) : "TBD";
  const formattedEnd = b.endDate ? ` – ${formatDate(b.endDate)}` : "";
  const priceText = `INR ${Math.round(fin.sellingTotal).toLocaleString("en-IN")}`;
  const paidText = `INR ${Math.round(fin.paid).toLocaleString("en-IN")}`;
  const dueText = `INR ${Math.round(fin.pending).toLocaleString("en-IN")}`;

  const hotelSrv = services.find((s) => s.serviceType === "hotel");
  const flightSrv = services.find((s) => s.serviceType === "flight");
  const actCount = services.filter((s) => s.serviceType === "activity").length;
  const cabOrTrainCount = services.filter((s) => s.serviceType === "cab" || s.serviceType === "train").length;

  const primaryCards = services.slice(0, 4).map((srv) => {
    const cfg = SERVICE_CONFIG[srv.serviceType];
    const d = srv.details || {};
    let sub = `${formatDate(srv.serviceDate)} · Ref: ${srv.referenceCode}`;
    if (srv.serviceType === "flight") {
      sub = `${d.schedule || formatDate(srv.serviceDate)} · PNR: ${srv.referenceCode}`;
    } else if (srv.serviceType === "hotel") {
      sub = `${d.roomCategories || "Confirmed Room"} · ${d.mealPlan || ""} · Conf: ${srv.referenceCode}`;
    } else if (srv.serviceType === "activity") {
      sub = `${d.date || formatDate(srv.serviceDate)} · ${d.timeSlot || ""} · QR: ${srv.referenceCode}`;
    }
    return {
      eyebrow: `${cfg.shortLabel.toUpperCase()} · ${srv.vendorName.toUpperCase()}`,
      title: srv.title,
      subtitle: sub,
      stars: srv.serviceType === "hotel" ? 5 : undefined,
    };
  });

  const chips = [
    ...services.map((s) => `${SERVICE_CONFIG[s.serviceType].shortLabel}: ${s.referenceCode}`),
    ...(hotelSrv?.details.mealPlan ? [hotelSrv.details.mealPlan] : []),
    ...(flightSrv?.details.baggage ? [flightSrv.details.baggage] : []),
  ];

  const travellerLines = travellers.slice(0, 4).map(
    (t, i) =>
      `${i + 1}. ${t.name} (${t.type}${t.age ? `, ${t.age}y` : ""})${t.idNumber ? ` · ID: ${t.idNumber}` : ""}`
  );
  if (travellers.length > 4) {
    travellerLines.push(`+ ${travellers.length - 4} more traveller(s)`);
  }

  return {
    heroImage: HERO_IMAGES_BY_TYPE[primaryHeroType],
    badgeText: `MIX & MATCH COMBO · ${typeLabels.join(" + ")}`,
    headline: b.title,
    subtitle: `${travellers.length} Guests · ${services.length} Confirmed Services · ${formattedStart}${formattedEnd}`,
    priceText,
    priceSubline: `${b.guestName} · ${fin.pending > 0 ? `Paid ${paidText} · Due ${dueText}` : `Paid in full (${paidText})`} · #${b.id}`,
    rightPills: [
      { label: "Master Ref", value: b.id },
      { label: "Travel Dates", value: `${formattedStart}${formattedEnd}` },
    ],
    specs4: [
      { label: "Total Services", value: `${services.length} Booked Items` },
      { label: "Travellers", value: `${travellers.length} Guests` },
      {
        label: "Stay / Flights",
        value: hotelSrv
          ? hotelSrv.details.nights || "Hotel Included"
          : flightSrv
          ? flightSrv.details.pnr
          : "Standalone",
      },
      {
        label: "Activities / Transit",
        value: `${actCount} Activity${actCount === 1 ? "" : "ies"}${cabOrTrainCount ? ` · ${cabOrTrainCount} Transit` : ""}`,
      },
    ],
    primarySectionTitle: "INCLUDED SERVICES & CONFIRMATION CODES",
    primaryCards,
    chipsSectionTitle: "TICKET REFS, MEALS & BAGGAGE",
    chips,
    bulletsSectionTitle: "TRAVELLER ROSTER & 24/7 CONCIERGE",
    bulletsLeft: [
      ...travellerLines,
      b.notes || "Carry valid Photo ID / Passport for all travellers",
    ].slice(0, 5),
    bulletsRight: [
      `Lead Contact: ${b.guestName} (${b.guestPhone})`,
      `Vendors Coordinated: ${fin.uniqueVendors.join(", ")}`,
      "Separate single-service vouchers also downloadable",
      "24/7 On-Trip Support: +91 77700 88466",
      "Support Email: info@letslivetours.com",
    ],
    qrSeed: `${b.id}-COMBO-${services.length}`,
    refCode: b.id,
  };
}
