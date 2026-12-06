import { MicroBookingRecord, SERVICE_CONFIG, computeMicroFinancials } from "./mockData";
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

export function buildMicroVoucherViewModel(b: MicroBookingRecord): MicroVoucherViewModel {
  const cfg = SERVICE_CONFIG[b.serviceType];
  const fin = computeMicroFinancials(b);
  const d = b.details || {};
  const formattedDate = b.serviceDate ? formatDate(b.serviceDate) : "TBD";
  const priceText = `INR ${Math.round(b.sellingPrice || 0).toLocaleString("en-IN")}`;
  const paidText = `INR ${Math.round(fin.paid).toLocaleString("en-IN")}`;
  const dueText = `INR ${Math.round(fin.pending).toLocaleString("en-IN")}`;
  const paymentSummary =
    fin.pending > 0
      ? `Paid ${paidText} · Balance Due ${dueText}`
      : `Paid in full (${paidText})`;

  const priceSubline = `${b.guestName} · ${b.pax} ${b.pax === 1 ? "Guest" : "Guests"} · ${paymentSummary} · #${b.id}`;

  const rightPills = [
    { label: cfg.refLabel, value: fin.primaryRef },
    { label: "Service Date", value: formattedDate },
  ];

  const baseRightBullets = [
    `Booking Ref: ${b.id} (${b.status.replace("-", " ").toUpperCase()})`,
    `Supplier / Partner: ${b.vendorName}`,
    `24/7 On-Trip Concierge: +91 77700 88466`,
    `Email Support: info@letslivetours.com`,
    `Carry valid Govt. Photo ID / Passport`,
  ];

  if (b.serviceType === "flight") {
    return {
      heroImage: HERO_IMAGES_BY_TYPE.flight,
      badgeText: `FLIGHT E-TICKET · ${b.pax} ${b.pax === 1 ? "PASSENGER" : "PASSENGERS"}`,
      headline: `${d.airline || "Flight"} ${d.flightNumber || ""} · ${d.from || "Origin"} → ${d.to || "Dest"}`.trim(),
      subtitle: `${d.schedule || formattedDate} · PNR: ${d.pnr || fin.primaryRef}`,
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
          eyebrow: `ARRIVAL · PNR ${d.pnr || fin.primaryRef}`,
          title: d.to || "Arrival Airport",
          subtitle: `${d.airline || "Airline"} ${d.flightNumber || ""} · ${d.cabinClass || "Economy"}`,
        },
      ],
      chipsSectionTitle: "TICKET & BAGGAGE HIGHLIGHTS",
      chips: [
        `PNR: ${d.pnr || fin.primaryRef}`,
        d.baggage || "Check-in Baggage Included",
        d.seats ? `Seats: ${d.seats}` : "Web Check-in Ready",
        `${b.pax} Passenger(s)`,
        "Instant E-Ticket",
        d.cabinClass || "Economy",
      ],
      bulletsSectionTitle: "BOARDING & IMPORTANT INFORMATION",
      bulletsLeft: [
        `Lead Passenger: ${b.guestName} (${b.guestPhone})`,
        "Report at airport 2h (Dom) / 3h (Intl) prior",
        "Web check-in recommended 24h before departure",
        b.notes || "Fare rules & changes apply as per airline policy",
        "Show digital QR voucher & Govt. ID at gate",
      ],
      bulletsRight: baseRightBullets,
      qrSeed: `${b.id}-${fin.primaryRef}`,
      refCode: fin.primaryRef,
    };
  }

  if (b.serviceType === "hotel") {
    return {
      heroImage: HERO_IMAGES_BY_TYPE.hotel,
      badgeText: `${(d.nights || "STAY").toUpperCase()} · STANDALONE HOTEL`,
      headline: d.hotelName || b.title,
      subtitle: `${d.city || "Hotel Stay"} · ${d.roomCategories || "Confirmed Room"} · Conf: ${d.confirmationNo || fin.primaryRef}`,
      priceText,
      priceSubline,
      rightPills,
      specs4: [
        { label: "Duration", value: d.nights || "Confirmed Stay" },
        { label: "Meal Plan", value: d.mealPlan || "Room Only" },
        { label: "Rooms", value: d.roomCategories || "Standard Room" },
        { label: "Confirmation #", value: d.confirmationNo || fin.primaryRef },
      ],
      primarySectionTitle: "ACCOMMODATION & STAY DATES",
      primaryCards: [
        {
          eyebrow: "CHECK-IN DETAILS",
          title: d.checkIn || formattedDate,
          subtitle: `${d.hotelName || b.title} · ${d.city || ""}`,
          stars: 5,
        },
        {
          eyebrow: "CHECK-OUT & ROOMING",
          title: d.checkOut || "Standard 11:00 AM",
          subtitle: `${d.roomCategories || "Reserved Room"} · ${d.mealPlan || ""}`,
          stars: 5,
        },
      ],
      chipsSectionTitle: "STAY INCLUSIONS & AMENITIES",
      chips: [
        d.roomCategories || "Reserved Room",
        d.mealPlan || "Breakfast Plan",
        d.nights || "Confirmed Nights",
        `Conf: ${d.confirmationNo || fin.primaryRef}`,
        `${b.pax} Guests`,
        "Guaranteed Reservation",
      ],
      bulletsSectionTitle: "CHECK-IN TERMS & SUPPORT",
      bulletsLeft: [
        `Primary Guest: ${b.guestName} (${b.guestPhone})`,
        "Original Photo ID required for all guests at check-in",
        "Early check-in / late check-out subject to availability",
        b.notes || "Hotel incidental deposit payable directly at reception",
        `Meal Plan: ${d.mealPlan || "As per booking"}`,
      ],
      bulletsRight: baseRightBullets,
      qrSeed: `${b.id}-${fin.primaryRef}`,
      refCode: fin.primaryRef,
    };
  }

  if (b.serviceType === "activity") {
    const inclusionChips = (d.inclusions || "Priority Entry, Guided Experience")
      .split(/[,·•]/)
      .map((s) => s.trim())
      .filter(Boolean);

    return {
      heroImage: HERO_IMAGES_BY_TYPE.activity,
      badgeText: `SINGLE ACTIVITY · ${b.pax} ${b.pax === 1 ? "PASS" : "PASSES"}`,
      headline: d.activityName || b.title,
      subtitle: `${d.venue || "Attraction Venue"} · ${d.date || formattedDate} · ${d.timeSlot || "Timed Slot"}`,
      priceText,
      priceSubline,
      rightPills,
      specs4: [
        { label: "Event Date", value: d.date || formattedDate },
        { label: "Time Slot", value: d.timeSlot || "Confirmed Slot" },
        { label: "Guests", value: `${b.pax} ${b.pax === 1 ? "Guest" : "Guests"}` },
        { label: "Ticket / QR Code", value: d.ticketCode || fin.primaryRef },
      ],
      primarySectionTitle: "VENUE & ENTRY TIMINGS",
      primaryCards: [
        {
          eyebrow: "EXPERIENCE & VENUE",
          title: d.venue || "Activity Venue",
          subtitle: d.activityName || b.title,
        },
        {
          eyebrow: "TIMED ENTRY & PASS CODE",
          title: d.timeSlot || formattedDate,
          subtitle: `Ticket Code: ${d.ticketCode || fin.primaryRef} · ${b.pax} Entry Pass(es)`,
        },
      ],
      chipsSectionTitle: "EXPERIENCE INCLUSIONS",
      chips: [...inclusionChips, `QR: ${d.ticketCode || fin.primaryRef}`, `${b.pax} Passes`],
      bulletsSectionTitle: "REPORTING & PASS TERMS",
      bulletsLeft: [
        `Ticket Holder: ${b.guestName} (${b.guestPhone})`,
        "Arrive 20 mins before slot time with QR pass",
        "Entry ticket is non-transferable & date/slot specific",
        b.notes || "Present digital barcode/QR at attraction turnstile",
        "Weather/operational advisories managed by concierge",
      ],
      bulletsRight: baseRightBullets,
      qrSeed: `${b.id}-${fin.primaryRef}`,
      refCode: fin.primaryRef,
    };
  }

  if (b.serviceType === "train") {
    return {
      heroImage: HERO_IMAGES_BY_TYPE.train,
      badgeText: `RAIL E-TICKET · ${d.travelClass || "RESERVED"}`,
      headline: d.trainNameNo || b.title,
      subtitle: `${d.from || "Origin"} → ${d.to || "Destination"} · IRCTC PNR: ${d.pnr || fin.primaryRef}`,
      priceText,
      priceSubline,
      rightPills,
      specs4: [
        { label: "IRCTC PNR", value: d.pnr || fin.primaryRef },
        { label: "Travel Class", value: d.travelClass || "Reserved" },
        { label: "Coach & Berth", value: d.coachBerth || "Confirmed" },
        { label: "Passengers", value: `${b.pax} Passenger(s)` },
      ],
      primarySectionTitle: "RAILWAY SECTOR & BERTH DETAILS",
      primaryCards: [
        {
          eyebrow: `BOARDING · ${formattedDate}`,
          title: d.from || "Boarding Station",
          subtitle: d.schedule || "Confirmed Train Timing",
        },
        {
          eyebrow: `COACH & SEATS · PNR ${d.pnr || fin.primaryRef}`,
          title: d.to || "Destination Station",
          subtitle: `${d.coachBerth || "Coach/Berth Confirmed"} · ${d.travelClass || ""}`,
        },
      ],
      chipsSectionTitle: "TICKET & COACH HIGHLIGHTS",
      chips: [
        `PNR: ${d.pnr || fin.primaryRef}`,
        d.travelClass || "Reserved Class",
        d.coachBerth || "Confirmed Berths",
        `${b.pax} Passenger(s)`,
        "IRCTC Authorized E-Ticket",
      ],
      bulletsSectionTitle: "BOARDING RULES & SUPPORT",
      bulletsLeft: [
        `Primary Passenger: ${b.guestName} (${b.guestPhone})`,
        "Carry original Govt. ID proof during train journey",
        "Reach boarding station at least 30 mins before departure",
        b.notes || "Standard Indian Railways cancellation rules apply",
        "Digital E-Ticket + SMS valid for TTE inspection",
      ],
      bulletsRight: baseRightBullets,
      qrSeed: `${b.id}-${fin.primaryRef}`,
      refCode: fin.primaryRef,
    };
  }

  // Cab & Transfer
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
      { label: "Vehicle Plate", value: d.vehicleNumber || fin.primaryRef },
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
    chipsSectionTitle: "TRANSFER INCLUSIONS",
    chips: [
      d.vehicleType || "Private AC Cab",
      `Driver: ${d.driverName || "Confirmed"}`,
      d.vehicleNumber ? `Plate: ${d.vehicleNumber}` : "GPS Tracked",
      `${b.pax} Passengers`,
      "Fuel, Tolls & Parking Included",
      "Airport / Hotel Meet & Greet",
    ],
    bulletsSectionTitle: "CHAUFFEUR DISPATCH & SUPPORT",
    bulletsLeft: [
      `Lead Guest: ${b.guestName} (${b.guestPhone})`,
      `Driver Contact: ${d.driverName || "Chauffeur"} (${d.driverPhone || "+91 77700 88466"})`,
      "Chauffeur waits up to 60 mins for flight arrivals",
      b.notes || "Placard meet-and-greet at designated arrival gate",
      "Direct point-to-point transfer as per schedule",
    ],
    bulletsRight: baseRightBullets,
    qrSeed: `${b.id}-${fin.primaryRef}`,
    refCode: fin.primaryRef,
  };
}
