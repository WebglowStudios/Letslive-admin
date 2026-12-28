"use client";

import { useEffect, useState, useCallback, Suspense, useRef } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import {
  Search, Filter, MessageSquare, User, Clock, Phone, Plus,
  AlertTriangle, Calendar, CheckSquare, Square, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Download, Upload, X,
  KanbanSquare, Archive
} from "lucide-react";
import Link from "next/link";
import RoleGuard from "@/components/guards/RoleGuard";
import { usePermission } from "@/hooks/usePermission";
import { useAuthStore } from "@/stores/authStore";
import { Enquiry } from "@/types";
import PhoneInput from "@/components/ui/PhoneInput";
import DestinationSelect from "@/components/ui/DestinationSelect";
import ImportLeadsModal from "@/components/enquiries/ImportLeadsModal";

function getPageNumbers(current: number, total: number): (number | string)[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | string)[] = [];
  pages.push(1);
  if (current > 3) {
    pages.push("...");
  }
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i++) {
    pages.push(i);
  }
  if (current < total - 2) {
    pages.push("...");
  }
  pages.push(total);
  return pages;
}

const STATUS_COLORS: Record<string, string> = {
  new: "bg-blue-100 text-blue-700",
  begin: "bg-blue-100 text-blue-700",
  ytc: "bg-amber-100 text-amber-800",
  assigned: "bg-indigo-100 text-indigo-700",
  responded: "bg-teal-100 text-teal-700",
  dnp: "bg-rose-100 text-rose-700",
  busy: "bg-amber-100 text-amber-700",
  "callback-scheduled": "bg-violet-100 text-violet-700",
  "callback-requested": "bg-violet-100 text-violet-700",
  "in-progress": "bg-sky-100 text-sky-700",
  "follow-up": "bg-purple-100 text-purple-700",
  "whatsapp-sent": "bg-emerald-100 text-emerald-700",
  negotiation: "bg-orange-100 text-orange-700",
  converted: "bg-emerald-100 text-emerald-800",
  resolved: "bg-green-100 text-green-700",
  closed: "bg-red-100 text-red-700 border border-red-200",
};

const STATUS_LABELS: Record<string, string> = {
  new: "Begin (New)",
  begin: "Begin",
  ytc: "YTC (Yet to Connect)",
  assigned: "Assigned",
  responded: "Responded",
  dnp: "DNP",
  busy: "Busy",
  "callback-scheduled": "Callback",
  "callback-requested": "Callback Req.",
  "in-progress": "In Progress",
  "follow-up": "Follow-Up",
  "whatsapp-sent": "WhatsApp Sent",
  negotiation: "Negotiation",
  converted: "Converted",
  resolved: "Resolved",
  closed: "Closed (Dead)",
};

const FILTER_STATUS_ITEMS = [
  { id: "all", label: "All" },
  { id: "new", label: "Begin (New)" },
  { id: "ytc", label: "YTC (Yet to Connect)" },
  { id: "responded", label: "Responded" },
  { id: "dnp", label: "DNP" },
  { id: "callback-scheduled", label: "Callback" },
  { id: "callback-requested", label: "Callback Req." },
  { id: "in-progress", label: "In Progress" },
  { id: "follow-up", label: "Follow-Up" },
  { id: "whatsapp-sent", label: "WhatsApp" },
  { id: "negotiation", label: "Negotiation" },
  { id: "converted", label: "Converted" },
  { id: "closed", label: "Closed (Dead)" },
  { id: "busy", label: "Busy" },
  { id: "assigned", label: "Assigned" },
];


const LEAD_AGE_OPTIONS = [
  { id: "all", label: "All Ages" },
  { id: "today", label: "⚡ Today (< 24h)" },
  { id: "3days", label: "🌱 New (< 3d)" },
  { id: "7days", label: "📅 Past 7 Days" },
  { id: "older7days", label: "⏳ Older (> 7d)" },
  { id: "older14days", label: "⚠️ Stale (> 14d)" },
];

const PRIORITY_COLORS: Record<string, string> = {
  low: "bg-slate-100 text-slate-600",
  medium: "bg-blue-100 text-blue-700",
  high: "bg-amber-100 text-amber-700",
  urgent: "bg-red-100 text-red-700",
};

const CHANNEL_ICONS: Record<string, string> = {
  whatsapp: "💬", phone: "📞", website: "🌐",
  instagram: "📸", facebook: "📘", google: "🔍", referral: "🤝",
  "walk-in": "🚶", repeat: "🔄", excel_import: "📊", other: "📋",
};

const ALL_STATUSES = [
  "all", "new", "responded", "dnp", "callback-scheduled",
  "in-progress", "follow-up", "busy", "whatsapp-sent", "assigned", "converted", "resolved", "closed"
];
const ALL_CHANNELS = ["all", "website", "whatsapp", "phone", "walk-in", "instagram", "facebook", "google", "referral", "excel_import"];

// ─── Manual Lead Modal ────────────────────────────────────────────────────────
const MICRO_SERVICE_CHIPS = [
  { id: "flight", label: "✈️ Flight" },
  { id: "hotel", label: "🏨 Hotel" },
  { id: "train", label: "🚂 Train" },
  { id: "activity", label: "🎯 Activity" },
  { id: "cab", label: "🚗 Cab / Ferry / Bus" },
  { id: "visa", label: "🛂 Visa" },
  { id: "insurance", label: "🛡️ Insurance" },
  { id: "other", label: "✨ Forex / eSIM / Other" },
];

function AddLeadModal({ onClose, onSave, staffList }: { onClose: () => void; onSave: () => void; staffList: { _id: string; firstName: string; lastName: string }[] }) {
  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", phone: "",
    destination: "", packageName: "", packageId: "", message: "",
    channel: "phone", travelDate: "",
    adultCount: "1", childCount: "0", infantCount: "0",
    budget: "",
    assignedTo: "",
    enquiryCategory: "package" as "package" | "micro",
    microServices: [] as string[],
  });
  const [packagesList, setPackagesList] = useState<{ _id: string; name: string; destinationName?: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/packages?admin=true&limit=100").then((res) => {
      const list = res?.data?.data || res?.data || [];
      if (Array.isArray(list)) {
        setPackagesList(
          list.map((p: any) => ({
            _id: p._id,
            name: p.name,
            destinationName: p.destination?.name || p.customDestinationText || "",
          }))
        );
      }
    }).catch(() => {});
  }, []);

  function set(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function handlePackageSelect(name: string) {
    const matched = packagesList.find((p) => p.name.toLowerCase().trim() === name.toLowerCase().trim());
    setForm((prev) => ({
      ...prev,
      packageName: name,
      packageId: matched?._id || "",
      destination: (!prev.destination && matched?.destinationName) ? matched.destinationName : prev.destination,
    }));
  }

  function toggleMicroService(svc: string) {
    setForm((prev) => {
      const exists = prev.microServices.includes(svc);
      const next = exists ? prev.microServices.filter((s) => s !== svc) : [...prev.microServices, svc];
      return { ...prev, microServices: next };
    });
  }

  async function handleSave() {
    if (!form.firstName || !form.email || !form.phone) {
      setError("First name, email and phone are required.");
      return;
    }
    setSaving(true);
    setError("");
    const adults = Math.max(0, parseInt(form.adultCount, 10) || 0);
    const children = Math.max(0, parseInt(form.childCount, 10) || 0);
    const infants = Math.max(0, parseInt(form.infantCount, 10) || 0);
    const totalTravellers = adults + children + infants;

    try {
      await api.post("/enquiries/manual", {
        ...form,
        enquiryCategory: form.enquiryCategory,
        microServices: form.enquiryCategory === "micro" ? form.microServices : [],
        package: form.packageId || undefined,
        destination: form.destination.trim() || undefined,
        adultCount: adults,
        childCount: children,
        infantCount: infants,
        travellerCount: totalTravellers > 0 ? totalTravellers : undefined,
        budget: form.budget ? Number(form.budget) : undefined,
        assignedTo: form.assignedTo || undefined,
      });
      onSave();
      onClose();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to create lead");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-slate-800">Add Lead Manually</h3>
            <p className="text-xs text-slate-400">For walk-in / phone / WhatsApp leads</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg"><X size={18} /></button>
        </div>
        <div className="p-6 space-y-4">
          {error && <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
          {/* Lead Category Toggle: Tour Package vs Micro Booking */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700">Lead Type</span>
              <div className="flex gap-1 bg-white p-0.5 rounded-lg border border-slate-200">
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, enquiryCategory: "package" }))}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                    form.enquiryCategory === "package"
                      ? "bg-cyan-600 text-white"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  📦 Tour Package
                </button>
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, enquiryCategory: "micro" }))}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                    form.enquiryCategory === "micro"
                      ? "bg-indigo-600 text-white"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  ⚡ Micro Booking
                </button>
              </div>
            </div>
            {form.enquiryCategory === "micro" && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {MICRO_SERVICE_CHIPS.map((chip) => {
                  const active = form.microServices.includes(chip.id);
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => toggleMicroService(chip.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                        active
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "bg-white text-slate-600 border-slate-200 hover:border-indigo-300"
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">First Name *</label>
              <input value={form.firstName} onChange={(e) => set("firstName", e.target.value)} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Last Name</label>
              <input value={form.lastName} onChange={(e) => set("lastName", e.target.value)} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Email *</label>
              <input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Phone *</label>
              <PhoneInput value={form.phone} onChange={(val) => set("phone", val)} required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Channel</label>
              <select value={form.channel} onChange={(e) => set("channel", e.target.value)} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500">
                {["phone", "whatsapp", "walk-in", "instagram", "google", "referral", "repeat", "other"].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <DestinationSelect
                label="Destination"
                value={form.destination}
                onChange={(val) => set("destination", val)}
                suggestedDestination={
                  packagesList.find((p) => p.name.toLowerCase().trim() === form.packageName.toLowerCase().trim())?.destinationName
                }
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Package interested in</label>
            <input
              list="packages-autocomplete-list"
              value={form.packageName}
              onChange={(e) => handlePackageSelect(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
              placeholder="Search or type package name (optional)..."
            />
            <datalist id="packages-autocomplete-list">
              {packagesList.map((p) => (
                <option key={p._id} value={p.name}>
                  {p.destinationName ? `(${p.destinationName})` : ""}
                </option>
              ))}
            </datalist>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Travel Date</label>
              <input type="date" value={form.travelDate} onChange={(e) => set("travelDate", e.target.value)} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Budget (₹)</label>
              <input type="number" value={form.budget} onChange={(e) => set("budget", e.target.value)} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" placeholder="Optional" />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium text-slate-600">Traveller Breakdown</label>
              <span className="text-[11px] font-semibold text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded-full border border-cyan-100">
                Total: {(parseInt(form.adultCount, 10) || 0) + (parseInt(form.childCount, 10) || 0) + (parseInt(form.infantCount, 10) || 0)} pax
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
              <div>
                <label className="block text-[10px] font-medium text-slate-500 mb-1">Adults</label>
                <input type="number" min="0" value={form.adultCount} onChange={(e) => set("adultCount", e.target.value)} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500" placeholder="1" />
              </div>
              <div>
                <label className="block text-[10px] font-medium text-slate-500 mb-1">Child</label>
                <input type="number" min="0" value={form.childCount} onChange={(e) => set("childCount", e.target.value)} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500" placeholder="0" />
              </div>
              <div>
                <label className="block text-[10px] font-medium text-slate-500 mb-1">Infant</label>
                <input type="number" min="0" value={form.infantCount} onChange={(e) => set("infantCount", e.target.value)} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500" placeholder="0" />
              </div>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Assign To (optional)</label>
            <select value={form.assignedTo} onChange={(e) => set("assignedTo", e.target.value)} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500">
              <option value="">Unassigned — admin will assign later</option>
              {staffList.map((s) => (
                <option key={s._id} value={s._id}>{s.firstName} {s.lastName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Initial Notes</label>
            <textarea value={form.message} onChange={(e) => set("message", e.target.value)} rows={3} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500 resize-none" placeholder="What did the customer ask about?" />
          </div>
        </div>
        <div className="flex gap-3 px-6 py-4 border-t border-slate-100">
          <button onClick={onClose} className="flex-1 px-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="flex-1 px-4 py-2 bg-cyan-600 text-white rounded-lg text-sm font-semibold hover:bg-cyan-700 disabled:opacity-50">
            {saving ? "Saving..." : "Add Lead"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function EnquiriesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-400">Loading enquiries...</div>}>
      <EnquiriesContent />
    </Suspense>
  );
}

function EnquiriesContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  // Helper to read cached filters from sessionStorage if URL has no search params
  const getSavedFilters = () => {
    if (typeof window === "undefined") return null;
    try {
      const raw = sessionStorage.getItem("crm_enquiries_filters");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };
  const saved = !searchParams.toString() ? getSavedFilters() : null;

  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>(() => {
    const s = searchParams.get("status");
    if (s && s !== "all") return s.split(",").map((x) => x.trim()).filter(Boolean);
    if (saved?.selectedStatuses) return saved.selectedStatuses;
    return [];
  });
  const [selectedChannels, setSelectedChannels] = useState<string[]>(() => {
    const c = searchParams.get("channel");
    if (c && c !== "all") return c.split(",").map((x) => x.trim()).filter(Boolean);
    if (saved?.selectedChannels) return saved.selectedChannels;
    return [];
  });
  const [dnpFilter, setDnpFilter] = useState<string>(() => searchParams.get("dnp") || saved?.dnpFilter || "all");
  const [assignedFilter, setAssignedFilter] = useState<string>(() => searchParams.get("assignedTo") || saved?.assignedFilter || "all");
  const [leadAgeFilter, setLeadAgeFilter] = useState<string>(() => searchParams.get("leadAge") || saved?.leadAgeFilter || "all");
  const [search, setSearch] = useState<string>(() => searchParams.get("search") || saved?.search || "");
  const [searchInput, setSearchInput] = useState<string>(() => searchParams.get("search") || saved?.search || "");
  const [dateFrom, setDateFrom] = useState<string>(() => searchParams.get("from") || saved?.dateFrom || "");
  const [dateTo, setDateTo] = useState<string>(() => searchParams.get("to") || saved?.dateTo || "");
  const [destinationFilter, setDestinationFilter] = useState<string>(() => searchParams.get("destination") || saved?.destinationFilter || "");
  const [destinationsList, setDestinationsList] = useState<{ _id: string; name: string }[]>([]);
  const [paxFilter, setPaxFilter] = useState<string>(() => searchParams.get("pax") || saved?.paxFilter || "");
  const [categoryFilter, setCategoryFilter] = useState<"all" | "package" | "micro">(() => {
    const cat = searchParams.get("category") || saved?.categoryFilter;
    return cat === "package" || cat === "micro" ? cat : "all";
  });
  const [microServiceFilter, setMicroServiceFilter] = useState<string>(() => searchParams.get("microService") || saved?.microServiceFilter || "all");
  const [activeTab, setActiveTab] = useState<"all" | "unassigned" | "follow-ups">(() => {
    const tab = searchParams.get("tab") || saved?.activeTab;
    if (tab === "follow-ups") return "follow-ups";
    if (tab === "unassigned" || searchParams.get("assignedTo") === "unassigned") return "unassigned";
    return "all";
  });

  const [currentPage, setCurrentPage] = useState<number>(() => {
    const p = parseInt(searchParams.get("page") || (saved?.currentPage ? String(saved.currentPage) : "1"), 10);
    return isNaN(p) || p < 1 ? 1 : p;
  });
  const [perPage, setPerPage] = useState<number>(() => {
    const l = parseInt(searchParams.get("limit") || (saved?.perPage ? String(saved.perPage) : "25"), 10);
    return isNaN(l) || l < 1 ? 25 : l;
  });
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [showAddLead, setShowAddLead] = useState(false);
  const [showImportCsv, setShowImportCsv] = useState(false);
  const [showStatusChips, setShowStatusChips] = useState(false);
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const statusDropdownRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkAction, setBulkAction] = useState("");
  const [bulkAssignStaff, setBulkAssignStaff] = useState("");

  useEffect(() => {
    function handleClickOutside(ev: MouseEvent) {
      if (statusDropdownRef.current && !statusDropdownRef.current.contains(ev.target as Node)) {
        setShowStatusDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function toggleStatus(st: string) {
    setCurrentPage(1);
    if (st === "all") {
      setSelectedStatuses([]);
      return;
    }
    setSelectedStatuses((prev) =>
      prev.includes(st) ? prev.filter((x) => x !== st) : [...prev, st]
    );
  }

  function toggleChannel(ch: string) {
    setCurrentPage(1);
    if (ch === "all") {
      setSelectedChannels([]);
      return;
    }
    setSelectedChannels((prev) =>
      prev.includes(ch) ? prev.filter((x) => x !== ch) : [...prev, ch]
    );
  }

  function clearAllFilters() {
    setSelectedStatuses([]);
    setSelectedChannels([]);
    setAssignedFilter("all");
    setLeadAgeFilter("all");
    setDnpFilter("all");
    setDestinationFilter("");
    setPaxFilter("");
    setCategoryFilter("all");
    setMicroServiceFilter("all");
    setDateFrom("");
    setDateTo("");
    setSearch("");
    setSearchInput("");
    if (activeTab === "unassigned") setActiveTab("all");
    setCurrentPage(1);
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("crm_enquiries_url");
      sessionStorage.removeItem("crm_enquiries_filters");
    }
    router.replace(pathname, { scroll: false });
  }

  const activeFiltersCount =
    selectedStatuses.length +
    selectedChannels.length +
    (assignedFilter !== "all" ? 1 : 0) +
    (leadAgeFilter !== "all" ? 1 : 0) +
    (dnpFilter !== "all" ? 1 : 0) +
    (destinationFilter ? 1 : 0) +
    (paxFilter ? 1 : 0) +
    (categoryFilter !== "all" ? 1 : 0) +
    (microServiceFilter !== "all" ? 1 : 0) +
    (dateFrom || dateTo ? 1 : 0) +
    (search ? 1 : 0);

  // Sync state to URL and sessionStorage (only fires when filter state actually changes)
  // NOTE: searchParams intentionally NOT in deps — adding it would create an infinite loop
  // because this effect calls router.replace() which changes searchParams → re-triggers effect.
  useEffect(() => {
    const params = new URLSearchParams();
    if (currentPage > 1) params.set("page", currentPage.toString());
    if (perPage !== 25) params.set("limit", perPage.toString());
    if (selectedStatuses.length > 0) params.set("status", selectedStatuses.join(","));
    if (selectedChannels.length > 0) params.set("channel", selectedChannels.join(","));
    if (assignedFilter && assignedFilter !== "all") params.set("assignedTo", assignedFilter);
    if (leadAgeFilter && leadAgeFilter !== "all") params.set("leadAge", leadAgeFilter);
    if (dnpFilter && dnpFilter !== "all") params.set("dnp", dnpFilter);
    if (destinationFilter) params.set("destination", destinationFilter);
    if (paxFilter) params.set("pax", paxFilter);
    if (categoryFilter !== "all") params.set("category", categoryFilter);
    if (categoryFilter === "micro" && microServiceFilter !== "all") params.set("microService", microServiceFilter);
    if (dateFrom) params.set("from", dateFrom);
    if (dateTo) params.set("to", dateTo);
    if (search.trim()) params.set("search", search.trim());
    if (activeTab !== "all") params.set("tab", activeTab);

    const newQuery = params.toString();
    router.replace(`${pathname}${newQuery ? `?${newQuery}` : ""}`, { scroll: false });

    if (typeof window !== "undefined") {
      sessionStorage.setItem("crm_enquiries_url", `${pathname}${newQuery ? `?${newQuery}` : ""}`);
      sessionStorage.setItem(
        "crm_enquiries_filters",
        JSON.stringify({
          selectedStatuses,
          selectedChannels,
          assignedFilter,
          leadAgeFilter,
          dnpFilter,
          destinationFilter,
          paxFilter,
          categoryFilter,
          microServiceFilter,
          dateFrom,
          dateTo,
          search,
          activeTab,
          currentPage,
          perPage,
        })
      );
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    currentPage,
    perPage,
    selectedStatuses,
    selectedChannels,
    assignedFilter,
    leadAgeFilter,
    dnpFilter,
    destinationFilter,
    paxFilter,
    categoryFilter,
    microServiceFilter,
    dateFrom,
    dateTo,
    search,
    activeTab,
    pathname,
    // router and searchParams intentionally omitted — both are stable refs but adding
    // searchParams here would trigger a loop: state→URL→searchParams→state→URL...
  ]);

  // NOTE: The "sync URL → state" effect was intentionally removed.
  // It caused an infinite render loop (flickering): the URL-sync effect would call
  // router.replace() → searchParams changed → this effect re-set all state →
  // state changed → URL-sync effect fired again → infinite loop.
  // Initial state is already correctly seeded from searchParams/sessionStorage above
  // via the useState initializers, so no read-back effect is needed.

  useEffect(() => {
    api.get("/destinations?limit=100&admin=true").then((res) => {
      const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      const sorted = [...list].sort((a: any, b: any) => (a.name || "").localeCompare(b.name || ""));
      setDestinationsList(sorted);
    }).catch(() => {});
  }, []);

  const canSeeAll = usePermission("enquiries.respond");
  const canBulk = usePermission("bookings.update"); // manager+
  const user = useAuthStore((s) => s.user);
  const isStaffOnly = user?.role === "staff" || user?.role === "sales-staff";
  const isManager = user?.role === "admin" || user?.role === "manager" || user?.role === "sales-manager";
  const isUnassignedActive = activeTab === "unassigned" || assignedFilter === "unassigned";

  // Staff list with active workload counts (manager+ only)
  const [staffList, setStaffList] = useState<{ _id: string; firstName: string; lastName: string; email?: string; role?: string; activeLeadsCount?: number }[]>([]);
  const [unassignedCount, setUnassignedCount] = useState<number>(0);

  const loadStaffList = useCallback(() => {
    if (!isManager) return;
    api.get("/users/staff?department=sales").then((res) => {
      const list = res?.data || res || [];
      setStaffList(Array.isArray(list) ? list : []);
      if (res?.meta?.unassignedActiveLeads !== undefined) {
        setUnassignedCount(res.meta.unassignedActiveLeads);
      }
    }).catch(() => {});
  }, [isManager]);

  useEffect(() => {
    loadStaffList();
  }, [loadStaffList]);

  // Recommended staff member for new lead assignment (lowest active workload)
  const recommendedStaff = staffList
    .filter((s) => ["sales-staff", "staff", "sales-manager"].includes(s.role || ""))
    .sort((a, b) => (a.activeLeadsCount || 0) - (b.activeLeadsCount || 0))[0] || staffList[0];

  const fetchEnquiries = useCallback(async () => {
    setLoading(true);
    try {
      if (activeTab === "follow-ups") {
        const res = await api.get("/enquiries/follow-ups/today");
        const list: Enquiry[] = res?.data || [];
        const total = list.length;
        const pages = Math.max(1, Math.ceil(total / perPage));
        setTotalCount(total);
        setTotalPages(pages);
        if (currentPage > pages && pages >= 1) {
          setCurrentPage(pages);
        }
        const startIndex = (currentPage - 1) * perPage;
        setEnquiries(list.slice(startIndex, startIndex + perPage));
      } else {
        const endpoint = "/enquiries";
        const params = new URLSearchParams({
          limit: perPage.toString(),
          page: currentPage.toString(),
        });
        if (selectedStatuses.length > 0) params.set("status", selectedStatuses.join(","));
        if (dnpFilter !== "all") params.set("dnp", dnpFilter);
        if (activeTab === "unassigned") {
          params.set("assignedTo", "unassigned");
        } else if (assignedFilter && assignedFilter !== "all") {
          params.set("assignedTo", assignedFilter);
        }
        if (leadAgeFilter && leadAgeFilter !== "all") params.set("leadAge", leadAgeFilter);
        if (selectedChannels.length > 0) params.set("channel", selectedChannels.join(","));
        if (search.trim()) params.set("search", search.trim());
        if (dateFrom) params.set("from", dateFrom);
        if (dateTo) params.set("to", dateTo);
        if (destinationFilter) params.set("destination", destinationFilter);
        if (paxFilter) params.set("travellerCount", paxFilter);
        if (categoryFilter !== "all") params.set("category", categoryFilter);
        if (categoryFilter === "micro" && microServiceFilter !== "all") params.set("microService", microServiceFilter);

        const res = await api.get(`${endpoint}?${params}`);
        const isUnassigned = activeTab === "unassigned" || assignedFilter === "unassigned";
        let data: Enquiry[] = res?.data || [];
        if (isUnassigned) {
          data = data.filter((e: Enquiry) => e.status !== "closed");
        }
        // Ensure closed inquiries are pushed to the bottom so active leads appear first
        const sorted = [...data].sort((a: Enquiry, b: Enquiry) => {
          const aClosed = a.status === "closed" ? 1 : 0;
          const bClosed = b.status === "closed" ? 1 : 0;
          if (aClosed !== bClosed) return aClosed - bClosed;
          return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
        });

        const total = res?.total !== undefined ? res.total : sorted.length;
        const pages = res?.pages !== undefined ? res.pages : Math.max(1, Math.ceil(total / perPage));

        setEnquiries(sorted);
        setTotalCount(total);
        setTotalPages(pages);
        if (currentPage > pages && pages >= 1) {
          setCurrentPage(pages);
        }
      }
    } catch {
      setEnquiries([]);
      setTotalCount(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [
    currentPage,
    perPage,
    selectedStatuses,
    selectedChannels,
    dnpFilter,
    assignedFilter,
    leadAgeFilter,
    search,
    dateFrom,
    dateTo,
    destinationFilter,
    paxFilter,
    categoryFilter,
    microServiceFilter,
    activeTab,
  ]);

  useEffect(() => { fetchEnquiries(); }, [fetchEnquiries]);

  // Debounce search with page reset
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch((prev: string) => {
        if (prev !== searchInput) {
          setCurrentPage(1);
        }
        return searchInput;
      });
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (selected.size === enquiries.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(enquiries.map((e) => e._id)));
    }
  }

  async function quickAssign(enquiryId: string, staffId: string) {
    try {
      await api.put(`/enquiries/${enquiryId}`, { assignedTo: (staffId === "unassigned" || !staffId) ? null : staffId });
      fetchEnquiries();
      loadStaffList();
    } catch {
      alert("Failed to update enquiry assignment");
    }
  }

  async function executeBulkAction() {
    if (!bulkAction || selected.size === 0) return;
    if (bulkAction === "reassign" && !bulkAssignStaff) return;
    if (!confirm(`Apply "${bulkAction}" to ${selected.size} enquiries?`)) return;
    try {
      await api.post("/enquiries/bulk", {
        ids: Array.from(selected),
        action: bulkAction,
        payload: bulkAction === "close" ? { lostReason: "other" } : bulkAction === "reassign" ? { assignedTo: bulkAssignStaff } : {},
      });
      setSelected(new Set());
      setBulkAction("");
      setBulkAssignStaff("");
      fetchEnquiries();
    } catch {
      alert("Bulk action failed");
    }
  }

  const followUpsDue = enquiries.filter((e) => {
    if (!e.followUpDate) return false;
    const today = new Date().toDateString();
    return new Date(e.followUpDate).toDateString() === today;
  }).length;

  return (
    <RoleGuard permission="enquiries.view">
      {showAddLead && <AddLeadModal onClose={() => setShowAddLead(false)} onSave={fetchEnquiries} staffList={staffList} />}
      {showImportCsv && <ImportLeadsModal onClose={() => setShowImportCsv(false)} onSuccess={fetchEnquiries} staffList={staffList} />}

      <div className="space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              {isStaffOnly ? "My Enquiries" : "All Enquiries"}
            </h2>
            <p className="text-xs text-slate-400">
              {isStaffOnly ? "Enquiries assigned to you" : "Full CRM pipeline — all incoming leads"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">{totalCount} lead{totalCount !== 1 ? "s" : ""}{totalPages > 1 ? ` (Page ${currentPage} of ${totalPages})` : ""}</span>
            {!isStaffOnly && (
              <>
                <button
                  onClick={() => setShowImportCsv(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 bg-white rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 shadow-xs transition-colors"
                >
                  <Upload size={13} /> Import Excel / CSV
                </button>
                <a
                  href={`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"}/enquiries/export`}
                  className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 bg-white rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-50 shadow-xs transition-colors"
                >
                  <Download size={13} /> Export CSV
                </a>
              </>
            )}
            <Link
              href={assignedFilter !== "all" ? `/enquiries/pipeline?assignedTo=${assignedFilter}` : "/enquiries/pipeline"}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg text-xs font-semibold shadow-xs transition-colors"
              title="Switch to Pipeline View"
            >
              <KanbanSquare size={13} /> Pipeline View
            </Link>
            <Link
              href="/micro-bookings/new"
              className="flex items-center gap-1.5 px-3 py-1.5 border border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50 rounded-lg text-xs font-semibold shadow-xs transition-colors"
              title="Create Standalone Flight / Hotel / Activity / Cab Micro Quote or Booking"
            >
              ⚡ Create Micro
            </Link>
            <button
              onClick={() => setShowAddLead(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-600 text-white rounded-lg text-xs font-semibold hover:bg-cyan-700 shadow-xs transition-colors"
            >
              <Plus size={13} /> Add Lead
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 border-b border-slate-200">
          {[
            { id: "all", label: "All Enquiries" },
            { id: "unassigned", label: `⚡ Unassigned Leads${unassignedCount > 0 ? ` (${unassignedCount})` : ""}`, highlight: unassignedCount > 0 },
            { id: "follow-ups", label: `Follow-ups Today${followUpsDue > 0 ? ` (${followUpsDue})` : ""}` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setCurrentPage(1);
                setActiveTab(tab.id as "all" | "unassigned" | "follow-ups");
                if (tab.id === "unassigned") {
                  setAssignedFilter("unassigned");
                  setSelectedStatuses((prev) => prev.filter((s) => s !== "closed"));
                } else if (activeTab === "unassigned" && tab.id === "all") {
                  setAssignedFilter("all");
                }
              }}
              className={`px-4 py-2 text-xs font-semibold border-b-2 transition-colors -mb-px flex items-center gap-1.5 ${
                activeTab === tab.id
                  ? "border-cyan-600 text-cyan-700 font-bold"
                  : tab.highlight
                  ? "border-transparent text-amber-600 hover:text-amber-800"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Smart Assignment Insights Bar (visible when Unassigned tab or filter is active) */}
        {(activeTab === "unassigned" || assignedFilter === "unassigned") && isManager && (
          <div className="bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 border border-amber-200 rounded-2xl p-4 shadow-xs">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="flex h-2.5 w-2.5 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500"></span>
                  </span>
                  <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wider">
                    Smart Lead Assignment Insights
                  </h4>
                </div>
                <p className="text-xs text-amber-800">
                  {totalCount} unassigned lead{totalCount === 1 ? "" : "s"} waiting for distribution.
                  {recommendedStaff && (
                    <> Recommended for new leads: <strong className="font-bold underline text-amber-950">{recommendedStaff.firstName} {recommendedStaff.lastName}</strong> (lowest active workload with {recommendedStaff.activeLeadsCount || 0} active leads).</>
                  )}
                </p>
              </div>

              {/* Sales Team Workload Badges */}
              <div className="flex items-center gap-2 flex-wrap">
                {staffList.map((s) => {
                  const isLowest = s._id === recommendedStaff?._id;
                  return (
                    <div
                      key={s._id}
                      className={`px-2.5 py-1.5 rounded-xl border text-xs flex items-center gap-1.5 transition-all ${
                        isLowest
                          ? "bg-white border-amber-300 text-amber-900 shadow-xs ring-1 ring-amber-300/60 font-semibold"
                          : "bg-white/80 border-amber-200/80 text-slate-700"
                      }`}
                    >
                      <User size={11} className={isLowest ? "text-amber-600" : "text-slate-400"} />
                      <span>{s.firstName}</span>
                      <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                        (s.activeLeadsCount || 0) === 0 ? "bg-emerald-100 text-emerald-700" :
                        (s.activeLeadsCount || 0) <= 5 ? "bg-blue-100 text-blue-700" :
                        "bg-slate-100 text-slate-700"
                      }`}>
                        {s.activeLeadsCount || 0} leads
                      </span>
                      {isLowest && <span className="text-[10px] text-amber-600 font-bold" title="Lowest Workload (Recommended)">⭐</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Search + Filters */}
        {activeTab !== "follow-ups" && (
          <div className="flex flex-wrap items-center gap-2 pb-1">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mr-1">Segment:</span>
            {[
              { id: "all" as const, label: "All Leads" },
              { id: "package" as const, label: "📦 Tour Packages" },
              { id: "micro" as const, label: "⚡ Micro Bookings" },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategoryFilter(cat.id);
                  if (cat.id !== "micro") setMicroServiceFilter("all");
                  setCurrentPage(1);
                }}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                  categoryFilter === cat.id
                    ? cat.id === "micro"
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs"
                      : "bg-cyan-600 text-white border-cyan-600 shadow-2xs"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {cat.label}
              </button>
            ))}

            {categoryFilter === "micro" && (
              <>
                <span className="text-slate-300 mx-1">|</span>
                {[
                  { id: "all", label: "All Services" },
                  { id: "flight", label: "✈️ Flight" },
                  { id: "hotel", label: "🏨 Hotel" },
                  { id: "train", label: "🚂 Train" },
                  { id: "activity", label: "🎯 Activity" },
                  { id: "cab", label: "🚗 Cab / Ferry / Bus" },
                  { id: "visa", label: "🛂 Visa" },
                  { id: "insurance", label: "🛡️ Insurance" },
                  { id: "other", label: "✨ Other Services" },
                ].map((svc) => (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => {
                      setMicroServiceFilter(svc.id);
                      setCurrentPage(1);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                      microServiceFilter === svc.id
                        ? "bg-indigo-100 text-indigo-800 border-indigo-300"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {svc.label}
                  </button>
                ))}
              </>
            )}
          </div>
        )}

        {/* Search + Filters */}
        {activeTab !== "follow-ups" && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 flex-1 min-w-[220px] max-w-sm">
              <Search size={14} className="text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search name, email, phone, package..."
                className="bg-transparent border-none outline-none text-sm w-full"
              />
              {searchInput && (
                <button onClick={() => { setSearchInput(""); setSearch(""); setCurrentPage(1); }}><X size={13} className="text-slate-400" /></button>
              )}
            </div>

            {/* Status Filter Multi-Select Popover */}
            <div className="relative" ref={statusDropdownRef}>
              <button
                type="button"
                onClick={() => setShowStatusDropdown(!showStatusDropdown)}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 border transition-all text-xs font-semibold ${
                  selectedStatuses.length > 0
                    ? "bg-cyan-50 border-cyan-300 text-cyan-900 shadow-2xs"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                <Filter size={11} className={selectedStatuses.length > 0 ? "text-cyan-600 shrink-0" : "text-slate-400 shrink-0"} />
                <span className="text-[11px] font-bold text-slate-700">Status:</span>
                <span className="text-[11px] font-semibold text-slate-800">
                  {selectedStatuses.length === 0
                    ? "All"
                    : selectedStatuses.length === 1
                    ? (STATUS_LABELS[selectedStatuses[0]] || selectedStatuses[0])
                    : `${selectedStatuses.length} selected`}
                </span>
                {selectedStatuses.length > 0 && (
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedStatuses([]);
                      setCurrentPage(1);
                    }}
                    title="Clear status filter"
                    className="p-0.5 rounded-full hover:bg-cyan-100 text-cyan-700"
                  >
                    <X size={11} />
                  </span>
                )}
                <ChevronDown size={11} className={`text-slate-400 transition-transform ${showStatusDropdown ? "rotate-180" : ""}`} />
              </button>

              {showStatusDropdown && (
                <div className="absolute left-0 top-full mt-1.5 w-72 bg-white rounded-xl shadow-xl border border-slate-200 p-3 z-50 animate-in fade-in zoom-in-95 duration-100">
                  {/* Popover Header */}
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                    <span className="text-xs font-bold text-slate-800">Filter by Status</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedStatuses([]);
                        setCurrentPage(1);
                      }}
                      className="text-[11px] text-slate-500 hover:text-slate-800 underline"
                    >
                      Clear All
                    </button>
                  </div>

                  {/* Quick Preset Buttons */}
                  <div className="flex items-center gap-1.5 mb-2.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedStatuses(["new", "ytc", "in-progress", "follow-up", "callback-scheduled", "whatsapp-sent"]);
                        setCurrentPage(1);
                      }}
                      className="text-[10px] font-semibold bg-cyan-50 text-cyan-700 border border-cyan-200 px-2 py-0.5 rounded-md hover:bg-cyan-100"
                    >
                      ⚡ Active Pipeline
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedStatuses(["dnp", "busy"]);
                        setCurrentPage(1);
                      }}
                      className="text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-md hover:bg-rose-100"
                    >
                      📵 DNP / Busy
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedStatuses(["closed"]);
                        setCurrentPage(1);
                      }}
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border transition-colors ${
                        selectedStatuses.length === 1 && selectedStatuses[0] === "closed"
                          ? "bg-red-600 text-white border-red-700 font-bold"
                          : "bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
                      }`}
                    >
                      📁 Closed Leads
                    </button>
                  </div>

                  {/* Status Checkbox List */}
                  <div className="max-h-60 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                    {FILTER_STATUS_ITEMS.filter((it) => it.id !== "all" && (!isUnassignedActive || it.id !== "closed")).map((item) => {
                      const isChecked = selectedStatuses.includes(item.id);
                      return (
                        <label
                          key={item.id}
                          className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-50 cursor-pointer text-xs transition-colors select-none"
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleStatus(item.id)}
                            className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500 w-3.5 h-3.5"
                          />
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${STATUS_COLORS[item.id] || "bg-slate-100 text-slate-700"}`}>
                            {item.label}
                          </span>
                        </label>
                      );
                    })}
                  </div>

                  {/* Popover Footer */}
                  <div className="flex items-center justify-between pt-2.5 mt-2 border-t border-slate-100 text-[11px]">
                    <span className="text-slate-400">{selectedStatuses.length} selected</span>
                    <button
                      type="button"
                      onClick={() => setShowStatusDropdown(false)}
                      className="px-3 py-1 bg-cyan-600 text-white rounded-lg font-semibold hover:bg-cyan-700"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Button to see Closed Inquiries */}
            <button
              type="button"
              onClick={() => {
                setCurrentPage(1);
                if (selectedStatuses.length === 1 && selectedStatuses[0] === "closed") {
                  setSelectedStatuses([]);
                } else {
                  setSelectedStatuses(["closed"]);
                }
              }}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 border transition-all text-xs font-semibold cursor-pointer ${
                selectedStatuses.length === 1 && selectedStatuses[0] === "closed"
                  ? "bg-red-600 border-red-700 text-white shadow-xs font-bold ring-2 ring-red-300"
                  : "bg-white border-slate-200 text-slate-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200"
              }`}
              title="Filter to only view closed / dead inquiries"
            >
              <Archive
                size={12}
                className={
                  selectedStatuses.length === 1 && selectedStatuses[0] === "closed"
                    ? "text-white"
                    : "text-red-500"
                }
              />
              <span>Closed Inquiries</span>
              {selectedStatuses.length === 1 && selectedStatuses[0] === "closed" && (
                <span className="text-[10px] bg-red-700 text-white px-1.5 py-0.2 rounded-full font-bold">
                  Active
                </span>
              )}
            </button>

            {/* Collapsible Status Chips Button */}
            <button
              onClick={() => setShowStatusChips(!showStatusChips)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all ${
                showStatusChips || selectedStatuses.length > 0
                  ? "bg-slate-100 border-slate-300 text-slate-800 shadow-2xs"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
              title="Toggle detailed status filter chips"
            >
              <span>Status Chips</span>
              {selectedStatuses.length > 0 && (
                <span className="px-1.5 py-0.2 bg-cyan-600 text-white rounded-full text-[9px] font-bold">
                  {selectedStatuses.length}
                </span>
              )}
              {showStatusChips ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>

            {/* Lead Age Filter (New vs Old) */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1">
              <Clock size={11} className="text-slate-500 shrink-0" />
              <span className="text-[11px] font-bold text-slate-700">Lead Age:</span>
              <select
                value={leadAgeFilter}
                onChange={(e) => {
                  setLeadAgeFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-white border border-slate-200 text-slate-800 text-[11px] font-semibold rounded-md px-1.5 py-0.5 focus:outline-none focus:ring-1 focus:ring-cyan-500 cursor-pointer"
              >
                {LEAD_AGE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>{opt.label}</option>
                ))}
              </select>
              {leadAgeFilter !== "all" && (
                <button
                  onClick={() => {
                    setLeadAgeFilter("all");
                    setCurrentPage(1);
                  }}
                  title="Clear lead age filter"
                  className="text-slate-400 hover:text-slate-600 p-0.5"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            {/* Overall DNP Filter */}
            <button
              type="button"
              onClick={() => {
                setCurrentPage(1);
                if (selectedStatuses.includes("dnp") || dnpFilter === "dnp") {
                  setSelectedStatuses((prev) => prev.filter((s) => s !== "dnp"));
                  setDnpFilter("all");
                } else {
                  setSelectedStatuses((prev) => Array.from(new Set([...prev, "dnp"])));
                  setDnpFilter("dnp");
                }
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                selectedStatuses.includes("dnp") || dnpFilter === "dnp"
                  ? "bg-rose-600 text-white border-rose-600 shadow-xs"
                  : "bg-rose-50/80 text-rose-800 border-rose-200/80 hover:bg-rose-100"
              }`}
            >
              <Phone size={11} className={selectedStatuses.includes("dnp") || dnpFilter === "dnp" ? "text-white" : "text-rose-600"} />
              <span>DNP Filter</span>
              {(selectedStatuses.includes("dnp") || dnpFilter === "dnp") && (
                <span className="text-[10px] bg-white/20 px-1 py-0.2 rounded font-semibold ml-0.5">Active</span>
              )}
            </button>


            {/* Salesperson Filter Dropdown (Manager / Admin / Sales-Manager) */}
            {isManager && (
              <div className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 border transition-colors ${
                assignedFilter !== "all"
                  ? "bg-indigo-50 border-indigo-300 text-indigo-900 shadow-xs"
                  : "bg-slate-50 border-slate-200 text-slate-700"
              }`}>
                <User size={12} className={assignedFilter !== "all" ? "text-indigo-600 shrink-0" : "text-slate-500 shrink-0"} />
                <span className="text-[11px] font-bold">Salesperson:</span>
                <select
                  value={assignedFilter}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCurrentPage(1);
                    setAssignedFilter(val);
                    if (val === "unassigned") {
                      setActiveTab("unassigned");
                      setSelectedStatuses((prev) => prev.filter((s) => s !== "closed"));
                    } else if (activeTab === "unassigned") {
                      setActiveTab("all");
                    }
                  }}
                  className="bg-white border border-slate-200 text-slate-800 text-[11px] font-semibold rounded-md px-2 py-0.5 focus:outline-none focus:ring-1 focus:ring-indigo-400 cursor-pointer max-w-[200px]"
                >
                  <option value="all">All Sales Reps</option>
                  <option value="unassigned">⚡ Unassigned Leads {unassignedCount > 0 ? `(${unassignedCount})` : ""}</option>
                  {staffList.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.firstName} {s.lastName} ({s.activeLeadsCount ?? 0} active leads){s._id === recommendedStaff?._id ? " ⭐" : ""}
                    </option>
                  ))}
                </select>
                {assignedFilter !== "all" && (
                  <button
                    onClick={() => {
                      setAssignedFilter("all");
                      setCurrentPage(1);
                      if (activeTab === "unassigned") setActiveTab("all");
                    }}
                    title="Clear salesperson filter"
                    className="text-indigo-500 hover:text-indigo-700 p-0.5"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            )}

            {/* Multi-select Channels */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setSelectedChannels([]);
                  setCurrentPage(1);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                  selectedChannels.length === 0
                    ? "bg-slate-800 text-white shadow-2xs"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                All Channels
              </button>
              {ALL_CHANNELS.slice(1).map((c) => {
                const isSelected = selectedChannels.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggleChannel(c)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium capitalize flex items-center gap-1 transition-colors ${
                      isSelected
                        ? "bg-cyan-700 text-white shadow-2xs font-bold ring-1 ring-cyan-500"
                        : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {isSelected && <span className="text-[10px]">✓</span>}
                    {CHANNEL_ICONS[c]} {c}
                  </button>
                );
              })}
            </div>

            {/* Date range filter */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] text-slate-400 font-medium">Date:</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setCurrentPage(1);
                }}
                className="border border-slate-200 rounded-lg px-2 py-1 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
              <span className="text-[11px] text-slate-400">to</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setCurrentPage(1);
                }}
                className="border border-slate-200 rounded-lg px-2 py-1 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
              {(dateFrom || dateTo) && (
                <button
                  onClick={() => {
                    setDateFrom("");
                    setDateTo("");
                    setCurrentPage(1);
                  }}
                  className="flex items-center gap-0.5 text-[11px] text-red-500 hover:text-red-700"
                >
                  <X size={11} /> Clear
                </button>
              )}
            </div>

            {/* Location + PAX filter */}
            <div className="flex items-center gap-2">
              <select
                value={destinationFilter}
                onChange={(e) => {
                  setDestinationFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="border border-slate-200 rounded-lg px-2 py-1 text-xs bg-white text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-cyan-500 max-w-[130px]"
              >
                <option value="">All Destinations</option>
                {destinationsList.map((d) => (
                  <option key={d._id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min="1"
                value={paxFilter}
                onChange={(e) => {
                  setPaxFilter(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="PAX"
                className="border border-slate-200 rounded-lg px-2 py-1 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500 w-16"
              />
              {(destinationFilter || paxFilter) && (
                <button
                  onClick={() => {
                    setDestinationFilter("");
                    setPaxFilter("");
                    setCurrentPage(1);
                  }}
                  className="flex items-center gap-0.5 text-[11px] text-red-500 hover:text-red-700"
                >
                  <X size={11} /> Clear
                </button>
              )}
            </div>
          </div>
        )}

        {/* Collapsible Status Chips Panel (Multi-select) */}
        {showStatusChips && (
          <div className="flex items-center gap-1.5 flex-wrap p-3 bg-slate-50 border border-slate-200 rounded-2xl shadow-2xs transition-all">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mr-1">Status Chips:</span>
            <button
              type="button"
              onClick={() => setSelectedStatuses([])}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                selectedStatuses.length === 0
                  ? "bg-slate-800 text-white shadow-xs font-bold"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
              }`}
            >
              All Statuses
            </button>
            {FILTER_STATUS_ITEMS.filter((it) => it.id !== "all" && (!isUnassignedActive || it.id !== "closed")).map((item) => {
              const isChecked = selectedStatuses.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleStatus(item.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-all ${
                    isChecked
                      ? item.id === "dnp"
                        ? "bg-rose-600 text-white shadow-xs font-bold ring-2 ring-rose-300"
                        : item.id === "ytc"
                        ? "bg-amber-600 text-white shadow-xs font-bold ring-2 ring-amber-300"
                        : "bg-cyan-600 text-white shadow-xs font-bold ring-2 ring-cyan-300"
                      : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <span className="text-[10px]">{isChecked ? "✓" : "+"}</span>
                  {item.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Active Filters Bar / Mix & Match Strip */}
        {activeFiltersCount > 0 && (
          <div className="flex items-center gap-2 flex-wrap bg-slate-100/90 border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs shadow-2xs">
            <span className="font-bold text-slate-700 flex items-center gap-1.5 shrink-0 text-xs">
              <Filter size={12} className="text-cyan-600" /> Active Filters ({activeFiltersCount}):
            </span>

            {/* Status pills */}
            {selectedStatuses.map((st) => (
              <span
                key={st}
                className="inline-flex items-center gap-1 bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md font-semibold text-[11px] shadow-2xs"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-500" />
                Status: {STATUS_LABELS[st] || st}
                <button
                  type="button"
                  onClick={() => toggleStatus(st)}
                  className="text-slate-400 hover:text-slate-700 ml-0.5"
                  title="Remove status filter"
                >
                  <X size={11} />
                </button>
              </span>
            ))}

            {/* Salesperson pill */}
            {assignedFilter !== "all" && (
              <span className="inline-flex items-center gap-1 bg-indigo-50 border border-indigo-200 text-indigo-700 px-2 py-0.5 rounded-md font-semibold text-[11px] shadow-2xs">
                <User size={10} />
                Rep: {assignedFilter === "unassigned" ? "Unassigned" : staffList.find((s) => s._id === assignedFilter)?.firstName || "Employee"}
                <button
                  type="button"
                  onClick={() => {
                    setAssignedFilter("all");
                    setCurrentPage(1);
                    if (activeTab === "unassigned") setActiveTab("all");
                  }}
                  className="text-indigo-400 hover:text-indigo-700 ml-0.5"
                >
                  <X size={11} />
                </button>
              </span>
            )}

            {/* Lead age pill */}
            {leadAgeFilter !== "all" && (
              <span className="inline-flex items-center gap-1 bg-amber-50 border border-amber-200 text-amber-800 px-2 py-0.5 rounded-md font-semibold text-[11px] shadow-2xs">
                <Clock size={10} />
                Age: {LEAD_AGE_OPTIONS.find((o) => o.id === leadAgeFilter)?.label || leadAgeFilter}
                <button
                  type="button"
                  onClick={() => {
                    setLeadAgeFilter("all");
                    setCurrentPage(1);
                  }}
                  className="text-amber-500 hover:text-amber-800 ml-0.5"
                >
                  <X size={11} />
                </button>
              </span>
            )}


            {/* DNP pill */}
            {(dnpFilter === "dnp" || dnpFilter !== "all") && !selectedStatuses.includes("dnp") && (
              <span className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 text-rose-700 px-2 py-0.5 rounded-md font-semibold text-[11px] shadow-2xs">
                <Phone size={10} />
                DNP Leads
                <button
                  type="button"
                  onClick={() => {
                    setDnpFilter("all");
                    setCurrentPage(1);
                  }}
                  className="text-rose-400 hover:text-rose-700 ml-0.5"
                >
                  <X size={11} />
                </button>
              </span>
            )}

            {/* Channel pills */}
            {selectedChannels.map((ch) => (
              <span
                key={ch}
                className="inline-flex items-center gap-1 bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md font-semibold text-[11px] shadow-2xs capitalize"
              >
                Channel: {ch}
                <button
                  type="button"
                  onClick={() => toggleChannel(ch)}
                  className="text-slate-400 hover:text-slate-700 ml-0.5"
                >
                  <X size={11} />
                </button>
              </span>
            ))}

            {/* Destination pill */}
            {destinationFilter && (
              <span className="inline-flex items-center gap-1 bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md font-semibold text-[11px] shadow-2xs">
                📍 {destinationFilter}
                <button type="button" onClick={() => { setDestinationFilter(""); setCurrentPage(1); }} className="text-slate-400 hover:text-slate-700 ml-0.5"><X size={11} /></button>
              </span>
            )}

            {/* PAX pill */}
            {paxFilter && (
              <span className="inline-flex items-center gap-1 bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md font-semibold text-[11px] shadow-2xs">
                👥 {paxFilter} PAX
                <button type="button" onClick={() => { setPaxFilter(""); setCurrentPage(1); }} className="text-slate-400 hover:text-slate-700 ml-0.5"><X size={11} /></button>
              </span>
            )}

            {/* Date range pill */}
            {(dateFrom || dateTo) && (
              <span className="inline-flex items-center gap-1 bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md font-semibold text-[11px] shadow-2xs">
                📅 {dateFrom || "Start"} → {dateTo || "End"}
                <button type="button" onClick={() => { setDateFrom(""); setDateTo(""); setCurrentPage(1); }} className="text-slate-400 hover:text-slate-700 ml-0.5"><X size={11} /></button>
              </span>
            )}

            {/* Search query pill */}
            {search && (
              <span className="inline-flex items-center gap-1 bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md font-semibold text-[11px] shadow-2xs">
                🔍 &ldquo;{search}&rdquo;
                <button type="button" onClick={() => { setSearch(""); setSearchInput(""); setCurrentPage(1); }} className="text-slate-400 hover:text-slate-700 ml-0.5"><X size={11} /></button>
              </span>
            )}

            {/* Clear all button */}
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-[11px] font-bold text-rose-600 hover:text-rose-800 ml-auto hover:underline"
            >
              Reset All ({activeFiltersCount})
            </button>
          </div>
        )}

        {/* Active Salesperson Filter Banner (when an Employee is selected) */}
        {assignedFilter !== "all" && assignedFilter !== "unassigned" && (
          <div className="bg-gradient-to-r from-indigo-50 via-slate-50 to-indigo-50 border border-indigo-200 rounded-2xl p-4 shadow-xs">
            <div className="flex items-center justify-between gap-4 flex-wrap mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow-xs">
                  {staffList.find((s) => s._id === assignedFilter)?.firstName?.[0] || "E"}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-indigo-950">
                      {staffList.find((s) => s._id === assignedFilter)?.firstName} {staffList.find((s) => s._id === assignedFilter)?.lastName}
                    </h4>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 uppercase">
                      {staffList.find((s) => s._id === assignedFilter)?.role || "Sales Rep"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Viewing assigned pipeline • <strong className="text-indigo-900">{totalCount} lead{totalCount !== 1 ? "s" : ""}</strong> matching current filters
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href={`/enquiries/pipeline?assignedTo=${assignedFilter}`}
                  className="px-3 py-1.5 border border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50 rounded-lg text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-colors"
                >
                  <KanbanSquare size={13} /> View in Pipeline Board
                </Link>
                <button
                  onClick={() => {
                    setAssignedFilter("all");
                    setActiveTab("all");
                    setCurrentPage(1);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-red-200/60"
                >
                  Clear Employee Filter
                </button>
              </div>
            </div>

            {/* Quick Stackable Sub-Filter Pills for this Employee (Multi-select) */}
            <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-indigo-100 text-xs">
              <span className="text-slate-500 font-medium text-[11px] mr-1">Stack Filters:</span>
              <button
                type="button"
                onClick={() => { setSelectedStatuses([]); setLeadAgeFilter("all"); setDnpFilter("all"); setCurrentPage(1); }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                  selectedStatuses.length === 0 && leadAgeFilter === "all" && dnpFilter === "all"
                    ? "bg-indigo-700 text-white shadow-xs font-bold"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                All ({totalCount})
              </button>
              <button
                type="button"
                onClick={() => { setLeadAgeFilter(leadAgeFilter === "3days" ? "all" : "3days"); setCurrentPage(1); }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                  leadAgeFilter === "3days"
                    ? "bg-indigo-700 text-white shadow-xs font-bold"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                🌱 New Leads (&lt; 3d)
              </button>
              <button
                type="button"
                onClick={() => { setLeadAgeFilter(leadAgeFilter === "older7days" ? "all" : "older7days"); setCurrentPage(1); }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                  leadAgeFilter === "older7days"
                    ? "bg-indigo-700 text-white shadow-xs font-bold"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                ⏳ Old Leads (&gt; 7d)
              </button>
              <button
                type="button"
                onClick={() => toggleStatus("ytc")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                  selectedStatuses.includes("ytc")
                    ? "bg-amber-600 text-white shadow-xs font-bold ring-2 ring-amber-300"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {selectedStatuses.includes("ytc") ? "✓ " : "+ "}YTC (Yet to Connect)
              </button>
              <button
                type="button"
                onClick={() => toggleStatus("in-progress")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                  selectedStatuses.includes("in-progress")
                    ? "bg-sky-600 text-white shadow-xs font-bold ring-2 ring-sky-300"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {selectedStatuses.includes("in-progress") ? "✓ " : "+ "}In Progress
              </button>
              <button
                type="button"
                onClick={() => toggleStatus("follow-up")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                  selectedStatuses.includes("follow-up")
                    ? "bg-purple-600 text-white shadow-xs font-bold ring-2 ring-purple-300"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {selectedStatuses.includes("follow-up") ? "✓ " : "+ "}Follow-Up Due
              </button>
              <button
                type="button"
                onClick={() => toggleStatus("dnp")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                  selectedStatuses.includes("dnp")
                    ? "bg-rose-600 text-white shadow-xs font-bold ring-2 ring-rose-300"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {selectedStatuses.includes("dnp") ? "✓ " : "+ "}DNP Leads
              </button>
              <button
                type="button"
                onClick={() => toggleStatus("converted")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                  selectedStatuses.includes("converted")
                    ? "bg-emerald-600 text-white shadow-xs font-bold ring-2 ring-emerald-300"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {selectedStatuses.includes("converted") ? "✓ " : "+ "}Converted
              </button>
            </div>
          </div>
        )}

        {/* DNP Filter Active Banner */}
        {activeTab === "all" && (selectedStatuses.includes("dnp") || dnpFilter === "dnp") && (
          <div className="flex items-center justify-between gap-3 px-3.5 py-2 bg-rose-50 border border-rose-200 rounded-xl text-xs flex-wrap">
            <div className="flex items-center gap-2">
              <span className="font-bold text-rose-800 flex items-center gap-1.5 text-xs">
                <Phone size={13} className="text-rose-600" /> DNP Filter Active:
              </span>
              <span className="text-[11px] text-rose-700 font-medium">
                Showing all {totalCount} client{totalCount === 1 ? "" : "s"} currently in DNP status
              </span>
            </div>
            <button
              onClick={() => {
                setSelectedStatuses((prev) => prev.filter((s) => s !== "dnp"));
                setDnpFilter("all");
                setCurrentPage(1);
              }}
              className="text-[11px] font-semibold text-rose-700 hover:text-rose-900 bg-white border border-rose-200 px-2 py-0.5 rounded-md flex items-center gap-1 cursor-pointer"
            >
              <X size={11} /> Clear DNP Filter
            </button>
          </div>
        )}

        {/* Bulk action bar */}
        {selected.size > 0 && canBulk && (
          <div className="flex items-center gap-3 bg-cyan-50 border border-cyan-200 rounded-xl px-4 py-3">
            <span className="text-sm font-semibold text-cyan-700">{selected.size} selected</span>
            <select
              value={bulkAction}
              onChange={(e) => setBulkAction(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-white"
            >
              <option value="">Choose action...</option>
              <option value="reassign">Assign to Employee</option>
              <option value="unassign">Unassign (Return to Pool)</option>
              <option value="mark-follow-up">Mark as Follow-up</option>
              <option value="close">Close (No Response)</option>
            </select>
            {bulkAction === "reassign" && (
              <select
                value={bulkAssignStaff}
                onChange={(e) => setBulkAssignStaff(e.target.value)}
                className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-white"
              >
                <option value="">Select Employee...</option>
                {staffList.map((s) => (
                  <option key={s._id} value={s._id}>{s.firstName} {s.lastName}</option>
                ))}
              </select>
            )}
            <button
              onClick={executeBulkAction}
              disabled={!bulkAction || (bulkAction === "reassign" && !bulkAssignStaff)}
              className="px-3 py-1.5 bg-cyan-600 text-white rounded-lg text-xs font-semibold disabled:opacity-40 hover:bg-cyan-700"
            >
              Apply
            </button>
            <button onClick={() => setSelected(new Set())} className="text-xs text-slate-500 hover:text-slate-700 ml-auto">
              Clear selection
            </button>
          </div>
        )}

        {/* Enquiry Cards */}
        <div className="space-y-2.5">
          {/* Select all row */}
          {!isStaffOnly && enquiries.length > 0 && (
            <div className="flex items-center gap-2 px-1">
              <button onClick={toggleAll} className="text-slate-400 hover:text-slate-700">
                {selected.size === enquiries.length
                  ? <CheckSquare size={16} className="text-cyan-600" />
                  : <Square size={16} />
                }
              </button>
              <span className="text-xs text-slate-400">Select all</span>
            </div>
          )}

          {loading ? (
            <div className="text-center py-12 text-sm text-slate-400">Loading...</div>
          ) : enquiries.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
              <MessageSquare size={32} className="text-slate-300 mx-auto mb-3" />
              <p className="text-sm text-slate-400">
                {activeTab === "follow-ups" ? "No follow-ups due today 🎉" : "No enquiries found"}
              </p>
            </div>
          ) : (
            enquiries.map((e, idx) => (
              <div key={e._id} className="space-y-2">
                {/* Visual Section Separator before the first Closed Enquiry */}
                {e.status === "closed" && idx > 0 && enquiries[idx - 1].status !== "closed" && (
                  <div className="flex items-center gap-3 pt-6 pb-2 my-2">
                    <div className="h-px bg-red-200 flex-1" />
                    <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200 shadow-2xs">
                      <Archive size={12} className="text-red-500" />
                      Closed / Dead Leads ({enquiries.filter((x) => x.status === "closed").length})
                    </span>
                    <div className="h-px bg-red-200 flex-1" />
                  </div>
                )}

                <div className="flex items-start gap-3">
                  {/* Checkbox */}
                  {!isStaffOnly && (
                    <button
                      onClick={() => toggleSelect(e._id)}
                      className="mt-4 shrink-0 text-slate-400 hover:text-cyan-600"
                    >
                      {selected.has(e._id)
                        ? <CheckSquare size={16} className="text-cyan-600" />
                        : <Square size={16} />
                      }
                    </button>
                  )}

                  {/* Card — click to navigate to detail */}
                  <Link
                    href={`/enquiries/${e._id}`}
                    className={`flex-1 rounded-xl border p-5 transition-all block ${
                      e.status === "closed"
                        ? "bg-red-50/70 border-red-200 border-l-4 border-l-red-500 hover:bg-red-50 hover:border-red-300 hover:shadow-md hover:shadow-red-500/10"
                        : "bg-white border-slate-200 hover:shadow-md hover:border-slate-300"
                    }`}
                  >
                    {/* Top row */}
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className="font-mono text-[11px] font-bold text-cyan-800 bg-cyan-50 border border-cyan-200/80 px-1.5 py-0.5 rounded shadow-2xs">
                            {e.enquiryId || `ENQ-${String(e._id).slice(-6).toUpperCase()}`}
                          </span>
                          {(() => {
                            const codes: string[] = [];
                            const seen = new Set<string>();
                            for (const b of e.linkedBookings || []) {
                              if (b.bookingStatus === "cancelled") continue;
                              const code = b.bookingId || String(b._id).slice(-6).toUpperCase();
                              if (!seen.has(code)) {
                                seen.add(code);
                                codes.push(code);
                              }
                            }
                            for (const m of e.linkedMicroOperations || []) {
                              if (m.status === "cancelled" || m.status === "planning" || m.microMeta?.bookingMode === "quote") continue;
                              if (m.operationId && !seen.has(m.operationId)) {
                                seen.add(m.operationId);
                                codes.push(m.operationId);
                              }
                            }
                            if (codes.length === 0 && e.status === "converted" && e.unifiedBookingId) {
                              codes.push(e.unifiedBookingId);
                            }
                            if (codes.length === 0) return null;
                            return (
                              <>
                                {codes.length > 1 && (
                                  <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded shadow-2xs">
                                    {codes.length} Bookings
                                  </span>
                                )}
                                {codes.map((code) => (
                                  <span
                                    key={code}
                                    className="font-mono text-[11px] font-bold text-purple-800 bg-purple-50 border border-purple-200/80 px-1.5 py-0.5 rounded shadow-2xs flex items-center gap-1"
                                    title="Linked Booking ID"
                                  >
                                    <span>🎫 {code}</span>
                                  </span>
                                ))}
                              </>
                            );
                          })()}
                          <p className={`text-sm font-bold ${e.status === "closed" ? "text-red-950" : "text-slate-800"}`}>
                            {e.firstName} {e.lastName || ""}
                          </p>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${e.status === "closed" ? "bg-red-100 text-red-700 border border-red-200" : (PRIORITY_COLORS[e.priority] || "")}`}>
                            {e.priority}
                          </span>
                          {e.status === "closed" && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700 border border-red-300 flex items-center gap-1 shadow-2xs">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
                              Closed (Dead)
                            </span>
                          )}
                        {/* DNP badge - only show when client status is currently DNP */}
                        {e.status === "dnp" && (
                          <span className={`flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            (e.dnpCount || 0) >= 6 ? "bg-red-100 text-red-700" :
                            (e.dnpCount || 0) >= 3 ? "bg-orange-100 text-orange-700" :
                            "bg-orange-50 text-orange-600"
                          }`}>
                            <Phone size={9} /> DNP {e.dnpCount > 0 ? e.dnpCount : 1}
                          </span>
                        )}
                        {e.channel && (
                          <span className="text-[10px] text-slate-400">{CHANNEL_ICONS[e.channel] || "📋"} {e.channel}</span>
                        )}
                        {e.enquiryCategory === "micro" && (() => {
                          const actualServices = Array.from(
                            new Set(
                              (e.linkedMicroOperations || [])
                                .filter((m: any) => m.status !== "cancelled")
                                .flatMap((m: any) => (Array.isArray(m.microServiceTypes) ? m.microServiceTypes : []))
                                .filter(Boolean)
                            )
                          );
                          const displayServices = actualServices.length > 0 ? actualServices : (e.microServices || []);
                          return (
                            <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 rounded uppercase tracking-wide">
                              ⚡ MICRO{displayServices.length > 0 ? ` · ${displayServices.join(", ")}` : ""}
                            </span>
                          );
                        })()}
                        <span className="text-[10px] font-medium text-teal-800 bg-teal-50 border border-teal-200 px-1.5 py-0.5 rounded">
                          LetsLive Tours
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 truncate">{e.email} · {e.phone}</p>
                      {e.packageName && <p className="text-xs text-cyan-600 mt-1 font-medium">📦 {e.packageName}</p>}
                      {e.destination && <p className="text-xs text-slate-400">📍 {e.destination}</p>}
                      {e.travelDate && <p className="text-xs text-slate-400">📅 Travel: {formatDate(e.travelDate)}</p>}
                      {e.followUpDate && (
                        <p className="text-xs text-purple-600 mt-1 flex items-center gap-1 flex-wrap">
                          <Calendar size={10} /> Follow-up: {formatDate(e.followUpDate)}
                          {(() => {
                            const d = new Date(e.followUpDate);
                            if (d.getHours() !== 0 || d.getMinutes() !== 0) {
                              return <span className="font-semibold text-purple-700">at {d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true })}</span>;
                            }
                            return null;
                          })()}
                          {e.followUpNotes && <span className="text-slate-400">— {e.followUpNotes}</span>}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${STATUS_COLORS[e.status] || ""}`}>
                        {STATUS_LABELS[e.status] || e.status.replace("-", " ")}
                      </span>
                      {e.assignedTo && (
                        <div className="flex flex-col items-end gap-1" onClick={(ev) => ev.preventDefault()}>
                          <div className="flex items-center gap-1.5 flex-wrap justify-end">
                            <span className="text-[10px] text-slate-500 font-medium flex items-center gap-1 bg-slate-100 border border-slate-200/60 px-2 py-0.5 rounded-full">
                              <User size={10} className="text-slate-400" /> {e.assignedTo.firstName} {e.assignedTo.lastName}
                            </span>
                            {isManager && staffList.length > 0 && (
                              <select
                                value={e.assignedTo._id}
                                onChange={(ev) => {
                                  ev.stopPropagation();
                                  const staffId = ev.target.value;
                                  if (staffId) quickAssign(e._id, staffId);
                                }}
                                className="text-[10px] border border-slate-200 rounded-md px-1.5 py-0.5 bg-white text-slate-600 cursor-pointer hover:border-slate-300 focus:outline-none focus:ring-1 focus:ring-cyan-500 max-w-[125px]"
                                title="Reassign or Unassign lead"
                              >
                                <option value={e.assignedTo._id}>Reassign...</option>
                                {staffList.map((s) => (
                                  <option key={s._id} value={s._id}>
                                    {s.firstName} {s.lastName} ({s.activeLeadsCount ?? 0})
                                  </option>
                                ))}
                                <option value="unassigned" className="text-rose-600 font-medium">🚫 Unassign (Pool)</option>
                              </select>
                            )}
                          </div>
                        </div>
                      )}
                      {/* Unassigned badge + quick-assign for managers with workload indicators */}
                      {!e.assignedTo && (
                        <div className="flex flex-col items-end gap-1" onClick={(ev) => ev.preventDefault()}>
                          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-300 px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-2xs">
                            <User size={9} /> Unassigned Lead
                          </span>
                          {isManager && staffList.length > 0 && (
                            <div className="flex items-center gap-1">
                              <select
                                defaultValue=""
                                onChange={(ev) => {
                                  ev.stopPropagation();
                                  const staffId = ev.target.value;
                                  if (staffId) quickAssign(e._id, staffId);
                                }}
                                className="text-[10px] font-medium border border-amber-300 rounded-lg px-2 py-1 bg-white text-slate-700 cursor-pointer hover:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-500 shadow-2xs max-w-[170px]"
                              >
                                <option value="">Assign Rep...</option>
                                {staffList.map((s) => {
                                  const isRec = recommendedStaff?._id === s._id;
                                  return (
                                    <option key={s._id} value={s._id}>
                                      {isRec ? "⭐ " : ""}{s.firstName} {s.lastName} ({s.activeLeadsCount ?? 0} leads){isRec ? " — Best fit" : ""}
                                    </option>
                                  );
                                })}
                              </select>
                            </div>
                          )}
                        </div>
                      )}
                      <span className="text-[10px] text-slate-300 flex items-center gap-1">
                        <Clock size={10} /> {formatDate(e.createdAt)}
                      </span>
                      {e.status === "converted" && e.conversionValue && (
                        <span className="text-[10px] text-emerald-600 font-bold">
                          ₹{e.conversionValue.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Message preview */}
                  {e.message && (
                    <p className={`text-xs rounded-lg px-3 py-2 mb-2 leading-relaxed line-clamp-2 ${
                      e.status === "closed"
                        ? "text-red-900 bg-red-100/60 border border-red-200/50"
                        : "text-slate-500 bg-slate-50"
                    }`}>
                      {e.message}
                    </p>
                  )}

                  {/* Footer row */}
                  <div className="flex items-center gap-3 text-xs text-slate-400 flex-wrap">
                    <span className="capitalize">{e.type?.replace("-", " ")}</span>
                    {e.notes?.length > 0 && <span>💬 {e.notes.length} note{e.notes.length > 1 ? "s" : ""}</span>}
                    {e.callLog?.length > 0 && <span>📞 {e.callLog.length} call{e.callLog.length > 1 ? "s" : ""}</span>}
                    {e.budget && <span>💰 Budget: ₹{e.budget.toLocaleString("en-IN")}</span>}
                    {e.travellerCount && <span>👥 {e.travellerCount} pax</span>}
                    <span className="ml-auto text-cyan-600 font-medium text-[11px]">View details →</span>
                  </div>
                </Link>
              </div>
            </div>
          ))
          )}
        </div>

        {/* Pagination */}
        {!loading && totalCount > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 p-3 sm:px-5 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap justify-center sm:justify-start">
              <span>
                Showing{" "}
                <strong className="text-slate-700">
                  {(currentPage - 1) * perPage + 1}–{Math.min(currentPage * perPage, totalCount)}
                </strong>{" "}
                of <strong className="text-slate-700">{totalCount}</strong> enquiries
              </span>
              <span className="text-slate-300">|</span>
              <div className="flex items-center gap-1.5">
                <span>Per page:</span>
                <select
                  value={perPage}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setPerPage(val);
                    setCurrentPage(1);
                  }}
                  className="border border-slate-200 rounded-lg px-2 py-1 text-xs bg-white text-slate-700 font-semibold focus:outline-none focus:ring-1 focus:ring-cyan-500 cursor-pointer"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center gap-1 flex-wrap justify-center">
                <button
                  onClick={() => {
                    setCurrentPage((p) => Math.max(1, p - 1));
                    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  disabled={currentPage === 1}
                  className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  title="Previous page"
                >
                  <ChevronLeft size={16} />
                </button>

                {getPageNumbers(currentPage, totalPages).map((page, idx) => {
                  if (page === "...") {
                    return (
                      <span key={`dots-${idx}`} className="w-9 h-9 flex items-center justify-center text-xs text-slate-400 select-none">
                        ...
                      </span>
                    );
                  }
                  const pageNum = Number(page);
                  return (
                    <button
                      key={pageNum}
                      onClick={() => {
                        setCurrentPage(pageNum);
                        if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className={`w-9 h-9 rounded-lg text-sm font-semibold transition-colors ${
                        pageNum === currentPage
                          ? "bg-cyan-600 text-white"
                          : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}

                <button
                  onClick={() => {
                    setCurrentPage((p) => Math.min(totalPages, p + 1));
                    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  title="Next page"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </RoleGuard>
  );
}
