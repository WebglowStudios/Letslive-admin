import { MicroEnquiryRecord, MicroServiceType } from "./mockData";

export const MICRO_CRM_STATUS_COLORS: Record<string, string> = {
  new: "bg-blue-100 text-blue-700 border-blue-200",
  ytc: "bg-sky-100 text-sky-700 border-sky-200",
  assigned: "bg-indigo-100 text-indigo-700 border-indigo-200",
  responded: "bg-teal-100 text-teal-700 border-teal-200",
  dnp: "bg-red-100 text-red-700 border-red-200",
  busy: "bg-orange-100 text-orange-700 border-orange-200",
  "callback-scheduled": "bg-purple-100 text-purple-700 border-purple-200",
  "in-progress": "bg-cyan-100 text-cyan-700 border-cyan-200",
  "follow-up": "bg-amber-100 text-amber-700 border-amber-200",
  "whatsapp-sent": "bg-emerald-100 text-emerald-700 border-emerald-200",
  negotiation: "bg-violet-100 text-violet-700 border-violet-200",
  converted: "bg-emerald-100 text-emerald-800 border-emerald-300",
  closed: "bg-slate-100 text-slate-600 border-slate-200",
};

export const MICRO_CRM_STATUS_LABELS: Record<string, string> = {
  new: "Begin (New)",
  ytc: "YTC",
  assigned: "Assigned",
  responded: "Responded",
  dnp: "DNP",
  busy: "Busy",
  "callback-scheduled": "Callback",
  "in-progress": "In Progress",
  "follow-up": "Follow-Up",
  "whatsapp-sent": "WhatsApp / Quote Sent",
  negotiation: "Negotiation",
  converted: "Converted",
  closed: "Closed",
};

export const MICRO_FILTER_STATUS_ITEMS: { id: string; label: string; colorDot: string }[] = [
  { id: "new", label: "Begin (New)", colorDot: "bg-blue-500" },
  { id: "ytc", label: "YTC", colorDot: "bg-sky-500" },
  { id: "assigned", label: "Assigned", colorDot: "bg-indigo-500" },
  { id: "in-progress", label: "In Progress", colorDot: "bg-cyan-500" },
  { id: "follow-up", label: "Follow-Up", colorDot: "bg-amber-500" },
  { id: "whatsapp-sent", label: "WhatsApp / Quote Sent", colorDot: "bg-emerald-500" },
  { id: "callback-scheduled", label: "Callback", colorDot: "bg-purple-500" },
  { id: "negotiation", label: "Negotiation", colorDot: "bg-violet-500" },
  { id: "dnp", label: "DNP", colorDot: "bg-red-500" },
  { id: "busy", label: "Busy", colorDot: "bg-orange-500" },
  { id: "converted", label: "Converted", colorDot: "bg-emerald-600" },
  { id: "closed", label: "Closed", colorDot: "bg-slate-400" },
];

export const MICRO_PRIORITY_COLORS: Record<string, string> = {
  low: "bg-slate-100 text-slate-500",
  medium: "bg-blue-50 text-blue-600",
  high: "bg-amber-50 text-amber-600",
  urgent: "bg-red-100 text-red-700 font-bold",
};

export const MICRO_CHANNEL_ICONS: Record<string, string> = {
  website: "🌐 Website",
  whatsapp: "💬 Whatsapp",
  phone: "📞 Phone",
  "walk-in": "🚶 Walk-In",
  instagram: "📷 Instagram",
  facebook: "📘 Facebook",
  google: "🔍 Google",
  referral: "🤝 Referral",
  excel_import: "📊 Excel Import",
  email: "✉️ Email",
  other: "📌 Other",
};

export const ALL_MICRO_CHANNELS = [
  { id: "website", label: "Website", icon: "🌐" },
  { id: "whatsapp", label: "Whatsapp", icon: "💬" },
  { id: "phone", label: "Phone", icon: "📞" },
  { id: "walk-in", label: "Walk-In", icon: "🚶" },
  { id: "instagram", label: "Instagram", icon: "📷" },
  { id: "facebook", label: "Facebook", icon: "📘" },
  { id: "google", label: "Google", icon: "🔍" },
  { id: "referral", label: "Referral", icon: "🤝" },
  { id: "excel_import", label: "Excel Import", icon: "📊" },
];

export const MICRO_CALL_OUTCOME_ICONS: Record<string, string> = {
  answered: "✅",
  dnp: "📵",
  busy: "⏳",
  "whatsapp-sent": "💬",
  "email-sent": "✉️",
  "callback-scheduled": "📅",
  "wrong-number": "❌",
  "not-interested": "🚫",
};

export const MICRO_CALL_OUTCOME_COLORS: Record<string, string> = {
  answered: "bg-emerald-50 border-emerald-200 text-emerald-700",
  dnp: "bg-rose-50 border-rose-200 text-rose-700",
  busy: "bg-amber-50 border-amber-200 text-amber-700",
  "whatsapp-sent": "bg-teal-50 border-teal-200 text-teal-700",
  "email-sent": "bg-sky-50 border-sky-200 text-sky-700",
  "callback-scheduled": "bg-purple-50 border-purple-200 text-purple-700",
  "wrong-number": "bg-red-50 border-red-200 text-red-700",
  "not-interested": "bg-slate-100 border-slate-300 text-slate-600",
};

export const MICRO_SERVICE_BADGE: Record<MicroServiceType, { label: string; emoji: string; pillClass: string }> = {
  flight: { label: "Flight", emoji: "✈️", pillClass: "bg-sky-50 text-sky-700 border-sky-200" },
  hotel: { label: "Hotel", emoji: "🏨", pillClass: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  activity: { label: "Activity", emoji: "🎟️", pillClass: "bg-amber-50 text-amber-700 border-amber-200" },
  train: { label: "Train", emoji: "🚆", pillClass: "bg-orange-50 text-orange-700 border-orange-200" },
  cab: { label: "Transfer / Bus", emoji: "🚐", pillClass: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  visa: { label: "Visa", emoji: "🛂", pillClass: "bg-purple-50 text-purple-700 border-purple-200" },
  insurance: { label: "Insurance", emoji: "🛡️", pillClass: "bg-teal-50 text-teal-700 border-teal-200" },
  other: { label: "Agency Service", emoji: "✨", pillClass: "bg-rose-50 text-rose-700 border-rose-200" },
};

export function formatMicroDate(d?: string): string {
  if (!d) return "—";
  try {
    return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return d;
  }
}

export function formatMicroDateTime(d?: string): string {
  if (!d) return "—";
  try {
    return new Date(d).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return d;
  }
}

export function isMicroFollowUpDueToday(enq: MicroEnquiryRecord): boolean {
  if (!enq.followUpDate || enq.status === "converted" || enq.status === "closed") return false;
  const f = new Date(enq.followUpDate);
  const now = new Date();
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  return f <= endOfToday;
}

export function getMicroTotalPax(enq: MicroEnquiryRecord): number {
  return (enq.adults || 0) + (enq.children || 0) + (enq.infants || 0);
}
