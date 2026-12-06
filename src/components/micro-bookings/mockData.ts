export type MicroServiceType = "flight" | "hotel" | "activity" | "train" | "cab";

export type MicroBookingStatus =
  | "draft"
  | "confirmed"
  | "voucher-issued"
  | "in-progress"
  | "completed";

export interface MicroTraveller {
  id: string;
  name: string;
  type: "adult" | "child" | "infant";
  age?: number;
  phone?: string;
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
  details: Record<string, string>;
  services: MicroServiceItem[];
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
    label: "Transport & Transfers",
    shortLabel: "Transport",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
    iconBgClass: "bg-emerald-100 text-emerald-700",
    description: "Car, Bus, Ferry, Shared SIC, Pickup/Drop & Operator/Driver",
    refLabel: "Dispatch / Ticket Ref",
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
];

const STORAGE_KEY = "letslive_micro_bookings_ui_preview_v2";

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

export function computeMicroFinancials(b: MicroBookingRecord) {
  const services = getServicesList(b);
  const sellingTotal =
    services.length > 1
      ? services.reduce((s, item) => s + (Number(item.sellingPrice) || 0), 0)
      : b.sellingPrice;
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
