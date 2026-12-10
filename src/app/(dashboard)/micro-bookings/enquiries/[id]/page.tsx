"use client";

import { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Phone,
  Mail,
  Calendar,
  MapPin,
  Users,
  IndianRupee,
  Edit3,
  Save,
  X,
  Check,
  Clock,
  CheckCircle,
  AlertTriangle,
  PhoneCall,
  Package,
  Copy,
  Send,
  Tag,
  User,
  Trash2,
  ExternalLink,
  FileText,
  Receipt,
  Unlink,
  RefreshCw,
} from "lucide-react";
import { MicroTestingBanner } from "@/components/micro-bookings/MicroTestingBanner";
import {
  INITIAL_MICRO_ENQUIRIES,
  MICRO_SALES_STAFF,
  MicroBookingRecord,
  MicroEnquiryCallLog,
  MicroEnquiryRecord,
  MicroEnquiryStatus,
  loadPreviewMicroBookings,
  loadPreviewMicroEnquiries,
  resetPreviewMicroEnquiries,
  savePreviewMicroEnquiries,
} from "@/components/micro-bookings/mockData";
import {
  MICRO_CALL_OUTCOME_COLORS,
  MICRO_CALL_OUTCOME_ICONS,
  MICRO_CHANNEL_ICONS,
  MICRO_CRM_STATUS_COLORS,
  MICRO_CRM_STATUS_LABELS,
  MICRO_PRIORITY_COLORS,
  MICRO_SERVICE_BADGE,
  formatMicroDate,
  formatMicroDateTime,
  getMicroTotalPax,
} from "@/components/micro-bookings/microCrmConstants";
import { generateMicroQuotationPdf } from "@/lib/generateMicroQuotationPdf";
import { generateMicroInvoicePdf } from "@/lib/generateMicroInvoicePdf";

function CallDots({ callLog, dnpCount }: { callLog: MicroEnquiryCallLog[]; dnpCount: number }) {
  const maxDots = 6;
  const dots = Array.from({ length: maxDots }, (_, i) => {
    const attempt = callLog[i];
    if (!attempt) return { color: "bg-slate-200", title: `Attempt ${i + 1}: Not attempted` };
    if (attempt.outcome === "answered") return { color: "bg-emerald-500", title: "Answered" };
    if (attempt.outcome === "dnp") return { color: "bg-red-500", title: "DNP (Did Not Pick Up)" };
    if (attempt.outcome === "busy") return { color: "bg-orange-400", title: "Busy" };
    if (attempt.outcome === "whatsapp-sent") return { color: "bg-teal-500", title: "WhatsApp Sent" };
    if (attempt.outcome === "callback-scheduled") return { color: "bg-purple-500", title: "Callback Scheduled" };
    return { color: "bg-slate-400", title: attempt.outcome };
  });

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        {dots.map((d, idx) => (
          <span key={idx} className={`w-3.5 h-3.5 rounded-full ${d.color} transition-all`} title={d.title} />
        ))}
        <span className="text-xs font-semibold text-slate-600 ml-1">{callLog.length} attempt(s)</span>
      </div>
      <div className="flex items-center gap-3 text-[11px] text-slate-500">
        <span>DNP count: <strong className={dnpCount > 0 ? "text-red-600" : "text-slate-700"}>{dnpCount}</strong></span>
        <span>Max limit: 6</span>
      </div>
    </div>
  );
}

interface TimelineItem {
  id: string;
  type:
    | "created"
    | "requirements"
    | "acquisition"
    | "call"
    | "note"
    | "status"
    | "itinerary_linked"
    | "booking_link_sent"
    | "converted"
    | "closed";
  icon: string;
  badgeText: string;
  badgeClass: string;
  title: string;
  description?: string;
  date: string;
  by?: string;
  meta?: Record<string, string>;
}

const LOST_REASONS = [
  { id: "wrong-phone-number", label: "Wrong / Unreachable Phone Number" },
  { id: "no-budget", label: "Budget Mismatch / Fare Too High" },
  { id: "went-elsewhere", label: "Booked Direct / Other Portal" },
  { id: "not-responding", label: "Customer Not Responding (Max DNP)" },
  { id: "not-interested", label: "Trip Cancelled / Not Interested" },
  { id: "timing", label: "Dates / Availability Mismatch" },
  { id: "other", label: "Other Reason" },
];

export default function MicroEnquiryDetailPage() {
  const params = useParams();
  const router = useRouter();
  const enquiryId = String(params?.id || "");

  const [enquiries, setEnquiries] = useState<MicroEnquiryRecord[]>(INITIAL_MICRO_ENQUIRIES);
  const [bookings, setBookings] = useState<MicroBookingRecord[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Inline Customer Info Editor
  const [editingInfo, setEditingInfo] = useState(false);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editDest, setEditDest] = useState("");
  const [editTravelDate, setEditTravelDate] = useState("");
  const [editBudget, setEditBudget] = useState("");
  const [editReqTitle, setEditReqTitle] = useState("");

  // Note / Tag / Follow-up state
  const [noteText, setNoteText] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [timelineFilter, setTimelineFilter] = useState<"all" | "lifecycle" | "calls" | "notes" | "proposals">("all");
  const [followUpDate, setFollowUpDate] = useState("");
  const [followUpTime, setFollowUpTime] = useState("11:00");
  const [followUpNotes, setFollowUpNotes] = useState("");
  const [followUpSaved, setFollowUpSaved] = useState(false);

  // Modals
  const [showLogCall, setShowLogCall] = useState(false);
  const [callOutcome, setCallOutcome] = useState<MicroEnquiryCallLog["outcome"]>("answered");
  const [callDuration, setCallDuration] = useState("4");
  const [callNote, setCallNote] = useState("");
  const [callCallbackDate, setCallCallbackDate] = useState("");

  const [showLinkExistingModal, setShowLinkExistingModal] = useState(false);
  const [showSendLinkModal, setShowSendLinkModal] = useState(false);
  const [showMarkLostModal, setShowMarkLostModal] = useState(false);
  const [lostReason, setLostReason] = useState("no-budget");
  const [lostReasonOtherText, setLostReasonOtherText] = useState("");

  useEffect(() => {
    const loadedEnqs = loadPreviewMicroEnquiries();
    setEnquiries(loadedEnqs);
    setBookings(loadPreviewMicroBookings());
    const found = loadedEnqs.find((x) => x.id === enquiryId);
    if (found) {
      setEditName(found.customerName);
      setEditPhone(found.phone);
      setEditEmail(found.email);
      setEditDest(found.sectorOrDestination);
      setEditTravelDate(found.travelDate || "");
      setEditBudget(found.budget ? String(found.budget) : "");
      setEditReqTitle(found.requirementTitle);
      if (found.followUpDate) {
        const dt = new Date(found.followUpDate);
        if (!isNaN(dt.getTime())) {
          setFollowUpDate(found.followUpDate.slice(0, 10));
          setFollowUpTime(found.followUpDate.includes("T") ? found.followUpDate.slice(11, 16) : "11:00");
        }
      }
      setFollowUpNotes(found.followUpNotes || "");
    }
    setLoaded(true);
  }, [enquiryId]);

  const enquiry = useMemo(() => enquiries.find((e) => e.id === enquiryId) || null, [enquiries, enquiryId]);

  const linkedBookings = useMemo(() => {
    if (!enquiry) return [];
    const ids = Array.from(
      new Set([
        ...(enquiry.linkedBookingIds || []),
        ...(enquiry.linkedBookingId ? [enquiry.linkedBookingId] : []),
      ])
    );
    return ids
      .map((bid) => bookings.find((b) => b.id === bid))
      .filter((b): b is MicroBookingRecord => Boolean(b));
  }, [enquiry, bookings]);

  const flashToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const updateCurrentEnquiry = (updater: (cur: MicroEnquiryRecord) => MicroEnquiryRecord) => {
    const next = enquiries.map((e) => (e.id === enquiryId ? updater(e) : e));
    setEnquiries(next);
    savePreviewMicroEnquiries(next);
  };

  const handleReset = () => {
    const fresh = resetPreviewMicroEnquiries();
    setEnquiries(fresh);
    flashToast("Sample Micro Enquiries restored");
  };

  const saveCustomerEdits = () => {
    updateCurrentEnquiry((cur) => ({
      ...cur,
      customerName: editName.trim() || cur.customerName,
      phone: editPhone.trim() || cur.phone,
      email: editEmail.trim() || cur.email,
      sectorOrDestination: editDest.trim() || cur.sectorOrDestination,
      travelDate: editTravelDate || cur.travelDate,
      budget: editBudget ? Number(editBudget) : undefined,
      requirementTitle: editReqTitle.trim() || cur.requirementTitle,
    }));
    setEditingInfo(false);
    flashToast("Lead details saved in preview");
  };

  const addTag = (raw: string) => {
    const clean = raw.trim().replace(/,$/, "");
    if (!clean || !enquiry) return;
    if ((enquiry.tags || []).includes(clean)) return;
    updateCurrentEnquiry((cur) => ({ ...cur, tags: [...(cur.tags || []), clean] }));
  };

  const removeTag = (tag: string) => {
    updateCurrentEnquiry((cur) => ({ ...cur, tags: (cur.tags || []).filter((t) => t !== tag) }));
  };

  const reassignTo = (staffName: string) => {
    const nowIso = new Date().toISOString();
    updateCurrentEnquiry((cur) => ({
      ...cur,
      assignedTo: staffName,
      status: staffName && cur.status === "new" ? "assigned" : cur.status,
      timelineEvents: [
        {
          id: `tl-${Date.now()}`,
          type: "assigned",
          title: staffName ? `Lead assigned to ${staffName}` : "Lead unassigned",
          date: nowIso,
          by: "Sales Manager",
        },
        ...(cur.timelineEvents || []),
      ],
    }));
    flashToast(staffName ? `Assigned to ${staffName}` : "Lead unassigned");
  };

  const updateStatus = (nextStatus: string) => {
    if (nextStatus === "closed") {
      setShowMarkLostModal(true);
      return;
    }
    const nowIso = new Date().toISOString();
    updateCurrentEnquiry((cur) => ({
      ...cur,
      status: nextStatus as MicroEnquiryStatus,
      timelineEvents: [
        {
          id: `tl-${Date.now()}`,
          type: nextStatus === "converted" ? "converted" : "status_change",
          title: `Status updated to ${MICRO_CRM_STATUS_LABELS[nextStatus] || nextStatus}`,
          date: nowIso,
          by: cur.assignedTo || "Sales Desk",
        },
        ...(cur.timelineEvents || []),
      ],
    }));
    flashToast(`Status changed to ${MICRO_CRM_STATUS_LABELS[nextStatus] || nextStatus}`);
  };

  const updatePriority = (priority: "low" | "medium" | "high" | "urgent") => {
    updateCurrentEnquiry((cur) => ({ ...cur, priority }));
    flashToast(`Priority updated to ${priority}`);
  };

  const addNote = () => {
    const clean = noteText.trim();
    if (!clean || !enquiry) return;
    const nowIso = new Date().toISOString();
    updateCurrentEnquiry((cur) => ({
      ...cur,
      noteEntries: [
        {
          id: `note-${Date.now()}`,
          text: clean,
          by: cur.assignedTo || "Sales Desk",
          date: nowIso,
        },
        ...(cur.noteEntries || []),
      ],
    }));
    setNoteText("");
    flashToast("Internal note added");
  };

  const saveFollowUp = () => {
    if (!followUpDate) return;
    const iso = `${followUpDate}T${followUpTime || "11:00"}:00`;
    const nowIso = new Date().toISOString();
    updateCurrentEnquiry((cur) => ({
      ...cur,
      followUpDate: iso,
      followUpNotes: followUpNotes.trim() || undefined,
      status:
        cur.status === "new" || cur.status === "assigned" ? "follow-up" : cur.status,
      timelineEvents: [
        {
          id: `tl-${Date.now()}`,
          type: "followup",
          title: `Follow-up scheduled for ${formatMicroDateTime(iso)}`,
          description: followUpNotes.trim() || undefined,
          date: nowIso,
          by: cur.assignedTo || "Sales Desk",
        },
        ...(cur.timelineEvents || []),
      ],
    }));
    setFollowUpSaved(true);
    setTimeout(() => setFollowUpSaved(false), 2500);
    flashToast("Follow-up reminder scheduled");
  };

  const clearFollowUp = () => {
    updateCurrentEnquiry((cur) => ({ ...cur, followUpDate: undefined, followUpNotes: undefined }));
    setFollowUpDate("");
    setFollowUpNotes("");
    flashToast("Follow-up cleared");
  };

  const submitCallLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!enquiry) return;
    const nowIso = new Date().toISOString();
    const newAttempt: MicroEnquiryCallLog = {
      id: `call-${Date.now()}`,
      outcome: callOutcome,
      duration: callOutcome === "answered" ? Number(callDuration) || 1 : undefined,
      notes: callNote.trim() || undefined,
      callbackDate: callOutcome === "callback-scheduled" ? callCallbackDate || undefined : undefined,
      by: enquiry.assignedTo || "Sales Desk",
      attemptedAt: nowIso,
    };

    const nextStatus: MicroEnquiryStatus =
      callOutcome === "dnp"
        ? "dnp"
        : callOutcome === "busy"
        ? "busy"
        : callOutcome === "callback-scheduled"
        ? "callback-scheduled"
        : callOutcome === "whatsapp-sent"
        ? "whatsapp-sent"
        : callOutcome === "answered" && (enquiry.status === "new" || enquiry.status === "assigned" || enquiry.status === "dnp")
        ? "in-progress"
        : enquiry.status;

    updateCurrentEnquiry((cur) => ({
      ...cur,
      callLog: [...(cur.callLog || []), newAttempt],
      dnpCount: (cur.dnpCount || 0) + (callOutcome === "dnp" ? 1 : 0),
      lastContactedAt: callOutcome === "answered" || callOutcome === "whatsapp-sent" ? nowIso : cur.lastContactedAt,
      status: nextStatus,
      followUpDate: callOutcome === "callback-scheduled" && callCallbackDate ? callCallbackDate : cur.followUpDate,
    }));

    setShowLogCall(false);
    setCallNote("");
    flashToast("Call outcome logged");
  };

  const confirmMarkLost = () => {
    const nowIso = new Date().toISOString();
    const label = LOST_REASONS.find((r) => r.id === lostReason)?.label || lostReason;
    updateCurrentEnquiry((cur) => ({
      ...cur,
      status: "closed",
      lostReason,
      lostReasonOtherText: lostReason === "other" ? lostReasonOtherText.trim() : undefined,
      timelineEvents: [
        {
          id: `tl-${Date.now()}`,
          type: "closed",
          title: `Lead Closed / Marked Lost (${label})`,
          description: lostReason === "other" ? lostReasonOtherText.trim() : undefined,
          date: nowIso,
          by: cur.assignedTo || "Sales Desk",
        },
        ...(cur.timelineEvents || []),
      ],
    }));
    setShowMarkLostModal(false);
    flashToast("Lead marked Closed / Lost");
  };

  const linkExistingBooking = (bookingId: string) => {
    const b = bookings.find((x) => x.id === bookingId);
    if (!b || !enquiry) return;
    const nowIso = new Date().toISOString();
    updateCurrentEnquiry((cur) => {
      const prev = cur.linkedBookingIds || (cur.linkedBookingId ? [cur.linkedBookingId] : []);
      const nextIds = prev.includes(bookingId) ? prev : [bookingId, ...prev];
      return {
        ...cur,
        linkedBookingId: bookingId,
        linkedBookingIds: nextIds,
        status: b.status === "quote" ? "whatsapp-sent" : "converted",
        timelineEvents: [
          {
            id: `tl-${Date.now()}`,
            type: b.status === "quote" ? "quote_linked" : "converted",
            title: `${b.status === "quote" ? "Quotation" : "Micro Booking"} ${b.id} linked`,
            description: `${b.title} · ₹${b.sellingPrice.toLocaleString("en-IN")}`,
            date: nowIso,
            by: cur.assignedTo || "Sales Desk",
          },
          ...(cur.timelineEvents || []),
        ],
      };
    });
    setShowLinkExistingModal(false);
    flashToast(`Linked ${bookingId}`);
  };

  const delinkBooking = (bookingId: string) => {
    updateCurrentEnquiry((cur) => {
      const remaining = (cur.linkedBookingIds || []).filter((id) => id !== bookingId);
      return {
        ...cur,
        linkedBookingIds: remaining,
        linkedBookingId: cur.linkedBookingId === bookingId ? remaining[0] : cur.linkedBookingId,
      };
    });
    flashToast(`Delinked ${bookingId}`);
  };

  const handleSendBookingLink = (mode: "copy" | "whatsapp") => {
    const sharePath = linkedBookings[0]
      ? `/micro-bookings/view/${linkedBookings[0].id}`
      : `/micro-bookings/new?enquiryId=${enquiryId}`;
    const url = typeof window !== "undefined" ? `${window.location.origin}${sharePath}` : sharePath;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    const nowIso = new Date().toISOString();
    updateCurrentEnquiry((cur) => ({
      ...cur,
      status: cur.status === "new" || cur.status === "assigned" ? "whatsapp-sent" : cur.status,
      timelineEvents: [
        {
          id: `tl-${Date.now()}`,
          type: "booking_link_sent",
          title: mode === "whatsapp" ? "Quote / Booking link sent via WhatsApp" : "Quote / Booking link copied",
          description: url,
          date: nowIso,
          by: cur.assignedTo || "Sales Desk",
        },
        ...(cur.timelineEvents || []),
      ],
    }));
    setShowSendLinkModal(false);
    flashToast(mode === "whatsapp" ? "WhatsApp proposal link logged & copied" : "Link copied to clipboard");
  };

  const deletePreviewLead = () => {
    if (!confirm("Delete this preview enquiry from browser sessionStorage?")) return;
    const remaining = enquiries.filter((e) => e.id !== enquiryId);
    savePreviewMicroEnquiries(remaining);
    router.push("/micro-bookings/enquiries");
  };

  // Build unified Timeline matching /enquiries/[id]
  const timeline: TimelineItem[] = useMemo(() => {
    if (!enquiry) return [];
    const items: TimelineItem[] = [];

    items.push({
      id: "created",
      type: "created",
      icon: "✨",
      badgeText: "LEAD CREATED",
      badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
      title: `Enquiry ${enquiry.enquiryNumber || enquiry.id} created`,
      date: enquiry.createdAt,
    });

    items.push({
      id: "requirements",
      type: "requirements",
      icon: "🎯",
      badgeText: "REQUIREMENTS",
      badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
      title: enquiry.requirementTitle,
      description: enquiry.notes || undefined,
      date: enquiry.createdAt,
    });

    items.push({
      id: "acq",
      type: "acquisition",
      icon: "📡",
      badgeText: "CHANNEL",
      badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
      title: `${MICRO_CHANNEL_ICONS[enquiry.channel] || enquiry.channel} · ${MICRO_SERVICE_BADGE[enquiry.serviceType].label}`,
      description: enquiry.source ? `Source: ${enquiry.source}` : undefined,
      date: enquiry.createdAt,
    });

    (enquiry.callLog || []).forEach((c) => {
      items.push({
        id: c.id,
        type: "call",
        icon: MICRO_CALL_OUTCOME_ICONS[c.outcome] || "📞",
        badgeText: `CALL · ${c.outcome.toUpperCase()}`,
        badgeClass: MICRO_CALL_OUTCOME_COLORS[c.outcome] || "bg-slate-100 text-slate-700 border-slate-200",
        title:
          c.outcome === "answered"
            ? `Call answered (${c.duration || 1} min)`
            : c.outcome === "dnp"
            ? "Did Not Pick Up (DNP)"
            : c.outcome.replace("-", " ").toUpperCase(),
        description: c.notes,
        date: c.attemptedAt,
        by: c.by,
        meta: { outcome: c.outcome },
      });
    });

    (enquiry.noteEntries || []).forEach((n) => {
      items.push({
        id: n.id,
        type: "note",
        icon: "📝",
        badgeText: "INTERNAL NOTE",
        badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
        title: "Staff Note Added",
        description: n.text,
        date: n.date,
        by: n.by,
      });
    });

    (enquiry.timelineEvents || []).forEach((ev) => {
      const mappedType: TimelineItem["type"] =
        ev.type === "quote_linked"
          ? "itinerary_linked"
          : ev.type === "booking_link_sent"
          ? "booking_link_sent"
          : ev.type === "converted"
          ? "converted"
          : ev.type === "closed"
          ? "closed"
          : "status";
      items.push({
        id: ev.id,
        type: mappedType,
        icon:
          ev.type === "converted"
            ? "🎉"
            : ev.type === "quote_linked"
            ? "📄"
            : ev.type === "booking_link_sent"
            ? "📤"
            : ev.type === "closed"
            ? "🚫"
            : "🔄",
        badgeText: ev.type.replace("_", " ").toUpperCase(),
        badgeClass:
          ev.type === "converted"
            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
            : ev.type === "quote_linked"
            ? "bg-rose-50 text-rose-700 border-rose-200"
            : "bg-slate-100 text-slate-700 border-slate-200",
        title: ev.title,
        description: ev.description,
        date: ev.date,
        by: ev.by,
      });
    });

    return items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [enquiry]);

  const filteredTimeline = useMemo(() => {
    if (timelineFilter === "all") return timeline;
    if (timelineFilter === "calls") return timeline.filter((t) => t.type === "call");
    if (timelineFilter === "notes") return timeline.filter((t) => t.type === "note");
    if (timelineFilter === "proposals") {
      return timeline.filter(
        (t) => t.type === "itinerary_linked" || t.type === "booking_link_sent" || t.type === "converted"
      );
    }
    return timeline.filter(
      (t) => t.type === "created" || t.type === "status" || t.type === "converted" || t.type === "closed"
    );
  }, [timeline, timelineFilter]);

  if (!loaded) {
    return (
      <div className="p-10 text-center text-sm text-slate-500">Loading micro enquiry preview...</div>
    );
  }

  if (!enquiry) {
    return (
      <div className="space-y-4">
        <MicroTestingBanner onResetPreview={handleReset} />
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <p className="text-base font-bold text-slate-800">Micro Enquiry &quot;{enquiryId}&quot; not found</p>
          <p className="text-xs text-slate-500">It may have been removed or sample data was not initialized.</p>
          <Link
            href="/micro-bookings/enquiries"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-600 text-white text-xs font-semibold"
          >
            <ArrowLeft size={13} /> Back to Micro Enquiries
          </Link>
        </div>
      </div>
    );
  }

  const svc = MICRO_SERVICE_BADGE[enquiry.serviceType] || MICRO_SERVICE_BADGE.flight;
  const paxTotal = getMicroTotalPax(enquiry);
  const waPhone = (enquiry.phone || "").replace(/[^0-9]/g, "");

  return (
    <div className="space-y-4">
      <MicroTestingBanner onResetPreview={handleReset} />

      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2">
          <Check size={14} className="text-emerald-400" />
          {toastMsg}
        </div>
      )}

      {/* Breadcrumb + Top Lead Header (Exact Sales [id] UI) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/micro-bookings/enquiries"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 text-xs font-semibold shadow-xs"
          >
            <ArrowLeft size={13} /> Enquiries
          </Link>
          <span className="text-xs font-mono font-bold text-cyan-700 bg-cyan-50 border border-cyan-200 px-2.5 py-1 rounded-lg">
            {enquiry.enquiryNumber || enquiry.id}
          </span>
          {linkedBookings[0] && (
            <Link
              href={`/micro-bookings/ops/${linkedBookings[0].id}`}
              className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg hover:bg-emerald-100"
            >
              {linkedBookings[0].id}
            </Link>
          )}
          <h1 className="text-lg font-bold text-slate-900">{enquiry.customerName}</h1>
          <span
            className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
              MICRO_CRM_STATUS_COLORS[enquiry.status] || "bg-slate-100 text-slate-700 border-slate-200"
            }`}
          >
            {MICRO_CRM_STATUS_LABELS[enquiry.status] || enquiry.status}
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-300">
            <Tag size={11} /> MICRO BOOKING
          </span>
          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${svc.pillClass}`}>
            {svc.emoji} {svc.label}
          </span>
        </div>

        <button
          type="button"
          onClick={deletePreviewLead}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold cursor-pointer"
        >
          <Trash2 size={13} /> Delete
        </button>
      </div>

      {/* Exact 3-Column Sales Layout: [300px_1fr_280px] */}
      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr_280px] gap-4 items-start">
        {/* ─── LEFT COLUMN (300px): Customer Identity, Requirements, Linked Micro Quotes, Tags, CallDots ─── */}
        <div className="space-y-4">
          {/* Customer Info Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Lead Details</p>
              {!editingInfo ? (
                <button
                  type="button"
                  onClick={() => setEditingInfo(true)}
                  className="text-xs font-semibold text-cyan-600 hover:text-cyan-700 flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 size={12} /> Edit
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={saveCustomerEdits}
                    className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingInfo(false)}
                    className="text-xs text-slate-500 px-1.5 py-0.5"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            {editingInfo ? (
              <div className="space-y-2.5 text-xs">
                <div>
                  <label className="text-[10px] font-semibold text-slate-500">Full Name</label>
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs mt-0.5"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-slate-500">Phone</label>
                  <input
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs mt-0.5"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-slate-500">Email</label>
                  <input
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs mt-0.5"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-slate-500">Requirement</label>
                  <input
                    value={editReqTitle}
                    onChange={(e) => setEditReqTitle(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs mt-0.5"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-slate-500">Destination / Sector</label>
                  <input
                    value={editDest}
                    onChange={(e) => setEditDest(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs mt-0.5"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500">Travel Date</label>
                    <input
                      type="date"
                      value={editTravelDate}
                      onChange={(e) => setEditTravelDate(e.target.value)}
                      className="w-full border border-slate-200 rounded-lg px-2 py-1 text-xs mt-0.5"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500">Budget (₹)</label>
                    <input
                      type="number"
                      value={editBudget}
                      onChange={(e) => setEditBudget(e.target.value)}
                      className="w-full border border-slate-200 rounded-lg px-2 py-1 text-xs mt-0.5"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-sm">
                <div>
                  <p className="font-bold text-slate-900">{enquiry.customerName}</p>
                  <p className="text-xs text-slate-400">
                    {MICRO_CHANNEL_ICONS[enquiry.channel] || enquiry.channel}
                  </p>
                </div>

                <div className="space-y-1.5 text-xs">
                  <a
                    href={`mailto:${enquiry.email}`}
                    className="flex items-center gap-2 text-slate-600 hover:text-cyan-700"
                  >
                    <Mail size={13} className="text-slate-400 shrink-0" />
                    <span className="truncate">{enquiry.email}</span>
                  </a>
                  <a
                    href={`tel:${enquiry.phone}`}
                    className="flex items-center gap-2 text-slate-600 hover:text-cyan-700 font-medium"
                  >
                    <Phone size={13} className="text-slate-400 shrink-0" />
                    <span>{enquiry.phone}</span>
                  </a>
                </div>

                {waPhone && (
                  <a
                    href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
                      `Hi ${enquiry.customerName}, sharing your ${svc.label} quote details from LetsLive Tours...`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                  >
                    💬 WhatsApp Customer
                  </a>
                )}

                <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
                  <div className="flex items-start gap-2">
                    <MapPin size={13} className="text-cyan-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase">Sector / Destination</span>
                      <span className="font-semibold text-slate-800">{enquiry.sectorOrDestination}</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Calendar size={13} className="text-slate-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase">Travel Date</span>
                      <span className="font-semibold text-slate-800">{formatMicroDate(enquiry.travelDate)}</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Users size={13} className="text-slate-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase">Travellers</span>
                      <span className="font-semibold text-slate-800">
                        {paxTotal} Pax ({enquiry.adults} Adult{enquiry.adults === 1 ? "" : "s"}
                        {enquiry.children > 0 ? `, ${enquiry.children} Child` : ""})
                      </span>
                    </div>
                  </div>
                  {enquiry.budget ? (
                    <div className="flex items-start gap-2">
                      <IndianRupee size={13} className="text-slate-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase">Est. Budget</span>
                        <span className="font-bold text-slate-900">
                          ₹{enquiry.budget.toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            )}

            {/* Linked Micro Quotations / Bookings (mirrors Linked Itineraries toolbar in Main Sales) */}
            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Linked Micro Quotes ({linkedBookings.length})
                </p>
                <Link
                  href={`/micro-bookings/new?enquiryId=${enquiry.id}`}
                  className="text-[11px] font-semibold text-cyan-600 hover:underline"
                >
                  + New Quote
                </Link>
              </div>

              {linkedBookings.length === 0 ? (
                <p className="text-xs text-slate-400 italic">No Micro Quotation or Booking linked yet.</p>
              ) : (
                <div className="space-y-2">
                  {linkedBookings.map((b) => (
                    <div
                      key={b.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-mono font-bold text-cyan-700">{b.id}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            b.status === "quote"
                              ? "bg-amber-100 text-amber-800"
                              : b.status === "confirmed"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-blue-100 text-blue-700"
                          }`}
                        >
                          {b.status === "quote" ? "Quotation" : b.status}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-800 line-clamp-2">{b.title}</p>
                      <p className="text-[11px] font-bold text-slate-700">
                        Total: ₹{b.sellingPrice.toLocaleString("en-IN")}
                      </p>

                      {/* Action Toolbar matching Linked Itinerary actions */}
                      <div className="flex flex-wrap gap-1 pt-1">
                        <Link
                          href={`/micro-bookings/ops/${b.id}${b.status === "quote" ? "?tab=quote" : ""}`}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-slate-200 text-[10px] font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <ExternalLink size={10} /> Open
                        </Link>
                        {b.status === "quote" ? (
                          <button
                            type="button"
                            onClick={() => generateMicroQuotationPdf(b)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-slate-200 text-[10px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            <FileText size={10} /> Quote PDF
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => generateMicroInvoicePdf(b)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-slate-200 text-[10px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            <Receipt size={10} /> Tax Invoice
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            const url =
                              typeof window !== "undefined"
                                ? `${window.location.origin}/micro-bookings/view/${b.id}`
                                : `/micro-bookings/view/${b.id}`;
                            navigator.clipboard?.writeText(url).catch(() => {});
                            flashToast(`Copied share link for ${b.id}`);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-slate-200 text-[10px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <Copy size={10} /> Copy Link
                        </button>
                        <button
                          type="button"
                          onClick={() => delinkBooking(b.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-rose-200 text-[10px] font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Unlink size={10} /> Delink
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Tags */}
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <p className="text-xs font-medium text-slate-500 flex items-center gap-1">
                <Tag size={11} /> Tags
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(enquiry.tags || []).map((tag) => (
                  <span
                    key={tag}
                    className="flex items-center gap-1 px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full text-[10px] font-medium group"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      className="opacity-50 group-hover:opacity-100 hover:text-red-600"
                    >
                      <X size={9} />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      addTag(tagInput);
                      setTagInput("");
                    }
                  }}
                  placeholder="Add tag, press Enter..."
                  className="flex-1 border border-slate-200 rounded-lg px-2 py-1 text-[11px] focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
                <button
                  type="button"
                  onClick={() => {
                    addTag(tagInput);
                    setTagInput("");
                  }}
                  className="px-2 py-1 bg-slate-100 hover:bg-slate-200 rounded-lg text-[10px] text-slate-600 font-medium"
                >
                  Add
                </button>
              </div>
            </div>

            {/* Assigned To */}
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <p className="text-xs font-medium text-slate-500 flex items-center gap-1">
                <User size={11} /> Assigned To
              </p>
              <select
                value={enquiry.assignedTo}
                onChange={(e) => reassignTo(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                <option value="">Unassigned</option>
                {MICRO_SALES_STAFF.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Call Attempts Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Call Attempts</p>
            <CallDots callLog={enquiry.callLog || []} dnpCount={enquiry.dnpCount || 0} />
            {enquiry.lastContactedAt && (
              <p className="text-xs text-slate-400 mt-2 flex items-center gap-1">
                <CheckCircle size={11} className="text-emerald-500" />
                Last contact: {formatMicroDate(enquiry.lastContactedAt)}
              </p>
            )}
            {(enquiry.dnpCount || 0) >= 6 && (
              <p className="text-xs text-red-600 mt-2 flex items-center gap-1">
                <AlertTriangle size={11} /> Consider closing this lead
              </p>
            )}
          </div>
        </div>

        {/* ─── CENTER COLUMN (1fr): Original Message, Add Note, Filterable Timeline ─── */}
        <div className="space-y-4">
          {enquiry.notes && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                Original Customer Message & Requirement
              </p>
              <p className="text-sm font-semibold text-slate-800 mb-1">{enquiry.requirementTitle}</p>
              <p className="text-sm text-slate-600 leading-relaxed">{enquiry.notes}</p>
            </div>
          )}

          {/* Add Note Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Add Note</p>
            <div className="flex gap-2">
              <textarea
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    addNote();
                  }
                }}
                rows={2}
                placeholder="Add an internal note... (Enter to save)"
                className="flex-1 px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500 resize-none"
              />
              <button
                type="button"
                onClick={addNote}
                disabled={!noteText.trim()}
                className="px-4 py-2 bg-cyan-600 text-white rounded-xl text-xs font-semibold hover:bg-cyan-700 disabled:opacity-40 self-end cursor-pointer"
              >
                <Save size={14} />
              </button>
            </div>
          </div>

          {/* Timeline & Activity Feed */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Timeline & Activity Feed
                </p>
                <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-slate-100 text-slate-600">
                  {timeline.length} updates
                </span>
              </div>

              <div className="flex items-center gap-1 overflow-x-auto text-xs pb-1 sm:pb-0">
                {[
                  { id: "all", label: `All (${timeline.length})` },
                  { id: "lifecycle", label: "Lifecycle" },
                  { id: "calls", label: `Calls (${enquiry.callLog?.length || 0})` },
                  { id: "notes", label: `Notes (${enquiry.noteEntries?.length || 0})` },
                  { id: "proposals", label: "Proposals & Booking" },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTimelineFilter(t.id as any)}
                    className={`px-2.5 py-1 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap ${
                      timelineFilter === t.id
                        ? "bg-cyan-600 text-white shadow-sm"
                        : "text-slate-500 hover:bg-slate-100"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredTimeline.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">No activity matching filter</p>
            ) : (
              <div className="space-y-0 pt-1">
                {filteredTimeline.map((item, i) => (
                  <div key={item.id || i} className="flex gap-3 group">
                    <div className="flex flex-col items-center shrink-0">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center text-sm shadow-sm border-2 ${
                          item.type === "call"
                            ? MICRO_CALL_OUTCOME_COLORS[item.meta?.outcome || ""] || "bg-emerald-50 border-emerald-200"
                            : item.type === "note"
                            ? "bg-sky-50 border-sky-200 text-sky-700"
                            : item.type === "converted"
                            ? "bg-emerald-100 border-emerald-400 text-emerald-800"
                            : item.type === "closed"
                            ? "bg-red-50 border-red-200 text-red-700"
                            : item.type === "requirements"
                            ? "bg-purple-50 border-purple-200 text-purple-700"
                            : item.type === "acquisition"
                            ? "bg-indigo-50 border-indigo-200 text-indigo-700"
                            : item.type === "itinerary_linked"
                            ? "bg-rose-50 border-rose-200 text-rose-700"
                            : item.type === "booking_link_sent"
                            ? "bg-blue-50 border-blue-200 text-blue-700"
                            : "bg-slate-50 border-slate-200 text-slate-700"
                        }`}
                      >
                        {item.icon}
                      </div>
                      {i < filteredTimeline.length - 1 && (
                        <div className="w-px flex-1 my-1 bg-slate-200 min-h-[28px]" />
                      )}
                    </div>

                    <div className="pb-5 flex-1 min-w-0">
                      <div className="bg-slate-50/70 hover:bg-slate-50 transition-colors rounded-xl p-3 border border-slate-200/70">
                        <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1.5">
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border tracking-wider ${item.badgeClass}`}>
                            {item.badgeText}
                          </span>
                          <span className="text-[11px] text-slate-400 flex items-center gap-1">
                            <Clock size={11} className="text-slate-400" />
                            {formatMicroDateTime(item.date)}
                          </span>
                        </div>

                        <p className="text-sm font-semibold text-slate-800 leading-snug">{item.title}</p>

                        {item.description && (
                          <div className="mt-1.5 text-xs text-slate-600 leading-relaxed break-words bg-white rounded-lg p-2.5 border border-slate-200/80 shadow-xs">
                            {item.description}
                          </div>
                        )}

                        {item.type === "requirements" && (
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            <span className="inline-flex items-center gap-1 text-[11px] bg-purple-50 text-purple-700 px-2 py-0.5 rounded-md font-medium border border-purple-100">
                              <MapPin size={10} /> {enquiry.sectorOrDestination}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] bg-purple-50 text-purple-700 px-2 py-0.5 rounded-md font-medium border border-purple-100">
                              <Users size={10} /> {paxTotal} Pax
                            </span>
                            {enquiry.budget ? (
                              <span className="inline-flex items-center gap-1 text-[11px] bg-purple-50 text-purple-700 px-2 py-0.5 rounded-md font-medium border border-purple-100">
                                <IndianRupee size={10} /> ₹{enquiry.budget.toLocaleString("en-IN")}
                              </span>
                            ) : null}
                            <span className="inline-flex items-center gap-1 text-[11px] bg-purple-50 text-purple-700 px-2 py-0.5 rounded-md font-medium border border-purple-100">
                              <Calendar size={10} /> {formatMicroDate(enquiry.travelDate)}
                            </span>
                          </div>
                        )}

                        {item.by && (
                          <div className="flex items-center gap-1.5 mt-2 pt-1.5 border-t border-slate-200/60 text-[11px] text-slate-400">
                            <User size={10} />
                            <span>
                              Recorded by <strong className="font-semibold text-slate-600">{item.by}</strong>
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ─── RIGHT COLUMN (280px): Status/Priority, Log Call, Follow-up, Actions ─── */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Status</p>
              <select
                value={enquiry.status}
                onChange={(e) => updateStatus(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                {[
                  "new",
                  "ytc",
                  "assigned",
                  "in-progress",
                  "follow-up",
                  "whatsapp-sent",
                  "callback-scheduled",
                  "negotiation",
                  "dnp",
                  "converted",
                  "closed",
                ].map((s) => (
                  <option key={s} value={s}>
                    {MICRO_CRM_STATUS_LABELS[s] || s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Priority</p>
              <select
                value={enquiry.priority}
                onChange={(e) => updatePriority(e.target.value as any)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500 capitalize"
              >
                {["low", "medium", "high", "urgent"].map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2.5">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Actions</p>

            <button
              type="button"
              onClick={() => setShowLogCall(true)}
              className="w-full flex items-center gap-3 px-4 py-3 bg-cyan-600 text-white rounded-xl text-sm font-semibold hover:bg-cyan-700 transition-colors cursor-pointer"
            >
              <PhoneCall size={16} /> Log a Call
            </button>

            {/* Follow-up Reminder */}
            <div className="space-y-2.5 p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Calendar size={13} className="text-purple-600" /> Schedule Follow-up
                </p>
                {enquiry.followUpDate && (
                  <button
                    type="button"
                    onClick={clearFollowUp}
                    className="text-[11px] font-medium text-rose-500 hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              {enquiry.followUpDate && (
                <div className="text-[11px] text-purple-700 bg-purple-50 border border-purple-200 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5">
                  <Clock size={12} className="shrink-0 text-purple-600" />
                  <span>Scheduled: <strong>{formatMicroDateTime(enquiry.followUpDate)}</strong></span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-medium text-slate-500 block mb-1">Date</label>
                  <input
                    type="date"
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-medium text-slate-500 block mb-1">Time</label>
                  <input
                    type="time"
                    value={followUpTime}
                    onChange={(e) => setFollowUpTime(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs"
                  />
                </div>
              </div>

              <input
                type="text"
                value={followUpNotes}
                onChange={(e) => setFollowUpNotes(e.target.value)}
                placeholder="Follow-up note..."
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
              />

              <button
                type="button"
                onClick={saveFollowUp}
                disabled={!followUpDate}
                className={`w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-colors disabled:opacity-40 cursor-pointer ${
                  followUpSaved
                    ? "border border-emerald-300 bg-emerald-50 text-emerald-700"
                    : "bg-purple-600 text-white hover:bg-purple-700 shadow-sm"
                }`}
              >
                <Calendar size={13} /> {followUpSaved ? "✓ Scheduled!" : "Schedule Follow-up"}
              </button>
            </div>

            <Link
              href={`/micro-bookings/new?enquiryId=${enquiry.id}`}
              className="w-full flex items-center gap-3 px-4 py-3 border border-emerald-300 bg-emerald-50 text-emerald-700 rounded-xl text-sm font-semibold hover:bg-emerald-100 transition-colors"
            >
              <Package size={16} /> Create Micro Quote / Booking
            </Link>

            <button
              type="button"
              onClick={() => setShowLinkExistingModal(true)}
              className="w-full flex items-center gap-3 px-4 py-3 border border-indigo-300 bg-indigo-50 text-indigo-700 rounded-xl text-sm font-semibold hover:bg-indigo-100 transition-colors cursor-pointer"
            >
              <Copy size={16} /> Link Existing Quote / Booking
            </button>

            <button
              type="button"
              onClick={() => setShowSendLinkModal(true)}
              className="w-full flex items-center gap-3 px-4 py-3 border border-amber-200 bg-amber-50 text-amber-700 rounded-xl text-sm font-semibold hover:bg-amber-100 transition-colors cursor-pointer"
            >
              <Send size={16} /> Send Quote / Payment Link
            </button>

            {enquiry.status !== "closed" && (
              <button
                type="button"
                onClick={() => setShowMarkLostModal(true)}
                className="w-full flex items-center gap-3 px-4 py-3 border border-rose-200 bg-rose-50 text-rose-700 rounded-xl text-sm font-semibold hover:bg-rose-100 transition-colors cursor-pointer"
              >
                <X size={16} /> Mark Closed / Lost
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Log Call Modal */}
      {showLogCall && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={submitCallLog}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Log Call Attempt</h3>
              <button type="button" onClick={() => setShowLogCall(false)} className="text-slate-400">
                <X size={16} />
              </button>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1.5">Outcome</label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: "answered", label: "✅ Answered" },
                    { id: "dnp", label: "📵 DNP" },
                    { id: "busy", label: "⏳ Busy" },
                    { id: "whatsapp-sent", label: "💬 WhatsApp Sent" },
                    { id: "callback-scheduled", label: "📅 Callback" },
                    { id: "not-interested", label: "🚫 Not Interested" },
                  ] as { id: MicroEnquiryCallLog["outcome"]; label: string }[]
                ).map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setCallOutcome(o.id)}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold text-left cursor-pointer ${
                      callOutcome === o.id
                        ? "bg-cyan-50 border-cyan-400 text-cyan-900"
                        : "bg-white border-slate-200 text-slate-600"
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>

            {callOutcome === "answered" && (
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Duration (minutes)</label>
                <input
                  type="number"
                  min={1}
                  value={callDuration}
                  onChange={(e) => setCallDuration(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
            )}

            {callOutcome === "callback-scheduled" && (
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Callback Date & Time</label>
                <input
                  type="datetime-local"
                  value={callCallbackDate}
                  onChange={(e) => setCallCallbackDate(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Call Notes</label>
              <textarea
                rows={3}
                value={callNote}
                onChange={(e) => setCallNote(e.target.value)}
                placeholder="Customer discussed fare options, GST billing, seat preference..."
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowLogCall(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-cyan-600 text-white hover:bg-cyan-700"
              >
                Save Call Log
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Link Existing Quote / Booking Modal */}
      {showLinkExistingModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Link Existing Micro Quote / Booking</h3>
              <button type="button" onClick={() => setShowLinkExistingModal(false)} className="text-slate-400">
                <X size={16} />
              </button>
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {bookings.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 hover:border-cyan-300"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-mono font-bold text-cyan-700">{b.id}</div>
                    <div className="text-xs font-semibold text-slate-800 truncate">{b.title}</div>
                    <div className="text-[11px] text-slate-500">
                      {b.guestName} · ₹{b.sellingPrice.toLocaleString("en-IN")}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => linkExistingBooking(b.id)}
                    className="px-3 py-1.5 rounded-lg bg-cyan-600 text-white text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    Link
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Send Proposal / Booking Link Modal */}
      {showSendLinkModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Send Proposal / Booking Link</h3>
              <button type="button" onClick={() => setShowSendLinkModal(false)} className="text-slate-400">
                <X size={16} />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              {linkedBookings[0]
                ? `Share client view for ${linkedBookings[0].id} (${linkedBookings[0].title}).`
                : "No quote created yet — create one first or copy intake link."}
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => handleSendBookingLink("whatsapp")}
                className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
              >
                💬 Log WhatsApp Proposal & Copy Link
              </button>
              <button
                type="button"
                onClick={() => handleSendBookingLink("copy")}
                className="w-full py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                📋 Copy Link Only
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mark Lost Modal */}
      {showMarkLostModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Mark Lead Closed / Lost</h3>
              <button type="button" onClick={() => setShowMarkLostModal(false)} className="text-slate-400">
                <X size={16} />
              </button>
            </div>
            <div className="space-y-1.5">
              {LOST_REASONS.map((r) => (
                <label
                  key={r.id}
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs font-medium cursor-pointer ${
                    lostReason === r.id ? "bg-rose-50 border-rose-300 text-rose-900" : "border-slate-200 text-slate-700"
                  }`}
                >
                  <input
                    type="radio"
                    name="lostReason"
                    checked={lostReason === r.id}
                    onChange={() => setLostReason(r.id)}
                  />
                  {r.label}
                </label>
              ))}
            </div>
            {lostReason === "other" && (
              <input
                value={lostReasonOtherText}
                onChange={(e) => setLostReasonOtherText(e.target.value)}
                placeholder="Specify reason..."
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs"
              />
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowMarkLostModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmMarkLost}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700"
              >
                Confirm Close Lead
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
