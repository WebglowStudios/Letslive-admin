export type MicroServiceType =
  | "flight"
  | "hotel"
  | "activity"
  | "train"
  | "cab"
  | "visa"
  | "insurance"
  | "other";

export type MicroBookingStatus =
  | "quote"
  | "draft"
  | "confirmed"
  | "voucher-issued"
  | "in-progress"
  | "completed";

export interface MicroTraveller {
  id: string;
  name: string;
  firstName?: string;
  lastName?: string;
  type: "adult" | "child" | "infant";
  gender?: "male" | "female" | "other" | "";
  dob?: string;
  age?: number;
  phone?: string;
  email?: string;
  panCard?: string;
  passportNumber?: string;
  passportExpiry?: string;
  issuingCountry?: string;
  idNumber?: string;
}

export interface MicroServiceItem {
  id: string;
  serviceType: MicroServiceType;
  title: string;
  serviceDate: string;
  vendorName: string;
  sellingPrice: number;
  vendorCost: number;
  vendorPaid: number;
  referenceCode: string;
  hsnSac?: string;
  qty?: number;
  qtyUnit?: string;
  gstRate?: number;
  taxMode?: "inclusive" | "exclusive" | "none";
  logoUrl?: string;
  images?: string[];
  optionGroup?: string;
  details: Record<string, string>;
}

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
  /** Primary / lead service type, or 'combo' badge inferred when services.length > 1 */
  serviceType: MicroServiceType;
  title: string;
  guestName: string;
  guestPhone: string;
  guestEmail: string;
  pax: number;
  adults?: number;
  children?: number;
  infants?: number;
  travellers: MicroTraveller[];
  serviceDate: string;
  endDate?: string;
  status: MicroBookingStatus;
  salesperson: string;
  opsAssignee: string;
  vendorName: string;
  sellingPrice: number;
  vendorCost: number;
  vendorPaid: number;
  paymentLink: string;
  createdAt: string;
  heroImage?: string;
  galleryImages?: string[];
  details: Record<string, string>;
  services: MicroServiceItem[];
  customerPayments: MicroCustomerPayment[];
  invoiceNumber?: string;
  invoiceDate?: string;
  terms?: string;
  dueDate?: string;
  placeOfSupply?: string;
  customerGstin?: string;
  billingAddress?: string;
  tripPnr?: string;
  incentiveAmount?: number;
  notes?: string;
}

export const COMPANY_BILLING_INFO = {
  legalName: "Lets Live Tours",
  accountName: "LETS LIVE TOURS",
  addressLines: [
    "Flat No - 5, E - Wing, 1st Floor, Mauli complex, near Khandoba Temple",
    "Sukhsagar Nagar, Katraj, Pune, Maharashtra 411046, India",
  ],
  gstin: "27CTZPP7937H1ZK",
  homeStateCode: "27",
  defaultPlaceOfSupply: "Maharashtra (27)",
  phone: "+91 77700 88299",
  email: "info.letslive@gmail.com",
  website: "www.letslivetours.com",
  bank: {
    accountName: "LETS LIVE TOURS",
    accountNumber: "535305000257",
    accountType: "Current Account",
    customerId: "601846838",
    ifsc: "ICIC0005353",
    bankName: "ICICI Bank",
    branch: "Shankarsheth Road, Pune",
  },
};

export const HSN_SAC_DEFAULTS: Record<
  MicroServiceType,
  { code: string; unit: string; defaultGstRate: number; taxMode: "inclusive" | "exclusive" | "none"; label: string }
> = {
  flight: { code: "996451", unit: "Pax", defaultGstRate: 0, taxMode: "none", label: "Air Passenger Transport" },
  train: { code: "996421", unit: "Pax", defaultGstRate: 0, taxMode: "none", label: "Rail Passenger Transport" },
  hotel: { code: "996311", unit: "Night", defaultGstRate: 12, taxMode: "inclusive", label: "Hotel Accommodation" },
  cab: { code: "998559", unit: "Vehicle", defaultGstRate: 18, taxMode: "inclusive", label: "Cab / Transport Service" },
  activity: { code: "998555", unit: "Pax", defaultGstRate: 5, taxMode: "inclusive", label: "Sightseeing & Activities" },
  visa: { code: "998555", unit: "Pax", defaultGstRate: 18, taxMode: "inclusive", label: "Visa Processing & Assistance" },
  insurance: { code: "997131", unit: "Pax", defaultGstRate: 18, taxMode: "inclusive", label: "Travel & Medical Insurance" },
  other: { code: "998559", unit: "Pax", defaultGstRate: 18, taxMode: "inclusive", label: "Agency Concierge & Ancillary Services" },
};

export const INDIAN_STATES: string[] = [
  "Maharashtra (27)",
  "Delhi (07)",
  "Karnataka (29)",
  "Gujarat (24)",
  "Tamil Nadu (33)",
  "Telangana (36)",
  "West Bengal (19)",
  "Rajasthan (08)",
  "Uttar Pradesh (09)",
  "Goa (30)",
  "Kerala (32)",
  "Jammu & Kashmir (01)",
];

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
    description: "Date, time slot, inclusions & e-ticket code",
    refLabel: "Ticket / Pass Ref",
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
    label: "Transport & Transfers",
    shortLabel: "Transport",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
    iconBgClass: "bg-emerald-100 text-emerald-700",
    description: "Car, Bus, Ferry, Shared SIC, Pickup/Drop & Operator/Driver",
    refLabel: "Dispatch / Ticket Ref",
  },
  visa: {
    label: "Visa Processing & Assistance",
    shortLabel: "Visa",
    badgeClass: "bg-purple-50 text-purple-800 border-purple-200",
    iconBgClass: "bg-purple-100 text-purple-700",
    description: "Country, visa type, entry, validity, processing speed & document checklist",
    refLabel: "Application / Visa Ref",
  },
  insurance: {
    label: "Travel & Medical Insurance",
    shortLabel: "Insurance",
    badgeClass: "bg-teal-50 text-teal-800 border-teal-200",
    iconBgClass: "bg-teal-100 text-teal-700",
    description: "Insurer, plan, sum insured, coverage scope, policy dates & benefits",
    refLabel: "Policy # / Quote Ref",
  },
  other: {
    label: "Passport / Forex / eSIM / Agency Service",
    shortLabel: "Other Service",
    badgeClass: "bg-rose-50 text-rose-800 border-rose-200",
    iconBgClass: "bg-rose-100 text-rose-700",
    description: "Forex card, international eSIM, passport, airport meet & greet, attestation & concierge",
    refLabel: "Service / Booking Ref",
  },
};

export const INITIAL_MICRO_BOOKINGS: MicroBookingRecord[] = [
  {
    id: "MB-2026-0106",
    shortCode: "m/mb0106",
    serviceType: "flight",
    title: "Dubai Short Break Combo · Flights + Hotel + 2 Activities (3 Guests)",
    guestName: "Vikramaditya Kapoor",
    guestPhone: "+91 98114 55290",
    guestEmail: "vikram.kapoor@gmail.com",
    pax: 3,
    travellers: [
      { id: "TR-1", name: "Vikramaditya Kapoor", type: "adult", age: 36, phone: "+91 98114 55290", idNumber: "Z4829103" },
      { id: "TR-2", name: "Neha Kapoor", type: "adult", age: 34, idNumber: "Z4829104" },
      { id: "TR-3", name: "Reyansh Kapoor", type: "child", age: 8, idNumber: "Z8810244" },
    ],
    serviceDate: "2026-12-27",
    endDate: "2026-12-30",
    status: "voucher-issued",
    salesperson: "Shubham Verma",
    opsAssignee: "Aditi Rao",
    vendorName: "Multiple Vendors (3)",
    sellingPrice: 118500,
    vendorCost: 101200,
    vendorPaid: 82000,
    paymentLink: "https://rzp.io/l/mb-0106-combo",
    createdAt: "2026-12-06T16:10:00Z",
    details: {
      comboSummary: "1x Return Flight · 1x Hotel (3N) · 2x Sightseeing Activities",
      primarySector: "Mumbai (BOM) ↔ Dubai (DXB)",
      stayProperty: "JW Marriott Marquis Hotel Dubai (3N)",
      activitiesCount: "Burj Khalifa + Premium Desert Safari",
    },
    services: [
      {
        id: "SRV-106-1",
        serviceType: "flight",
        title: "Emirates EK-501 / EK-508 · BOM ↔ DXB (3 Pax)",
        serviceDate: "2026-12-27",
        vendorName: "TBO Air Desk",
        sellingPrice: 54000,
        vendorCost: 48600,
        vendorPaid: 48600,
        referenceCode: "EK92LM",
        details: {
          airline: "Emirates",
          flightNumber: "EK-501 / EK-508",
          pnr: "EK92LM",
          from: "Mumbai (BOM) T2",
          to: "Dubai (DXB) T3",
          schedule: "27 Dec 04:30 AM → 30 Dec 09:40 PM Return",
          baggage: "30 kg Check-in · 7 kg Cabin",
          seats: "22A, 22B, 22C",
          cabinClass: "Economy Saver",
        },
      },
      {
        id: "SRV-106-2",
        serviceType: "hotel",
        title: "JW Marriott Marquis Hotel Dubai (3 Nights)",
        serviceDate: "2026-12-27",
        vendorName: "Marriott Contracting UAE",
        sellingPrice: 46500,
        vendorCost: 38400,
        vendorPaid: 20000,
        referenceCode: "JWM-77412-DXB",
        details: {
          hotelName: "JW Marriott Marquis Hotel Dubai",
          city: "Business Bay, Dubai, UAE",
          checkIn: "27 Dec 2026 (03:00 PM)",
          checkOut: "30 Dec 2026 (12:00 PM)",
          nights: "3 Nights",
          roomCategories: "1x Deluxe Family King + Extra Bed",
          mealPlan: "CP (Daily Buffet Breakfast)",
          confirmationNo: "JWM-77412-DXB",
        },
      },
      {
        id: "SRV-106-3",
        serviceType: "activity",
        title: "Burj Khalifa At The Top (Lvl 124 & 125) · 3 Passes",
        serviceDate: "2026-12-28",
        vendorName: "Rayna Tours UAE",
        sellingPrice: 9600,
        vendorCost: 7800,
        vendorPaid: 7800,
        referenceCode: "EMAAR-66301-DXB",
        details: {
          activityName: "Burj Khalifa At The Top (Non-Prime)",
          venue: "Dubai Mall Lower Ground, Downtown Dubai",
          date: "28 Dec 2026",
          timeSlot: "11:30 AM – 01:00 PM",
          inclusions: "Fast-track elevator, Observation Deck 124 & 125, Telescope access",
          ticketCode: "EMAAR-66301-DXB",
        },
      },
      {
        id: "SRV-106-4",
        serviceType: "activity",
        title: "Premium Desert Safari with BBQ Dinner & 4x4 Pickup",
        serviceDate: "2026-12-29",
        vendorName: "Rayna Tours UAE",
        sellingPrice: 8400,
        vendorCost: 6400,
        vendorPaid: 5600,
        referenceCode: "RAYNA-SAF-2291",
        details: {
          activityName: "Red Dunes Desert Safari & BBQ Camp",
          venue: "Hotel Lobby Pickup (JW Marriott Marquis)",
          date: "29 Dec 2026",
          timeSlot: "03:00 PM – 09:30 PM",
          inclusions: "Shared 4x4 Land Cruiser, Dune Bashing, Camel Ride, BBQ Buffet, Tanoura Show",
          ticketCode: "RAYNA-SAF-2291",
        },
      },
      {
        id: "SRV-106-5",
        serviceType: "cab",
        title: "Airport Private Transfer · DXB T3 → JW Marriott Marquis",
        serviceDate: "2026-12-27",
        vendorName: "Dubai Chauffeur Fleet",
        sellingPrice: 3600,
        vendorCost: 2700,
        vendorPaid: 2700,
        referenceCode: "TRN-DXB-8812",
        details: {
          transportMode: "Private SUV / Van",
          vehicleType: "Lexus ES / GMC Yukon Private",
          sharingType: "Private",
          pickup: "Dubai Intl Airport (DXB) Terminal 3 Exit",
          drop: "JW Marriott Marquis Hotel Dubai",
          dateTime: "27 Dec 2026 · 07:15 AM (Flight Sync: EK-501)",
          driverName: "Tariq Al Mansoor",
          driverPhone: "+971 50 441 8892",
          vehicleNumber: "DXB-M-44102",
          dispatchRef: "TRN-DXB-8812",
        },
      },
    ],
    customerPayments: [
      {
        id: "CP-106-1",
        milestone: "Flight + Lock-in Advance",
        amount: 75000,
        paidAmount: 75000,
        mode: "Razorpay Link",
        transactionId: "pay_Q81mX09a4",
        financeStatus: "approved",
        date: "2026-12-06",
      },
      {
        id: "CP-106-2",
        milestone: "Hotel & Activities Balance",
        amount: 43500,
        paidAmount: 0,
        mode: "Razorpay Link",
        transactionId: "",
        financeStatus: "none",
        date: "2026-12-22",
      },
    ],
    notes: "Family booking with child extra bed confirmed; passports verified for all 3 travellers.",
  },
  {
    id: "MB-2026-0104",
    shortCode: "m/mb0104",
    serviceType: "flight",
    title: "IndiGo 6E-5312 · Bengaluru (BLR) → Mumbai (BOM)",
    guestName: "Rohan Mehta",
    guestPhone: "+91 98201 44512",
    guestEmail: "rohan.mehta@gmail.com",
    pax: 2,
    travellers: [
      { id: "TR-104-1", name: "Rohan Mehta", type: "adult", age: 31, phone: "+91 98201 44512" },
      { id: "TR-104-2", name: "Priya Mehta", type: "adult", age: 29 },
    ],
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
    services: [
      {
        id: "SRV-104-1",
        serviceType: "flight",
        title: "IndiGo 6E-5312 · Bengaluru (BLR) → Mumbai (BOM)",
        serviceDate: "2026-12-18",
        vendorName: "TBO Air Desk",
        sellingPrice: 14800,
        vendorCost: 13150,
        vendorPaid: 13150,
        referenceCode: "K8X9PQ",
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
      },
    ],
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
    travellers: [
      { id: "TR-103-1", name: "Ananya Iyer", type: "adult", age: 38 },
      { id: "TR-103-2", name: "Siddharth Iyer", type: "adult", age: 40 },
      { id: "TR-103-3", name: "Meenakshi Iyer", type: "adult", age: 64 },
      { id: "TR-103-4", name: "Raghav Iyer", type: "adult", age: 67 },
    ],
    serviceDate: "2026-12-24",
    endDate: "2026-12-26",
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
    services: [
      {
        id: "SRV-103-1",
        serviceType: "hotel",
        title: "Taj Fort Aguada Resort & Spa (2N · 2 Rooms)",
        serviceDate: "2026-12-24",
        vendorName: "Taj Direct Contracting",
        sellingPrice: 38500,
        vendorCost: 33000,
        vendorPaid: 20000,
        referenceCode: "TAJ-884210-GOI",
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
      },
    ],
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
    notes: "Requested interconnected ground-floor rooms for senior citizens.",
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
    travellers: [
      { id: "TR-101-1", name: "Divya Gulecha", type: "adult", age: 34 },
      { id: "TR-101-2", name: "Karan Gulecha", type: "adult", age: 37 },
      { id: "TR-101-3", name: "Riya Jain", type: "adult", age: 29 },
      { id: "TR-101-4", name: "Amit Jain", type: "adult", age: 32 },
      { id: "TR-101-5", name: "Suman Jain", type: "adult", age: 58 },
      { id: "TR-101-6", name: "Dev Jain", type: "child", age: 10 },
    ],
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
    services: [
      {
        id: "SRV-101-1",
        serviceType: "activity",
        title: "Burj Khalifa At The Top — Prime Sunset Slot (6 Guests)",
        serviceDate: "2026-12-29",
        vendorName: "Rayna Tours UAE",
        sellingPrice: 18600,
        vendorCost: 15200,
        vendorPaid: 15200,
        referenceCode: "EMAAR-992841-DXB",
        details: {
          activityName: "Burj Khalifa At The Top — Prime Sunset Slot",
          venue: "Dubai Mall Lower Ground Entrance, UAE",
          date: "29 Dec 2026",
          timeSlot: "05:30 PM – 07:00 PM (Prime Hours)",
          inclusions: "Fast-track elevator, Level 124 & 125 observation deck, telescope access, complimentary Wi-Fi",
          ticketCode: "EMAAR-992841-DXB",
        },
      },
    ],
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
    notes: "Entry pass valid 15 mins prior to selected time slot.",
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
    travellers: [
      { id: "TR-102-1", name: "Karthik Nair", type: "adult", age: 42 },
      { id: "TR-102-2", name: "Lakshmi Nair", type: "adult", age: 39 },
    ],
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
    services: [
      {
        id: "SRV-102-1",
        serviceType: "train",
        title: "20643 Vande Bharat Express · MAS → CBE",
        serviceDate: "2026-12-14",
        vendorName: "IRCTC Corporate Desk",
        sellingPrice: 5600,
        vendorCost: 4920,
        vendorPaid: 4920,
        referenceCode: "452-8891034",
        details: {
          trainNameNo: "20643 · MGR Chennai Ctrl – Coimbatore Vande Bharat Exp",
          pnr: "452-8891034",
          from: "Chennai Central (MAS)",
          to: "Coimbatore Jn (CBE)",
          schedule: "14 Dec 2026 · 02:15 PM → 08:15 PM",
          travelClass: "Executive Chair Car (EC)",
          coachBerth: "Coach E1 · Seats 12 (Window), 13 (Aisle)",
        },
      },
    ],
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
    title: "Port Blair → Havelock Makruzz Ferry + Island Van Transfer",
    guestName: "Suresh Krishnan",
    guestPhone: "+91 97110 23901",
    guestEmail: "suresh.k@company.in",
    pax: 5,
    travellers: [
      { id: "TR-105-1", name: "Suresh Krishnan", type: "adult", age: 45 },
      { id: "TR-105-2", name: "Deepa Krishnan", type: "adult", age: 41 },
      { id: "TR-105-3", name: "Anirudh Krishnan", type: "adult", age: 18 },
      { id: "TR-105-4", name: "Tara Krishnan", type: "child", age: 11 },
      { id: "TR-105-5", name: "V. Krishnan", type: "adult", age: 70 },
    ],
    serviceDate: "2026-12-21",
    status: "confirmed",
    salesperson: "Shubham Verma",
    opsAssignee: "Aditi Rao",
    vendorName: "Andaman Ferries & Fleet",
    sellingPrice: 14500,
    vendorCost: 11800,
    vendorPaid: 4000,
    paymentLink: "https://rzp.io/l/mb-0105-preview",
    createdAt: "2026-12-06T15:05:00Z",
    details: {
      transportMode: "Ferry / Speed Boat",
      vehicleType: "Makruzz Pearl High-Speed Catamaran",
      sharingType: "Reserved Seats (Premium Deck)",
      pickup: "Haddo Jetty, Port Blair",
      drop: "Havelock Island Jetty",
      dateTime: "21 Dec 2026 · 08:00 AM → 09:30 AM",
      seatOrTicket: "Seats P14–P18 (Lower Premium)",
      driverName: "Makruzz Port Desk",
      driverPhone: "+91 3192 230 999",
      dispatchRef: "MKZ-774120",
    },
    services: [
      {
        id: "SRV-105-1",
        serviceType: "cab",
        title: "Makruzz Catamaran Ferry · Port Blair → Havelock",
        serviceDate: "2026-12-21",
        vendorName: "Makruzz Ferry Desk",
        sellingPrice: 9500,
        vendorCost: 7800,
        vendorPaid: 4000,
        referenceCode: "MKZ-774120",
        details: {
          transportMode: "Ferry / Speed Boat",
          vehicleType: "Makruzz Pearl Catamaran Ferry",
          sharingType: "Reserved Ferry Seats",
          pickup: "Haddo Jetty Terminal, Port Blair",
          drop: "Havelock Island Jetty",
          dateTime: "21 Dec 2026 · 08:00 AM → 09:30 AM",
          seatOrTicket: "Seats P14, P15, P16, P17, P18",
          driverName: "Makruzz Boarding Counter",
          driverPhone: "+91 3192 230 999",
          dispatchRef: "MKZ-774120",
        },
      },
      {
        id: "SRV-105-2",
        serviceType: "cab",
        title: "Shared Shuttle Coach · Havelock Jetty → Radhanagar Resort",
        serviceDate: "2026-12-21",
        vendorName: "Andaman Island Fleet",
        sellingPrice: 5000,
        vendorCost: 4000,
        vendorPaid: 0,
        referenceCode: "AND-BUS-209",
        details: {
          transportMode: "Shared Coach / Shuttle",
          vehicleType: "AC Force Traveller (Shared SIC)",
          sharingType: "Shared Vehicle (SIC)",
          pickup: "Havelock Jetty Exit Gate",
          drop: "Taj Exotica / Radhanagar Beach Hotel",
          dateTime: "21 Dec 2026 · 09:45 AM",
          driverName: "Ramesh Mandal",
          driverPhone: "+91 94342 77102",
          vehicleNumber: "AN-01-G-4920",
          dispatchRef: "AND-BUS-209",
        },
      },
    ],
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
  {
    id: "MB-2026-0107",
    shortCode: "m/mb0107",
    serviceType: "flight",
    title: "Kashmir Flights + Private Innova Cab Transfers (4 Guests)",
    guestName: "Mr. Kumar Pratik",
    guestPhone: "+91 98230 11840",
    guestEmail: "kumar.pratik@example.com",
    pax: 4,
    travellers: [
      { id: "TR-107-1", name: "Mr. Kumar Pratik", type: "adult", age: 38, phone: "+91 98230 11840" },
      { id: "TR-107-2", name: "Mrs. Neha Pratik", type: "adult", age: 35 },
      { id: "TR-107-3", name: "Aarav Pratik", type: "child", age: 11 },
      { id: "TR-107-4", name: "Kavya Pratik", type: "child", age: 7 },
    ],
    serviceDate: "2026-08-22",
    endDate: "2026-08-27",
    status: "voucher-issued",
    salesperson: "Shubham Verma",
    opsAssignee: "Aditi Rao",
    vendorName: "Multiple Vendors (2)",
    sellingPrice: 254294,
    vendorCost: 233500,
    vendorPaid: 233500,
    paymentLink: "https://rzp.io/l/mb-0107-kashmir",
    createdAt: "2026-08-22T10:30:00Z",
    invoiceNumber: "INV-2588",
    invoiceDate: "2026-08-22",
    terms: "Due on Receipt",
    dueDate: "2026-08-22",
    placeOfSupply: "Maharashtra (27)",
    tripPnr: "OP3C8AD6",
    details: {
      comboSummary: "2x Domestic Flights · 2x Private Innova Transfers",
      primarySector: "AMD ↔ SXR via DEL",
    },
    services: [
      {
        id: "SRV-107-1",
        serviceType: "flight",
        title: "Domestic Flight Booking · AMD → SXR (4 Pax)",
        serviceDate: "2026-08-22",
        vendorName: "IndiGo Corporate Desk",
        sellingPrice: 117525,
        vendorCost: 110400,
        vendorPaid: 110400,
        referenceCode: "QCH5TG",
        hsnSac: "996451",
        qty: 4,
        qtyUnit: "Pax",
        gstRate: 0,
        taxMode: "none",
        details: {
          airline: "IndiGo",
          flightNumber: "6E 983 / 6E 6132",
          pnr: "QCH5TG",
          from: "AMD (Ahmedabad)",
          to: "SXR (Srinagar)",
          layover: "New Delhi T1 (DEL)",
          cabinClass: "Economy",
          schedule: "22 Aug · 06:40 AM → 01:15 PM",
        },
      },
      {
        id: "SRV-107-2",
        serviceType: "flight",
        title: "Domestic Flight Booking · SXR → AMD (4 Pax)",
        serviceDate: "2026-08-27",
        vendorName: "IndiGo Corporate Desk",
        sellingPrice: 98769,
        vendorCost: 92800,
        vendorPaid: 92800,
        referenceCode: "S91C9P",
        hsnSac: "996451",
        qty: 4,
        qtyUnit: "Pax",
        gstRate: 0,
        taxMode: "none",
        details: {
          airline: "IndiGo",
          flightNumber: "6E 670 / 6E 931",
          pnr: "S91C9P",
          from: "SXR (Srinagar)",
          to: "AMD (Ahmedabad)",
          layover: "New Delhi T1 (DEL)",
          cabinClass: "Economy",
          schedule: "27 Aug · 11:20 AM → 05:50 PM",
        },
      },
      {
        id: "SRV-107-3",
        serviceType: "cab",
        title: "Airport Pick and Drop Service",
        serviceDate: "2026-08-22",
        vendorName: "Kashmir Wheels Fleet",
        sellingPrice: 8000,
        vendorCost: 6500,
        vendorPaid: 6500,
        referenceCode: "JK 01 AT 4900",
        hsnSac: "998559",
        qty: 1,
        qtyUnit: "Vehicle",
        gstRate: 18,
        taxMode: "inclusive",
        details: {
          transportMode: "Private SUV",
          vehicleType: "Innova (SUV)",
          pickup: "Srinagar Airport (SXR)",
          drop: "Dal Lake / Hotel Check-in",
          driverName: "Javid Ahmad Malla",
          driverPhone: "7006609127",
          vehicleNumber: "JK 01 AT 4900",
          dateTime: "22 Aug & 27 Aug",
        },
      },
      {
        id: "SRV-107-4",
        serviceType: "cab",
        title: "To and Fro Pahalgam Transfer from Srinagar",
        serviceDate: "2026-08-24",
        vendorName: "Kashmir Wheels Fleet",
        sellingPrice: 30000,
        vendorCost: 23800,
        vendorPaid: 23800,
        referenceCode: "JK 01 AT 4900",
        hsnSac: "998559",
        qty: 1,
        qtyUnit: "Vehicle",
        gstRate: 18,
        taxMode: "inclusive",
        details: {
          transportMode: "Private SUV",
          vehicleType: "Innova (SUV)",
          pickup: "Srinagar Hotel",
          drop: "Pahalgam Valley Round Trip",
          driverName: "Javid Ahmad Malla",
          driverPhone: "7006609127",
          vehicleNumber: "JK 01 AT 4900",
          dateTime: "24 Aug – 26 Aug",
        },
      },
    ],
    customerPayments: [
      {
        id: "CP-107-1",
        milestone: "Full Invoice Payment",
        amount: 254294,
        paidAmount: 254294,
        mode: "Razorpay / Bank Transfer",
        transactionId: "TXN-INV-2588",
        financeStatus: "approved",
        date: "2026-08-22",
      },
    ],
    notes: "Sample booking demonstrating GST Tax Invoice split (pass-through Flights + 18% GST Tax-Inclusive Cabs).",
  },
  {
    id: "MB-2026-0108",
    shortCode: "m/mb0108",
    serviceType: "flight",
    title: "Vietnam Complete Flight Quotation · 4 Sectors (4 Adults)",
    guestName: "Mr. Rohan Mehta",
    guestPhone: "+91 98204 77112",
    guestEmail: "rohan.mehta@example.com",
    pax: 4,
    travellers: [
      { id: "TR-108-1", name: "Rohan Mehta", type: "adult", age: 34, phone: "+91 98204 77112" },
      { id: "TR-108-2", name: "Priya Mehta", type: "adult", age: 31 },
      { id: "TR-108-3", name: "Siddharth Kulkarni", type: "adult", age: 35 },
      { id: "TR-108-4", name: "Ananya Kulkarni", type: "adult", age: 32 },
    ],
    serviceDate: "2026-05-22",
    endDate: "2026-05-30",
    status: "quote",
    salesperson: "Shubham Letslive",
    opsAssignee: "Aditi Rao",
    vendorName: "TBO / VietJet Corporate Desk",
    sellingPrice: 236530,
    vendorCost: 221000,
    vendorPaid: 0,
    paymentLink: "https://rzp.io/l/mb-0108-vietnam-quote",
    createdAt: "2026-12-08T17:46:00Z",
    invoiceNumber: "QT-108",
    invoiceDate: "2026-12-08",
    placeOfSupply: "Maharashtra (27)",
    tripPnr: "QT-VN-2026",
    details: {
      comboSummary: "4 Flight Sectors (Mumbai → Hanoi → Da Nang → Phu Quoc → Mumbai)",
      primarySector: "BOM → HAN → DAD → PQC → BOM",
    },
    services: [
      {
        id: "SRV-108-1",
        serviceType: "flight",
        title: "Mumbai → Hanoi (Non-Stop)",
        serviceDate: "2026-05-22",
        vendorName: "IndiGo Corporate Desk",
        sellingPrice: 70308,
        vendorCost: 65600,
        vendorPaid: 0,
        referenceCode: "QUOTE-LEG-1",
        optionGroup: "Primary Itinerary",
        hsnSac: "996451",
        qty: 4,
        qtyUnit: "Pax",
        gstRate: 0,
        taxMode: "none",
        details: {
          airline: "IndiGo",
          flightNumber: "6E 1637",
          aircraft: "Airbus A321",
          pnr: "TBA upon booking",
          from: "Mumbai (CSIA Terminal T2)",
          to: "Hanoi (Noibai Terminal T2)",
          schedule: "Saturday, May 22 · 04:15 → 10:00",
          duration: "4h 15m",
          stops: "Non Stop",
          cabinBaggage: "7 Kgs / Adult",
          checkinBaggage: "30 Kgs / Adult",
          baggage: "7 Kg Cabin + 30 Kg Check-in per adult",
          cabinClass: "Economy",
          fareRule: "Dynamic Fare · Subject to Availability",
        },
      },
      {
        id: "SRV-108-2",
        serviceType: "flight",
        title: "Hanoi → Da Nang (Non-Stop)",
        serviceDate: "2026-05-25",
        vendorName: "VietJet Portal",
        sellingPrice: 16530,
        vendorCost: 15200,
        vendorPaid: 0,
        referenceCode: "QUOTE-LEG-2",
        optionGroup: "Primary Itinerary",
        hsnSac: "996451",
        qty: 4,
        qtyUnit: "Pax",
        gstRate: 0,
        taxMode: "none",
        details: {
          airline: "VietJet Air",
          flightNumber: "VJ 511",
          pnr: "TBA upon booking",
          from: "Hanoi (Noibai Airport)",
          to: "Da Nang",
          schedule: "Tuesday, May 25 · 15:05 → 16:25",
          duration: "1h 20m",
          stops: "Non Stop",
          cabinBaggage: "7 Kgs / Adult",
          checkinBaggage: "20 Kgs / Adult",
          baggage: "7 Kg Cabin + 20 Kg Check-in per adult",
          cabinClass: "Economy",
          fareRule: "Non-Refundable",
        },
      },
      {
        id: "SRV-108-3",
        serviceType: "flight",
        title: "Da Nang → Phu Quoc (Non-Stop)",
        serviceDate: "2026-05-27",
        vendorName: "VietJet Portal",
        sellingPrice: 34228,
        vendorCost: 31800,
        vendorPaid: 0,
        referenceCode: "QUOTE-LEG-3",
        optionGroup: "Primary Itinerary",
        hsnSac: "996451",
        qty: 4,
        qtyUnit: "Pax",
        gstRate: 0,
        taxMode: "none",
        details: {
          airline: "VietJet Air",
          flightNumber: "VJ 715",
          aircraft: "Airbus A321",
          pnr: "TBA upon booking",
          from: "Da Nang",
          to: "Phu Quoc (Duong Dang)",
          schedule: "Thursday, May 27 · 14:10 → 15:55",
          duration: "1h 45m",
          stops: "Non Stop",
          cabinBaggage: "7 Kgs / Adult",
          checkinBaggage: "20 Kgs / Adult",
          baggage: "7 Kg Cabin + 20 Kg Check-in per adult",
          cabinClass: "Economy",
          fareRule: "Non-Refundable",
        },
      },
      {
        id: "SRV-108-4",
        serviceType: "flight",
        title: "Phu Quoc → Mumbai (1 Stop via Bangkok)",
        serviceDate: "2026-05-30",
        vendorName: "Thai Vietjet Desk",
        sellingPrice: 115464,
        vendorCost: 108400,
        vendorPaid: 0,
        referenceCode: "QUOTE-LEG-4",
        optionGroup: "Primary Itinerary",
        hsnSac: "996451",
        qty: 4,
        qtyUnit: "Pax",
        gstRate: 0,
        taxMode: "none",
        details: {
          airline: "Thai Vietjet Air",
          flightNumber: "VZ 983 & VZ 760",
          pnr: "TBA upon booking",
          from: "Phu Quoc (Duong Dang T1)",
          to: "Mumbai (CSIA Terminal T2)",
          schedule: "Sunday, May 30 · 16:45 (Phu Quoc T1) → 18:05 (Bangkok) | 3h 00m Layover | 21:05 (Bangkok) → 23:50 (Mumbai T2)",
          layover: "3h 00m Layover in Bangkok (Suvarnabhumi Airport) · Change of planes",
          duration: "8h 35m",
          stops: "1 Stop via Bangkok",
          cabinBaggage: "7 Kgs / Adult",
          checkinBaggage: "20 Kgs / Adult",
          baggage: "7 Kg Cabin + 20 Kg Check-in per adult",
          cabinClass: "Economy (Eco)",
          fareRule: "Non-Refundable",
        },
      },
    ],
    customerPayments: [],
    notes: "Please note that flight fares are dynamic and subject to availability at the time of booking. Let us know once you review this so we can proceed further.",
  },
];

const STORAGE_KEY = "letslive_micro_bookings_ui_preview_v4";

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
    // Ignore storage errors in preview mode
  }
}

export function resetPreviewMicroBookings(): MicroBookingRecord[] {
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
      window.sessionStorage.removeItem(ENQUIRY_STORAGE_KEY);
    } catch {}
  }
  return INITIAL_MICRO_BOOKINGS;
}

export function getServicesList(b: MicroBookingRecord): MicroServiceItem[] {
  if (Array.isArray(b.services) && b.services.length > 0) return b.services;
  const fallbackRef =
    b.details?.pnr ||
    b.details?.confirmationNo ||
    b.details?.ticketCode ||
    b.details?.dispatchRef ||
    b.id;
  return [
    {
      id: `${b.id}-SRV-1`,
      serviceType: b.serviceType,
      title: b.title,
      serviceDate: b.serviceDate,
      vendorName: b.vendorName,
      sellingPrice: b.sellingPrice,
      vendorCost: b.vendorCost,
      vendorPaid: b.vendorPaid,
      referenceCode: fallbackRef,
      details: b.details || {},
    },
  ];
}

export function getTravellersList(b: MicroBookingRecord): MicroTraveller[] {
  if (Array.isArray(b.travellers) && b.travellers.length > 0) return b.travellers;
  return [{ id: `${b.id}-TR-1`, name: b.guestName, type: "adult", phone: b.guestPhone }];
}

export function formatTravellerAgeGender(t: { age?: number | string | null; gender?: string }): string {
  const ageVal = t.age !== undefined && t.age !== null && String(t.age).trim() !== "" ? Number(t.age) : NaN;
  const ageStr = !isNaN(ageVal) && ageVal >= 0 ? `${ageVal} yrs` : "";
  const rawGender = String(t.gender || "").trim();
  const genderStr = rawGender ? rawGender.charAt(0).toUpperCase() + rawGender.slice(1).toLowerCase() : "";
  if (ageStr) return [ageStr, genderStr].filter(Boolean).join(" · ");
  return genderStr || "—";
}

export function formatTravellerIdLabel(t: { passportNumber?: string; idNumber?: string }): string {
  const raw = String(t.passportNumber || t.idNumber || "").trim();
  return raw || "Carry Govt. ID";
}

export function computeMicroFinancials(b: MicroBookingRecord) {
  const services = getServicesList(b);
  const sumServicesSelling = services.reduce((s, item) => s + (Number(item.sellingPrice) || 0), 0);
  const sellingTotal =
    services.length > 1
      ? (sumServicesSelling > 0 ? sumServicesSelling : (Number(b.sellingPrice) || 0))
      : (Number(b.sellingPrice) || sumServicesSelling);
  const vendorCostTotal =
    services.length > 1
      ? services.reduce((s, item) => s + (Number(item.vendorCost) || 0), 0)
      : b.vendorCost;
  const vendorPaidTotal =
    services.length > 1
      ? services.reduce((s, item) => s + (Number(item.vendorPaid) || 0), 0)
      : b.vendorPaid;

  const paid = b.customerPayments.reduce((s, p) => s + (p.paidAmount || 0), 0);
  const pending = Math.max(0, sellingTotal - paid);
  const profit = sellingTotal - vendorCostTotal;
  const profitMargin = sellingTotal > 0 ? Math.round((profit / sellingTotal) * 100) : 0;
  const hasPendingApproval = b.customerPayments.some((p) => p.financeStatus === "pending_approval");
  const paymentState: "paid" | "partial" | "pending" =
    paid >= sellingTotal ? "paid" : paid > 0 ? "partial" : "pending";
  const isCombo = services.length > 1;
  const uniqueServiceTypes = Array.from(new Set(services.map((s) => s.serviceType)));
  const uniqueVendors = Array.from(new Set(services.map((s) => s.vendorName).filter(Boolean)));
  const primaryRef =
    services[0]?.referenceCode ||
    b.details?.pnr ||
    b.details?.confirmationNo ||
    b.details?.ticketCode ||
    b.details?.dispatchRef ||
    b.id;

  return {
    paid,
    pending,
    sellingTotal,
    vendorCostTotal,
    vendorPaidTotal,
    profit,
    profitMargin,
    hasPendingApproval,
    paymentState,
    primaryRef,
    isCombo,
    serviceCount: services.length,
    uniqueServiceTypes,
    uniqueVendors,
  };
}

export function numberToIndianRupeesWords(amount: number): string {
  const num = Math.round(Number(amount) || 0);
  if (num === 0) return "Indian Rupee Zero Only";

  const ones = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
  ];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  const twoDigits = (n: number): string => {
    if (n === 0) return "";
    if (n < 20) return ones[n];
    return `${tens[Math.floor(n / 10)]}${n % 10 ? " " + ones[n % 10] : ""}`;
  };

  const threeDigits = (n: number): string => {
    const h = Math.floor(n / 100);
    const rem = n % 100;
    return [h > 0 ? `${ones[h]} Hundred` : "", rem > 0 ? twoDigits(rem) : ""].filter(Boolean).join(" ");
  };

  let n = num;
  const parts: string[] = [];
  const crore = Math.floor(n / 10000000);
  n %= 10000000;
  const lakh = Math.floor(n / 100000);
  n %= 100000;
  const thousand = Math.floor(n / 1000);
  n %= 1000;

  if (crore > 0) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh > 0) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${twoDigits(thousand)} Thousand`);
  if (n > 0) parts.push(threeDigits(n));

  return `Indian Rupee ${parts.join(" ").replace(/\s+/g, " ").trim()} Only`;
}

export function getServiceInvoiceSpecs(srv: MicroServiceItem): string[] {
  const d = srv.details || {};
  if (srv.serviceType === "flight") {
    const isDirect = !d.stops || /non[\s-]*stop|direct/i.test(String(d.stops));
    const directDur = d.duration || (isDirect ? d.layover : "");
    return [
      d.airline ? `Airline Name - ${d.airline}` : "",
      d.flightNumber ? `Flight No. - ${d.flightNumber}` : "",
      d.pnr ? `PNR - ${d.pnr}` : "",
      d.from ? `From - ${d.from}` : "",
      d.to ? `To - ${d.to}` : "",
      directDur ? `Duration - ${directDur}` : "",
      !isDirect && d.layover ? `Layover - ${d.layover}` : "",
      d.cabinClass ? `Class - ${d.cabinClass}` : "",
    ].filter(Boolean);
  }
  if (srv.serviceType === "cab") {
    return [
      d.vehicleType ? `Vehicle Name - ${d.vehicleType}` : "",
      d.transportMode ? `Vehicle Type - ${d.transportMode}` : "",
      d.vehicleNumber ? `RTO / Plate No. - ${d.vehicleNumber}` : "",
      d.driverName ? `Driver Name - ${d.driverName}` : "",
      d.driverPhone ? `Ph.no - ${d.driverPhone}` : "",
      d.pickup && d.drop ? `Route - ${d.pickup} → ${d.drop}` : "",
    ].filter(Boolean);
  }
  if (srv.serviceType === "hotel") {
    return [
      d.hotelName ? `Property - ${d.hotelName}` : "",
      d.roomCategories ? `Room - ${d.roomCategories}` : "",
      d.checkIn ? `Check-In - ${d.checkIn}` : "",
      d.checkOut ? `Check-Out - ${d.checkOut}` : "",
      d.mealPlan ? `Meal Plan - ${d.mealPlan}` : "",
      d.confirmationNo ? `Conf No. - ${d.confirmationNo}` : "",
    ].filter(Boolean);
  }
  if (srv.serviceType === "train") {
    return [
      d.trainNameNo ? `Train - ${d.trainNameNo}` : "",
      d.pnr ? `PNR - ${d.pnr}` : "",
      d.from ? `From - ${d.from}` : "",
      d.to ? `To - ${d.to}` : "",
      d.travelClass ? `Class - ${d.travelClass}` : "",
      d.coachBerth ? `Coach / Seat - ${d.coachBerth}` : "",
    ].filter(Boolean);
  }
  return [
    d.venue ? `Venue - ${d.venue}` : "",
    d.timeSlot ? `Time Slot - ${d.timeSlot}` : "",
    d.ticketCode ? `Pass / Ticket Ref - ${d.ticketCode}` : "",
    d.inclusions ? `Inclusions - ${d.inclusions}` : "",
  ].filter(Boolean);
}

export function getMicroPaxBreakdown(b: MicroBookingRecord) {
  const travellers = getTravellersList(b);
  const rosterAdults = travellers.filter((t) => t.type === "adult").length;
  const rosterChildren = travellers.filter((t) => t.type === "child").length;
  const rosterInfants = travellers.filter((t) => t.type === "infant").length;

  const hasExplicitAdults = b.adults !== undefined && b.adults !== null && Number(b.adults) > 0;
  const adultsBase = Math.max(1, Number(b.adults) || 0, rosterAdults);
  const children = Math.max(0, Number(b.children) || 0, rosterChildren);
  const infants = Math.max(0, Number(b.infants) || 0, rosterInfants);
  const totalPax = Math.max(1, Number(b.pax) || 0, adultsBase + children + infants, travellers.length);

  // For older records where only pax was saved, reflect extra headcount as adults unless breakdown was explicitly given
  const extraUnassigned = Math.max(0, totalPax - (adultsBase + children + infants));
  const adults = hasExplicitAdults || children > 0 || infants > 0 ? adultsBase : adultsBase + extraUnassigned;

  const parts = [
    adults > 0 ? `${adults} Adult${adults > 1 ? "s" : ""}` : "",
    children > 0 ? `${children} Child${children > 1 ? "ren" : ""}` : "",
    infants > 0 ? `${infants} Infant${infants > 1 ? "s" : ""}` : "",
  ].filter(Boolean);

  const summary = parts.length > 0 ? parts.join(", ") : `${totalPax} Guest${totalPax > 1 ? "s" : ""}`;
  const shortLabel =
    adults > 0 && children === 0 && infants === 0
      ? `${adults} Adult${adults > 1 ? "s" : ""}`
      : summary;

  return { adults, children, infants, totalPax, summary, shortLabel };
}

export interface MicroTaxLineItem {
  service: MicroServiceItem;
  index: number;
  hsnSac: string;
  qty: number;
  qtyUnit: string;
  rate: number;
  gstRate: number;
  taxMode: "inclusive" | "exclusive" | "none";
  baseAmount: number;
  cgstRate: number;
  cgstAmount: number;
  sgstRate: number;
  sgstAmount: number;
  igstRate: number;
  igstAmount: number;
  lineTotal: number;
  specs: string[];
}

export function computeMicroTaxSummary(b: MicroBookingRecord) {
  const fin = computeMicroFinancials(b);
  const services = getServicesList(b);
  const placeOfSupply = b.placeOfSupply || COMPANY_BILLING_INFO.defaultPlaceOfSupply;
  const isInterState = !placeOfSupply.includes(`(${COMPANY_BILLING_INFO.homeStateCode})`);
  const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

  const lines: MicroTaxLineItem[] = services.map((srv, idx) => {
    const def = HSN_SAC_DEFAULTS[srv.serviceType];
    const hsnSac = srv.hsnSac ?? def.code;
    const qtyUnit = srv.qtyUnit ?? def.unit;
    const defaultQty = srv.serviceType === "cab" ? 1 : Math.max(1, b.pax || 1);
    const qty = Number(srv.qty && srv.qty > 0 ? srv.qty : defaultQty);
    const gstRate = srv.gstRate !== undefined ? Number(srv.gstRate) : def.defaultGstRate;
    const taxMode: "inclusive" | "exclusive" | "none" =
      gstRate <= 0 ? "none" : srv.taxMode ?? def.taxMode;

    const enteredSelling = Number(srv.sellingPrice) || 0;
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

    const rate = qty > 0 ? round2(enteredSelling / qty) : enteredSelling;

    return {
      service: srv,
      index: idx + 1,
      hsnSac,
      qty,
      qtyUnit,
      rate,
      gstRate,
      taxMode,
      baseAmount,
      cgstRate,
      cgstAmount,
      sgstRate,
      sgstAmount,
      igstRate,
      igstAmount,
      lineTotal,
      specs: getServiceInvoiceSpecs(srv),
    };
  });

  const subTotal = round2(lines.reduce((s, l) => s + (l.taxMode === "exclusive" ? l.baseAmount : l.lineTotal), 0));
  const totalCgst = round2(lines.reduce((s, l) => s + l.cgstAmount, 0));
  const totalSgst = round2(lines.reduce((s, l) => s + l.sgstAmount, 0));
  const totalIgst = round2(lines.reduce((s, l) => s + l.igstAmount, 0));
  const grandTotal = round2(lines.reduce((s, l) => s + l.lineTotal, 0));
  const paymentMade = round2(fin.paid);
  const balanceDue = round2(Math.max(0, grandTotal - paymentMade));

  const invoiceNumber =
    b.invoiceNumber || `INV-${b.id.replace(/[^0-9]/g, "").slice(-4) || "2500"}`;
  const invoiceDate = b.invoiceDate || b.createdAt?.slice(0, 10) || b.serviceDate;
  const dueDate = b.dueDate || invoiceDate;
  const terms = b.terms || "Due on Receipt";
  const tripPnr = b.tripPnr || fin.primaryRef || b.id;

  const hasExclusive = lines.some((l) => l.taxMode === "exclusive");
  const hasInclusive = lines.some((l) => l.taxMode === "inclusive");

  // Group tax rates summary for footer lines like "CGST9 (9%)"
  const cgstSummaryRate = lines.find((l) => l.cgstRate > 0)?.cgstRate || 0;
  const sgstSummaryRate = lines.find((l) => l.sgstRate > 0)?.sgstRate || 0;
  const igstSummaryRate = lines.find((l) => l.igstRate > 0)?.igstRate || 0;

  return {
    invoiceNumber,
    invoiceDate,
    dueDate,
    terms,
    placeOfSupply,
    isInterState,
    tripPnr,
    lines,
    subTotal,
    totalCgst,
    totalSgst,
    totalIgst,
    grandTotal,
    paymentMade,
    balanceDue,
    hasExclusive,
    hasInclusive,
    cgstSummaryRate,
    sgstSummaryRate,
    igstSummaryRate,
    totalInWords: numberToIndianRupeesWords(grandTotal),
  };
}

// ─── Micro Enquiries (Sales / Lead Intake Preview) ───────────────────────────

export type MicroEnquiryStatus =
  | "new"
  | "ytc"
  | "assigned"
  | "responded"
  | "dnp"
  | "busy"
  | "callback-scheduled"
  | "in-progress"
  | "follow-up"
  | "whatsapp-sent"
  | "negotiation"
  | "converted"
  | "closed";

export type MicroEnquiryChannel =
  | "whatsapp"
  | "phone"
  | "website"
  | "instagram"
  | "facebook"
  | "google"
  | "referral"
  | "email"
  | "walk-in"
  | "other";

export interface MicroEnquiryCallLog {
  id: string;
  outcome:
    | "answered"
    | "dnp"
    | "busy"
    | "whatsapp-sent"
    | "email-sent"
    | "callback-scheduled"
    | "wrong-number"
    | "not-interested";
  duration?: number;
  notes?: string;
  callbackDate?: string;
  by: string;
  attemptedAt: string;
}

export interface MicroEnquiryNote {
  id: string;
  text: string;
  by: string;
  date: string;
}

export interface MicroEnquiryTimelineEvent {
  id: string;
  type:
    | "created"
    | "assigned"
    | "status_change"
    | "quote_linked"
    | "booking_link_sent"
    | "converted"
    | "closed"
    | "followup";
  title: string;
  description?: string;
  date: string;
  by?: string;
}

export interface MicroEnquiryRecord {
  id: string;
  enquiryNumber?: string;
  customerName: string;
  phone: string;
  email: string;
  serviceType: MicroServiceType;
  isCombo?: boolean;
  requirementTitle: string;
  sectorOrDestination: string;
  travelDate: string;
  endDate?: string;
  adults: number;
  children: number;
  infants?: number;
  budget?: number;
  channel: MicroEnquiryChannel;
  source?: string;
  status: MicroEnquiryStatus;
  priority: "low" | "medium" | "high" | "urgent";
  assignedTo: string;
  followUpDate?: string;
  followUpNotes?: string;
  notes: string;
  noteEntries?: MicroEnquiryNote[];
  callLog?: MicroEnquiryCallLog[];
  dnpCount?: number;
  lastContactedAt?: string;
  tags?: string[];
  lostReason?: string;
  lostReasonOtherText?: string;
  linkedBookingId?: string;
  linkedBookingIds?: string[];
  timelineEvents?: MicroEnquiryTimelineEvent[];
  createdAt: string;
}

export const MICRO_SALES_STAFF = [
  { id: "staff-shubham", name: "Shubham Verma", firstName: "Shubham", lastName: "Verma", role: "Sales Lead" },
  { id: "staff-aditi", name: "Aditi Rao", firstName: "Aditi", lastName: "Rao", role: "Travel Specialist" },
  { id: "staff-priya", name: "Priya Nair", firstName: "Priya", lastName: "Nair", role: "Flight Desk" },
  { id: "staff-rohan", name: "Rohan Kulkarni", firstName: "Rohan", lastName: "Kulkarni", role: "Operations & Micro" },
];

export const ENQUIRY_STORAGE_KEY = "letslive_micro_enquiries_ui_preview_v2";

export const INITIAL_MICRO_ENQUIRIES: MicroEnquiryRecord[] = [
  {
    id: "ENQ-MB-041",
    enquiryNumber: "ENQ-MB-041",
    customerName: "Mr. Rohan Mehta",
    phone: "+91 98204 77112",
    email: "rohan.mehta@example.com",
    serviceType: "flight",
    isCombo: false,
    requirementTitle: "Vietnam 4-Sector Multi-City Flights (BOM → HAN → DAD → PQC → BOM)",
    sectorOrDestination: "Vietnam (Hanoi, Da Nang, Phu Quoc)",
    travelDate: "2026-05-22",
    endDate: "2026-05-30",
    adults: 4,
    children: 0,
    infants: 0,
    budget: 240000,
    channel: "whatsapp",
    source: "LetsLive Tours",
    status: "whatsapp-sent",
    priority: "high",
    assignedTo: "Shubham Verma",
    followUpDate: "2026-12-10T16:30:00",
    followUpNotes: "Confirm fare lock on VietJet & IndiGo before 5 PM",
    notes: "Needs 20–30 Kg check-in baggage and minimal layover on return leg from Phu Quoc via Bangkok.",
    noteEntries: [
      {
        id: "n-41-1",
        text: "Shared 4-sector Vietnam Flight Proposal PDF (₹2,36,530 for 4 Adults) with airline logos & baggage breakdown.",
        by: "Shubham Verma",
        date: "2026-12-09T11:20:00Z",
      },
    ],
    callLog: [
      {
        id: "c-41-1",
        outcome: "answered",
        duration: 6,
        notes: "Reviewed dates and luggage preferences for 4 adults.",
        by: "Shubham Verma",
        attemptedAt: "2026-12-08T15:05:00Z",
      },
      {
        id: "c-41-2",
        outcome: "whatsapp-sent",
        notes: "Sent Flight Quotation PDF MB-2026-0108 on WhatsApp.",
        by: "Shubham Verma",
        attemptedAt: "2026-12-09T11:18:00Z",
      },
    ],
    dnpCount: 0,
    lastContactedAt: "2026-12-09T11:18:00Z",
    tags: ["Multi-City", "VIP Quote", "4 Adults"],
    linkedBookingId: "MB-2026-0108",
    linkedBookingIds: ["MB-2026-0108"],
    timelineEvents: [
      {
        id: "tl-41-1",
        type: "quote_linked",
        title: "Flight Quotation MB-2026-0108 generated & linked",
        description: "4-Sector Vietnam Flights · Quote ₹2,36,530",
        date: "2026-12-09T11:15:00Z",
        by: "Shubham Verma",
      },
    ],
    createdAt: "2026-12-08T14:20:00Z",
  },
  {
    id: "ENQ-MB-042",
    enquiryNumber: "ENQ-MB-042",
    customerName: "Mrs. Pallavi Deshmukh",
    phone: "+91 98220 44190",
    email: "pallavi.d@example.com",
    serviceType: "hotel",
    isCombo: false,
    requirementTitle: "3 Nights Taj Fort Aguada / Marriott Goa (2 Deluxe Sea-View Rooms)",
    sectorOrDestination: "Goa",
    travelDate: "2026-12-24",
    endDate: "2026-12-27",
    adults: 4,
    children: 2,
    infants: 0,
    budget: 95000,
    channel: "phone",
    source: "LetsLive Tours",
    status: "new",
    priority: "urgent",
    assignedTo: "",
    followUpDate: "2026-12-10T15:00:00",
    followUpNotes: "Check Christmas week inventory & B2B rates",
    notes: "Only hotel stay required (flights already booked). Wants CP plan + GST Tax Invoice in company name.",
    noteEntries: [],
    callLog: [],
    dnpCount: 0,
    tags: ["GST Invoice", "Hotel Only"],
    linkedBookingIds: [],
    timelineEvents: [],
    createdAt: "2026-12-10T07:45:00Z",
  },
  {
    id: "ENQ-MB-043",
    enquiryNumber: "ENQ-MB-043",
    customerName: "Mr. Arjun Nair",
    phone: "+91 97654 11220",
    email: "arjun.nair@example.com",
    serviceType: "cab",
    isCombo: true,
    requirementTitle: "Hanoi → Sapa Sleeper AC Bus + Halong Bay Cruise Activity (2 Pax)",
    sectorOrDestination: "Vietnam (Sapa & Halong)",
    travelDate: "2026-12-19",
    endDate: "2026-12-22",
    adults: 2,
    children: 0,
    infants: 0,
    budget: 28000,
    channel: "instagram",
    source: "Instagram DM",
    status: "negotiation",
    priority: "medium",
    assignedTo: "Shubham Verma",
    followUpDate: "2026-12-11T11:30:00",
    followUpNotes: "Offer ₹1,200 bundle discount on combo",
    notes: "Comparing HK Buslines VIP Cabin vs private limousine van.",
    noteEntries: [
      {
        id: "n-43-1",
        text: "Customer asked for cabin photos and Halong pickup timing from Hanoi Old Quarter.",
        by: "Shubham Verma",
        date: "2026-12-09T14:00:00Z",
      },
    ],
    callLog: [
      {
        id: "c-43-1",
        outcome: "dnp",
        notes: "Rang 4 times, no answer.",
        by: "Shubham Verma",
        attemptedAt: "2026-12-09T11:30:00Z",
      },
      {
        id: "c-43-2",
        outcome: "answered",
        duration: 4,
        notes: "Discussed VIP sleeper bus + Halong combo quote.",
        by: "Shubham Verma",
        attemptedAt: "2026-12-09T13:55:00Z",
      },
    ],
    dnpCount: 1,
    lastContactedAt: "2026-12-09T13:55:00Z",
    tags: ["Combo", "Instagram Lead"],
    linkedBookingIds: [],
    timelineEvents: [
      {
        id: "tl-43-1",
        type: "status_change",
        title: "Stage moved to Negotiation",
        date: "2026-12-09T14:05:00Z",
        by: "Shubham Verma",
      },
    ],
    createdAt: "2026-12-09T11:10:00Z",
  },
  {
    id: "ENQ-MB-044",
    enquiryNumber: "ENQ-MB-044",
    customerName: "Mr. Kumar Pratik",
    phone: "+91 98230 11840",
    email: "kumar.pratik@example.com",
    serviceType: "flight",
    isCombo: true,
    requirementTitle: "Kashmir Return Flights (4 Pax) + Srinagar Airport & Pahalgam Innova Transfers",
    sectorOrDestination: "Kashmir (Srinagar & Pahalgam)",
    travelDate: "2026-08-22",
    endDate: "2026-08-27",
    adults: 2,
    children: 2,
    infants: 0,
    budget: 260000,
    channel: "referral",
    source: "Referral",
    status: "converted",
    priority: "medium",
    assignedTo: "Shubham Verma",
    notes: "Converted to MB-2026-0107 with INV-2588 Tax Invoice.",
    noteEntries: [
      {
        id: "n-44-1",
        text: "Payment settled via NEFT. Tax Invoice INV-2588 (GST) & PNR vouchers dispatched.",
        by: "Shubham Verma",
        date: "2026-08-19T12:15:00Z",
      },
    ],
    callLog: [
      {
        id: "c-44-1",
        outcome: "answered",
        duration: 9,
        notes: "Confirmed PNR and cab pickup timings.",
        by: "Shubham Verma",
        attemptedAt: "2026-08-18T11:00:00Z",
      },
    ],
    dnpCount: 0,
    lastContactedAt: "2026-08-19T12:15:00Z",
    tags: ["Converted", "GST B2B"],
    linkedBookingId: "MB-2026-0107",
    linkedBookingIds: ["MB-2026-0107"],
    timelineEvents: [
      {
        id: "tl-44-1",
        type: "converted",
        title: "Converted to Micro Booking MB-2026-0107",
        description: "Synced to Micro Ops & P&L · INV-2588 issued",
        date: "2026-08-19T12:10:00Z",
        by: "Shubham Verma",
      },
    ],
    createdAt: "2026-08-18T09:15:00Z",
  },
  {
    id: "ENQ-MB-045",
    enquiryNumber: "ENQ-MB-045",
    customerName: "Ms. Kritika Malhotra",
    phone: "+91 99102 88340",
    email: "kritika.m@example.com",
    serviceType: "train",
    isCombo: false,
    requirementTitle: "Vande Bharat Executive Chair Car (4 Seats) Chennai ↔ Coimbatore",
    sectorOrDestination: "Coimbatore, Tamil Nadu",
    travelDate: "2026-12-28",
    adults: 4,
    children: 0,
    infants: 0,
    budget: 9000,
    channel: "website",
    source: "LetsLive Website",
    status: "dnp",
    priority: "low",
    assignedTo: "Aditi Rao",
    followUpDate: "2026-12-10T18:00:00",
    followUpNotes: "Try evening callback for seat confirmation",
    notes: "Needs confirmed window seats together if available.",
    noteEntries: [],
    callLog: [
      {
        id: "c-45-1",
        outcome: "dnp",
        notes: "Phone unreachable.",
        by: "Aditi Rao",
        attemptedAt: "2026-12-09T17:15:00Z",
      },
      {
        id: "c-45-2",
        outcome: "dnp",
        notes: "No response on 2nd attempt.",
        by: "Aditi Rao",
        attemptedAt: "2026-12-10T09:40:00Z",
      },
    ],
    dnpCount: 2,
    tags: ["Rail Desk"],
    linkedBookingIds: [],
    timelineEvents: [],
    createdAt: "2026-12-09T16:30:00Z",
  },
  {
    id: "ENQ-MB-046",
    enquiryNumber: "ENQ-MB-046",
    customerName: "Dr. Siddharth Kulkarni",
    phone: "+91 98451 60329",
    email: "dr.siddharth@example.com",
    serviceType: "activity",
    isCombo: false,
    requirementTitle: "Dubai Burj Khalifa 148th Floor + Desert Safari + Museum of the Future (3 Pax)",
    sectorOrDestination: "Dubai, UAE",
    travelDate: "2027-01-14",
    endDate: "2027-01-16",
    adults: 2,
    children: 1,
    infants: 0,
    budget: 48000,
    channel: "whatsapp",
    source: "LetsLive Tours",
    status: "follow-up",
    priority: "high",
    assignedTo: "Priya Nair",
    followUpDate: "2026-12-10T17:00:00",
    followUpNotes: "Check MOTF timed-entry slots for Jan 15",
    notes: "Already booked Dubai hotel directly, needs standalone attraction tickets + private evening transfer.",
    noteEntries: [
      {
        id: "n-46-1",
        text: "Confirmed prime-slot Burj Khalifa availability; awaiting customer preference between VIP & standard dune buggy.",
        by: "Priya Nair",
        date: "2026-12-09T19:00:00Z",
      },
    ],
    callLog: [
      {
        id: "c-46-1",
        outcome: "answered",
        duration: 5,
        notes: "Explained entry timings and child pass pricing.",
        by: "Priya Nair",
        attemptedAt: "2026-12-09T18:50:00Z",
      },
    ],
    dnpCount: 0,
    lastContactedAt: "2026-12-09T18:50:00Z",
    tags: ["Dubai", "Attraction Tickets"],
    linkedBookingIds: [],
    timelineEvents: [],
    createdAt: "2026-12-09T15:10:00Z",
  },
];

export function loadPreviewMicroEnquiries(): MicroEnquiryRecord[] {
  if (typeof window === "undefined") return INITIAL_MICRO_ENQUIRIES;
  try {
    const raw = window.sessionStorage.getItem(ENQUIRY_STORAGE_KEY);
    if (!raw) return INITIAL_MICRO_ENQUIRIES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_MICRO_ENQUIRIES;
  } catch {
    return INITIAL_MICRO_ENQUIRIES;
  }
}

export function savePreviewMicroEnquiries(items: MicroEnquiryRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(ENQUIRY_STORAGE_KEY, JSON.stringify(items));
  } catch {}
}

export function resetPreviewMicroEnquiries(): MicroEnquiryRecord[] {
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(ENQUIRY_STORAGE_KEY);
    } catch {}
  }
  return INITIAL_MICRO_ENQUIRIES;
}
