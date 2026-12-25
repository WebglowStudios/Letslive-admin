export type Role = "admin" | "manager" | "staff" | "guest" | "user" | "sales-manager" | "sales-staff" | "ops-manager" | "ops-staff";

export interface User {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  role: Role;
  avatar?: string;
  description?: string;
  isActive: boolean;
  isVerified?: boolean;
  customPermissions?: {
    permission: string;
    action?: "grant" | "revoke";
    granted?: boolean;
    expiresAt?: string;
  }[];
  createdAt: string;
}

export interface Destination {
  _id: string;
  name: string;
  slug: string;
  country?: string;
  region?: string;
  description?: string;
  shortDescription?: string;
  images: string[];
  heroImage?: string;
  category?: string;
  tags?: string[];
  rating: number;
  reviewCount: number;
  packageCount: number;
  startingPrice?: number;
  bestSeason?: string;
  visaType?: string;
  isActive: boolean;
  isFeatured: boolean;
  approvalStatus?: string;
  createdAt: string;
}

export interface Package {
  _id: string;
  name: string;
  slug: string;
  destination: { _id: string; name: string; slug: string } | string;
  description?: string;
  images: string[];
  heroImage?: string;
  duration: { nights: number; days: number };
  hotelRating?: string;
  category?: string;
  originalPrice?: number;
  price: number;
  gstIncluded?: boolean;
  gstRate?: number;
  gstAmount?: number;
  tcsIncluded?: boolean;
  tcsRate?: number;
  tcsAmount?: number;
  rating: number;
  reviewCount: number;
  badge?: string;
  isActive: boolean;
  isFeatured: boolean;
  approvalStatus?: string;
  createdAt: string;
  paymentPolicy?: string[];
  cancellationPolicy?: string[];
  flightCancellationPolicy?: string[];
}

export interface Booking {
  _id: string;
  bookingId?: string;
  user: { _id: string; firstName: string; lastName: string; email: string } | string;
  primaryTraveller?: { firstName: string; lastName: string; email: string; phone?: string; panCard?: string };
  package: { _id: string; name: string; slug?: string } | string;
  travelDate: string;
  travellers: number;
  totalAmount: number;
  status: "pending" | "confirmed" | "staff-confirmed" | "vendor-confirmed" | "ready-to-go" | "in-progress" | "completed" | "cancelled";
  bookingStatus?: "pending" | "confirmed" | "staff-confirmed" | "vendor-confirmed" | "ready-to-go" | "in-progress" | "completed" | "cancelled";
  paymentStatus?: string;
  specialRequests?: string;
  brand?: "letslivetours";
  createdAt: string;
}

export interface Review {
  _id: string;
  user?: { _id: string; firstName: string; lastName: string; avatar?: string } | string;
  reviewerName?: string;
  package: { _id: string; name: string; slug?: string } | string;
  destination?: { _id: string; name: string } | string;
  rating: number;
  title?: string;
  text: string;
  tripType?: string;
  platform?: string;
  reviewDate?: string;
  reviewUrl?: string;
  isApproved: boolean;
  isVerified: boolean;
  createdAt: string;
}

export interface CallLogEntry {
  _id: string;
  attemptedAt: string;
  outcome: "answered" | "dnp" | "busy" | "whatsapp-sent" | "email-sent" | "callback-scheduled";
  notes?: string;
  by?: { firstName: string; lastName: string };
  duration?: number;
  callbackDate?: string;
}

export interface EnquiryNote {
  _id?: string;
  text: string;
  by?: { firstName: string; lastName: string };
  date: string;
}

export interface EnquiryTimelineEvent {
  _id?: string;
  type: string;
  title: string;
  description?: string;
  by?: { firstName: string; lastName: string; avatar?: string; email?: string } | string;
  byName?: string;
  date: string;
  meta?: Record<string, any>;
}

export interface LinkedBookingSummary {
  _id: string;
  bookingId: string;
  package?: { _id: string; name: string; slug?: string; customDestinationText?: string } | string;
  destination?: { _id: string; name: string } | string;
  enquiry?: string;
  travelDate?: string;
  returnDate?: string;
  totalAmount: number;
  paidAmount?: number;
  bookingStatus?: string;
  paymentStatus?: string;
  paymentFinanceStatus?: string;
  paymentLinkToken?: string;
  paymentLinkAmount?: number;
  bookingSource?: string;
  operation?: { _id: string; operationId: string; status?: string } | null;
  createdAt?: string;
}

export interface Enquiry {
  _id: string;
  type: "general" | "booking" | "support" | "callback" | "group-quote";
  firstName: string;
  lastName?: string;
  email: string;
  phone: string;
  destination?: string;
  travelDate?: string;
  message?: string;
  packageName?: string;
  package?: string | { _id: string; name: string; slug?: string; price?: number; isInternational?: boolean };
  departureId?: string;
  linkedItineraries?: { _id: string; name: string; slug: string; price?: number; isInternational?: boolean; duration?: any }[];
  status:
    | "new"
    | "begin"
    | "ytc"
    | "assigned"
    | "responded"
    | "dnp"
    | "busy"
    | "callback-scheduled"
    | "callback-requested"
    | "in-progress"
    | "follow-up"
    | "whatsapp-sent"
    | "negotiation"
    | "converted"
    | "resolved"
    | "closed";
  priority: "low" | "medium" | "high" | "urgent";
  assignedTo?: { _id: string; firstName: string; lastName: string; avatar?: string; email?: string };
  notes: EnquiryNote[];
  timeline?: EnquiryTimelineEvent[];
  activityLogs?: Array<{
    _id: string;
    action: string;
    userName: string;
    userRole: string;
    description: string;
    createdAt: string;
    meta?: Record<string, any>;
  }>;
  feedback?: {
    rating: number;
    comments?: string;
    submittedAt: string;
  };
  externalLeadId?: string;
  enquiryId?: string;
  unifiedBookingId?: string;
  source: "website" | "whatsapp" | "phone" | "walk-in" | "instagram" | "facebook" | "google" | "referral" | "other";
  // CRM fields
  dnpCount: number;
  followUpDate?: string;
  followUpNotes?: string;
  lostReason?: string;
  lostReasonOtherText?: string;
  conversionValue?: number;
  bookingRef?: { _id?: string; bookingId: string; totalAmount: number; paidAmount?: number; bookingStatus?: string; paymentFinanceStatus?: string; paymentStatus?: string; paymentLinkToken?: string; paymentLinkAmount?: number } | string;
  linkedBookings?: LinkedBookingSummary[];
  customerBookings?: LinkedBookingSummary[];
  travellerCount?: number;
  adultCount?: number;
  childCount?: number;
  infantCount?: number;
  budget?: number;
  tags: string[];
  channel?: string;
  brand?: "letslivetours";
  enquiryCategory?: "package" | "micro";
  microServices?: string[];
  linkedMicroOperations?: Array<{
    _id: string;
    operationId: string;
    destination: string;
    travelDates?: { start?: string; end?: string };
    sellingPrice?: number;
    status?: string;
    microServiceTypes?: string[];
    microMeta?: { bookingMode?: string; title?: string; [key: string]: any };
    publicToken?: string;
    createdAt?: string;
  }>;
  customerMicroOperations?: Enquiry["linkedMicroOperations"];
  callLog: CallLogEntry[];
  lastContactedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Career {
  _id: string;
  title: string;
  department: string;
  location: string;
  type: string;
  experience?: string;
  description?: string;
  requirements: string[];
  isActive: boolean;
  applicationsCount?: number;
  createdAt: string;
}

export interface NewsletterSubscriber {
  _id: string;
  email: string;
  isActive: boolean;
  subscribedAt: string;
}

export interface StatsData {
  totalBookings: number;
  totalRevenue: number;
  totalUsers: number;
  totalPackages: number;
  totalDestinations: number;
  pendingBookings: number;
  pendingReviews: number;
  newEnquiries: number;
}
