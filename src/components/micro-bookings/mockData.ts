export type MicroServiceType = "flight" | "hotel" | "activity" | "train" | "cab";

export type MicroBookingStatus =
  | "draft"
  | "confirmed"
  | "voucher-issued"
  | "in-progress"
  | "completed";

export interface MicroCustomerPayment {
  id: string;
  milestone: string;
  amount: number;
  paidAmount: number;
  mode: string;
  transactionId: string;
  financeStatus: "none" | "pending_approval" | "approved";
  date: string;
}

export interface MicroBookingRecord {
  id: string;
  shortCode: string;
  serviceType: MicroServiceType;
  title: string;
  guestName: string;
  guestPhone: string;
  guestEmail: string;
  pax: number;
  serviceDate: string;
  status: MicroBookingStatus;
  salesperson: string;
  opsAssignee: string;
  vendorName: string;
  sellingPrice: number;
  vendorCost: number;
  vendorPaid: number;
  paymentLink: string;
  createdAt: string;
  details: Record<string, string>;
  customerPayments: MicroCustomerPayment[];
  notes?: string;
}

export const SERVICE_CONFIG: Record<
  MicroServiceType,
  {
    label: string;
    shortLabel: string;
    badgeClass: string;
    iconBgClass: string;
    description: string;
    refLabel: string;
  }
> = {
  activity: {
    label: "Single Activity / Sightseeing",
    shortLabel: "Activity",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    iconBgClass: "bg-amber-100 text-amber-700",
    description: "Date, time slot, inclusions & QR/ticket code",
    refLabel: "Ticket / QR Code",
  },
  hotel: {
    label: "Standalone Hotel",
    shortLabel: "Hotel",
    badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200",
    iconBgClass: "bg-indigo-100 text-indigo-700",
    description: "Dates, room categories, meal plan & confirmation #",
    refLabel: "Confirmation #",
  },
  flight: {
    label: "Flight E-Ticket",
    shortLabel: "Flight",
    badgeClass: "bg-sky-50 text-sky-800 border-sky-200",
    iconBgClass: "bg-sky-100 text-sky-700",
    description: "Airline, PNR, schedule, baggage & seat numbers",
    refLabel: "Airline PNR",
  },
  train: {
    label: "Train Ticket",
    shortLabel: "Train",
    badgeClass: "bg-orange-50 text-orange-800 border-orange-200",
    iconBgClass: "bg-orange-100 text-orange-700",
    description: "Train name/no, PNR, class & coach/berth",
    refLabel: "IRCTC PNR",
  },
  cab: {
    label: "Cabs & Transfers",
    shortLabel: "Cab / Transfer",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
    iconBgClass: "bg-emerald-100 text-emerald-700",
    description: "Pickup/drop, vehicle type & driver details",
    refLabel: "Dispatch Ref",
  },
};

export const INITIAL_MICRO_BOOKINGS: MicroBookingRecord[] = [
  {
    id: "MB-2026-0104",
    shortCode: "m/mb0104",
    serviceType: "flight",
    title: "IndiGo 6E-5312 · Bengaluru (BLR) → Mumbai (BOM)",
    guestName: "Rohan Mehta",
    guestPhone: "+91 98201 44512",
    guestEmail: "rohan.mehta@gmail.com",
    pax: 2,
    serviceDate: "2026-12-18",
    status: "voucher-issued",
    salesperson: "Shubham Verma",
    opsAssignee: "Aditi Rao",
    vendorName: "TBO Air Desk",
    sellingPrice: 14800,
    vendorCost: 13150,
    vendorPaid: 13150,
    paymentLink: "https://rzp.io/l/mb-0104-preview",
    createdAt: "2026-12-06T10:15:00Z",
    details: {
      airline: "IndiGo",
      flightNumber: "6E-5312",
      pnr: "K8X9PQ",
      from: "Bengaluru (BLR) T1",
      to: "Mumbai (BOM) T2",
      schedule: "18 Dec 2026 · 07:15 AM → 09:05 AM",
      baggage: "15 kg Check-in · 7 kg Cabin",
      seats: "14A (Window), 14B (Middle)",
      cabinClass: "Economy Flex",
    },
    customerPayments: [
      {
        id: "CP-104-1",
        milestone: "Full Airfare Payment",
        amount: 14800,
        paidAmount: 14800,
        mode: "Razorpay Link",
        transactionId: "pay_Q78xK21m9",
        financeStatus: "approved",
        date: "2026-12-06",
      },
    ],
    notes: "Web check-in completed; boarding passes attached in client link.",
  },
  {
    id: "MB-2026-0103",
    shortCode: "m/mb0103",
    serviceType: "hotel",
    title: "Taj Fort Aguada Resort & Spa, North Goa",
    guestName: "Ananya Iyer",
    guestPhone: "+91 99002 71820",
    guestEmail: "ananya.iyer@outlook.com",
    pax: 4,
    serviceDate: "2026-12-24",
    status: "confirmed",
    salesperson: "Aditi Rao",
    opsAssignee: "Bhushan Thakare",
    vendorName: "Taj Direct Contracting",
    sellingPrice: 38500,
    vendorCost: 33000,
    vendorPaid: 20000,
    paymentLink: "https://rzp.io/l/mb-0103-preview",
    createdAt: "2026-12-05T14:20:00Z",
    details: {
      hotelName: "Taj Fort Aguada Resort & Spa",
      city: "Sinquerim, North Goa",
      checkIn: "24 Dec 2026 (02:00 PM)",
      checkOut: "26 Dec 2026 (11:00 AM)",
      nights: "2 Nights",
      roomCategories: "2x Superior Garden View Room",
      mealPlan: "MAP (Breakfast & Dinner)",
      confirmationNo: "TAJ-884210-GOI",
    },
    customerPayments: [
      {
        id: "CP-103-1",
        milestone: "Advance Room Lock-in",
        amount: 20000,
        paidAmount: 20000,
        mode: "UPI / QR",
        transactionId: "UPI-634190822",
        financeStatus: "approved",
        date: "2026-12-05",
      },
      {
        id: "CP-103-2",
        milestone: "Pre Check-in Balance",
        amount: 18500,
        paidAmount: 0,
        mode: "Razorpay Link",
        transactionId: "",
        financeStatus: "none",
        date: "2026-12-20",
      },
    ],
    notes: "Requested interconnected rooms if available at check-in.",
  },
  {
    id: "MB-2026-0101",
    shortCode: "m/mb0101",
    serviceType: "activity",
    title: "Burj Khalifa At The Top (Level 124 & 125)",
    guestName: "Divya Gulecha",
    guestPhone: "+91 98449 71329",
    guestEmail: "divyaanglejain@gmail.com",
    pax: 6,
    serviceDate: "2026-12-29",
    status: "voucher-issued",
    salesperson: "Bhushan Thakare",
    opsAssignee: "Aditi Rao",
    vendorName: "Rayna Tours UAE",
    sellingPrice: 18600,
    vendorCost: 15200,
    vendorPaid: 15200,
    paymentLink: "https://rzp.io/l/mb-0101-preview",
    createdAt: "2026-12-06T08:40:00Z",
    details: {
      activityName: "Burj Khalifa At The Top — Prime Sunset Slot",
      venue: "Dubai Mall Lower Ground Entrance, UAE",
      date: "29 Dec 2026",
      timeSlot: "05:30 PM – 07:00 PM (Prime Hours)",
      inclusions: "Fast-track elevator, Level 124 & 125 observation deck, telescope access, complimentary Wi-Fi",
      ticketCode: "EMAAR-992841-DXB",
    },
    customerPayments: [
      {
        id: "CP-101-1",
        milestone: "Full Activity Pass (6 Guests)",
        amount: 18600,
        paidAmount: 18600,
        mode: "Razorpay Link",
        transactionId: "pay_Q77bP91z3",
        financeStatus: "approved",
        date: "2026-12-06",
      },
    ],
    notes: "QR entry pass valid 15 mins prior to selected time slot.",
  },
  {
    id: "MB-2026-0102",
    shortCode: "m/mb0102",
    serviceType: "train",
    title: "20643 Vande Bharat Express · MAS → CBE",
    guestName: "Karthik Nair",
    guestPhone: "+91 94441 88219",
    guestEmail: "karthik.n@yahoo.com",
    pax: 2,
    serviceDate: "2026-12-14",
    status: "in-progress",
    salesperson: "Sushil Kumar",
    opsAssignee: "Sushil Kumar",
    vendorName: "IRCTC Corporate Desk",
    sellingPrice: 5600,
    vendorCost: 4920,
    vendorPaid: 4920,
    paymentLink: "https://rzp.io/l/mb-0102-preview",
    createdAt: "2026-12-06T11:30:00Z",
    details: {
      trainNameNo: "20643 · MGR Chennai Ctrl – Coimbatore Vande Bharat Exp",
      pnr: "452-8891034",
      from: "Chennai Central (MAS)",
      to: "Coimbatore Jn (CBE)",
      schedule: "14 Dec 2026 · 02:15 PM → 08:15 PM",
      travelClass: "Executive Chair Car (EC)",
      coachBerth: "Coach E1 · Seats 12 (Window), 13 (Aisle)",
    },
    customerPayments: [
      {
        id: "CP-102-1",
        milestone: "Full Train Fare (Manual NEFT)",
        amount: 5600,
        paidAmount: 5600,
        mode: "Bank Transfer (NEFT)",
        transactionId: "HDFCN449182019",
        financeStatus: "pending_approval",
        date: "2026-12-06",
      },
    ],
    notes: "Awaiting Finance verification for NEFT UTR before releasing WhatsApp link.",
  },
  {
    id: "MB-2026-0105",
    shortCode: "m/mb0105",
    serviceType: "cab",
    title: "CMB Airport Pickup → Nuwara Eliya Private Van",
    guestName: "Suresh Krishnan",
    guestPhone: "+91 97110 23901",
    guestEmail: "suresh.k@company.in",
    pax: 5,
    serviceDate: "2026-12-21",
    status: "confirmed",
    salesperson: "Shubham Verma",
    opsAssignee: "Aditi Rao",
    vendorName: "Lanka Chauffeur Fleet",
    sellingPrice: 12000,
    vendorCost: 9800,
    vendorPaid: 0,
    paymentLink: "https://rzp.io/l/mb-0105-preview",
    createdAt: "2026-12-06T15:05:00Z",
    details: {
      pickup: "Bandaranaike Intl Airport (CMB) Arrival Gate 2",
      drop: "The Grand Hotel, Nuwara Eliya",
      dateTime: "21 Dec 2026 · 09:30 AM (Flight Sync: UL-132)",
      vehicleType: "AC Toyota KDH Highroof Van (9-Seater)",
      driverName: "Chaminda Perera",
      driverPhone: "+94 77 412 8890",
      vehicleNumber: "WP-CAA-4920",
      dispatchRef: "CAB-CMB-4920",
    },
    customerPayments: [
      {
        id: "CP-105-1",
        milestone: "Advance Dispatch Deposit",
        amount: 5000,
        paidAmount: 5000,
        mode: "UPI / QR",
        transactionId: "UPI-634901221",
        financeStatus: "approved",
        date: "2026-12-06",
      },
      {
        id: "CP-105-2",
        milestone: "Balance Before Pickup",
        amount: 7000,
        paidAmount: 0,
        mode: "Razorpay Link",
        transactionId: "",
        financeStatus: "none",
        date: "2026-12-21",
      },
    ],
    notes: "Driver will carry placard with guest name outside Gate 2.",
  },
];

const STORAGE_KEY = "letslive_micro_bookings_ui_preview_v1";

export function loadPreviewMicroBookings(): MicroBookingRecord[] {
  if (typeof window === "undefined") return INITIAL_MICRO_BOOKINGS;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_MICRO_BOOKINGS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_MICRO_BOOKINGS;
  } catch {
    return INITIAL_MICRO_BOOKINGS;
  }
}

export function savePreviewMicroBookings(items: MicroBookingRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota issues in preview mode
  }
}

export function resetPreviewMicroBookings(): MicroBookingRecord[] {
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {}
  }
  return INITIAL_MICRO_BOOKINGS;
}

export function computeMicroFinancials(b: MicroBookingRecord) {
  const paid = b.customerPayments.reduce((s, p) => s + (p.paidAmount || 0), 0);
  const pending = Math.max(0, b.sellingPrice - paid);
  const profit = b.sellingPrice - b.vendorCost;
  const profitMargin = b.sellingPrice > 0 ? Math.round((profit / b.sellingPrice) * 100) : 0;
  const hasPendingApproval = b.customerPayments.some((p) => p.financeStatus === "pending_approval");
  const paymentState: "paid" | "partial" | "pending" =
    paid >= b.sellingPrice ? "paid" : paid > 0 ? "partial" : "pending";
  const primaryRef =
    b.details.pnr ||
    b.details.confirmationNo ||
    b.details.ticketCode ||
    b.details.dispatchRef ||
    b.id;

  return { paid, pending, profit, profitMargin, hasPendingApproval, paymentState, primaryRef };
}
