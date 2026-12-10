"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Phone,
  Calendar,
  MessageSquare,
  Users,
  X,
  Plus,
  Filter,
  KanbanSquare,
  Upload,
  Download,
  User,
  Check,
  Archive,
  Clock,
  MapPin,
  Tag,
  CheckSquare,
} from "lucide-react";
import { MicroTestingBanner } from "@/components/micro-bookings/MicroTestingBanner";
import {
  INITIAL_MICRO_ENQUIRIES,
  MICRO_SALES_STAFF,
  MicroEnquiryChannel,
  MicroEnquiryRecord,
  MicroEnquiryStatus,
  MicroServiceType,
  loadPreviewMicroEnquiries,
  resetPreviewMicroEnquiries,
  savePreviewMicroEnquiries,
} from "@/components/micro-bookings/mockData";
import {
  ALL_MICRO_CHANNELS,
  MICRO_CHANNEL_ICONS,
  MICRO_CRM_STATUS_COLORS,
  MICRO_CRM_STATUS_LABELS,
  MICRO_FILTER_STATUS_ITEMS,
  MICRO_PRIORITY_COLORS,
  MICRO_SERVICE_BADGE,
  formatMicroDate,
  getMicroTotalPax,
  isMicroFollowUpDueToday,
} from "@/components/micro-bookings/microCrmConstants";

const LEAD_AGE_OPTIONS = [
  { id: "all", label: "All Ages" },
  { id: "today", label: "Today" },
  { id: "3days", label: "Last 3 Days" },
  { id: "7days", label: "3 – 7 Days" },
  { id: "older", label: "7+ Days Old" },
];

export default function MicroEnquiriesPage() {
  const [enquiries, setEnquiries] = useState<MicroEnquiryRecord[]>(INITIAL_MICRO_ENQUIRIES);
  const [activeTab, setActiveTab] = useState<"all" | "unassigned" | "follow-ups">("all");
  const [searchInput, setSearchInput] = useState("");
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showStatusChips, setShowStatusChips] = useState(false);

  // Filters matching Main Sales screenshot row-for-row
  const [assignedFilter, setAssignedFilter] = useState<string>("all");
  const [leadAgeFilter, setLeadAgeFilter] = useState<string>("all");
  const [dnpOnly, setDnpOnly] = useState(false);
  const [selectedChannels, setSelectedChannels] = useState<string[]>([]);
  const [verticalFilter, setVerticalFilter] = useState<"all" | MicroServiceType>("all");
  const [destinationFilter, setDestinationFilter] = useState("");
  const [paxFilter, setPaxFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Bulk select & modal state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showAddLead, setShowAddLead] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const statusDropdownRef = useRef<HTMLDivElement>(null);

  // Add Lead Form State
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newServiceType, setNewServiceType] = useState<MicroServiceType>("flight");
  const [newIsCombo, setNewIsCombo] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDest, setNewDest] = useState("");
  const [newTravelDate, setNewTravelDate] = useState("");
  const [newAdults, setNewAdults] = useState(2);
  const [newChildren, setNewChildren] = useState(0);
  const [newBudget, setNewBudget] = useState("");
  const [newChannel, setNewChannel] = useState<MicroEnquiryChannel>("whatsapp");
  const [newPriority, setNewPriority] = useState<"low" | "medium" | "high" | "urgent">("medium");
  const [newAssignedTo, setNewAssignedTo] = useState("Shubham Verma");
  const [newNotes, setNewNotes] = useState("");

  useEffect(() => {
    setEnquiries(loadPreviewMicroEnquiries());
  }, []);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (statusDropdownRef.current && !statusDropdownRef.current.contains(e.target as Node)) {
        setShowStatusDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const flashToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  const persistEnquiries = (next: MicroEnquiryRecord[]) => {
    setEnquiries(next);
    savePreviewMicroEnquiries(next);
  };

  const handleReset = () => {
    const fresh = resetPreviewMicroEnquiries();
    setEnquiries(fresh);
    setSelectedIds([]);
    flashToast("Sample Micro Enquiries restored");
  };

  const toggleStatus = (st: string) => {
    setSelectedStatuses((prev) =>
      prev.includes(st) ? prev.filter((x) => x !== st) : [...prev, st]
    );
    setCurrentPage(1);
  };

  const toggleChannel = (ch: string) => {
    setSelectedChannels((prev) =>
      prev.includes(ch) ? prev.filter((x) => x !== ch) : [...prev, ch]
    );
    setCurrentPage(1);
  };

  const uniqueDestinations = useMemo(() => {
    return Array.from(new Set(enquiries.map((e) => e.sectorOrDestination).filter(Boolean))).sort();
  }, [enquiries]);

  // Workload computation for Smart Insights Bar
  const staffWorkloads = useMemo(() => {
    return MICRO_SALES_STAFF.map((s) => {
      const activeCount = enquiries.filter(
        (e) => e.assignedTo === s.name && e.status !== "converted" && e.status !== "closed"
      ).length;
      return { ...s, activeLeadsCount: activeCount };
    });
  }, [enquiries]);

  const recommendedStaff = useMemo(() => {
    return [...staffWorkloads].sort((a, b) => a.activeLeadsCount - b.activeLeadsCount)[0];
  }, [staffWorkloads]);

  const unassignedCount = useMemo(
    () => enquiries.filter((e) => !e.assignedTo && e.status !== "closed").length,
    [enquiries]
  );

  const followUpsDueCount = useMemo(
    () => enquiries.filter((e) => isMicroFollowUpDueToday(e)).length,
    [enquiries]
  );

  const filteredEnquiries = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    const now = Date.now();
    return enquiries.filter((e) => {
      if (activeTab === "unassigned" && (e.assignedTo || e.status === "closed")) return false;
      if (activeTab === "follow-ups" && !isMicroFollowUpDueToday(e)) return false;

      if (q) {
        const hay = [
          e.id,
          e.enquiryNumber,
          e.customerName,
          e.phone,
          e.email,
          e.requirementTitle,
          e.sectorOrDestination,
          e.assignedTo,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (selectedStatuses.length > 0 && !selectedStatuses.includes(e.status)) return false;

      if (assignedFilter === "unassigned" && e.assignedTo) return false;
      if (assignedFilter !== "all" && assignedFilter !== "unassigned" && e.assignedTo !== assignedFilter) {
        return false;
      }

      if (verticalFilter !== "all" && e.serviceType !== verticalFilter) return false;
      if (selectedChannels.length > 0 && !selectedChannels.includes(e.channel)) return false;
      if (destinationFilter && e.sectorOrDestination !== destinationFilter) return false;
      if (paxFilter && getMicroTotalPax(e) < Number(paxFilter)) return false;
      if (dnpOnly && (e.dnpCount || 0) < 1 && e.status !== "dnp") return false;

      if (leadAgeFilter !== "all") {
        const ageDays = (now - new Date(e.createdAt).getTime()) / (1000 * 60 * 60 * 24);
        if (leadAgeFilter === "today" && ageDays > 1) return false;
        if (leadAgeFilter === "3days" && ageDays > 3) return false;
        if (leadAgeFilter === "7days" && (ageDays <= 3 || ageDays > 7)) return false;
        if (leadAgeFilter === "older" && ageDays <= 7) return false;
      }

      if (dateFrom && e.createdAt.slice(0, 10) < dateFrom) return false;
      if (dateTo && e.createdAt.slice(0, 10) > dateTo) return false;

      return true;
    });
  }, [
    enquiries,
    activeTab,
    searchInput,
    selectedStatuses,
    assignedFilter,
    verticalFilter,
    selectedChannels,
    destinationFilter,
    paxFilter,
    dnpOnly,
    leadAgeFilter,
    dateFrom,
    dateTo,
  ]);

  const totalCount = filteredEnquiries.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / itemsPerPage));
  const paginated = filteredEnquiries.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const activeFiltersCount =
    selectedStatuses.length +
    (assignedFilter !== "all" ? 1 : 0) +
    (leadAgeFilter !== "all" ? 1 : 0) +
    (dnpOnly ? 1 : 0) +
    selectedChannels.length +
    (verticalFilter !== "all" ? 1 : 0) +
    (destinationFilter ? 1 : 0) +
    (paxFilter ? 1 : 0) +
    (dateFrom || dateTo ? 1 : 0) +
    (searchInput ? 1 : 0);

  const clearAllFilters = () => {
    setSelectedStatuses([]);
    setAssignedFilter("all");
    setLeadAgeFilter("all");
    setDnpOnly(false);
    setSelectedChannels([]);
    setVerticalFilter("all");
    setDestinationFilter("");
    setPaxFilter("");
    setDateFrom("");
    setDateTo("");
    setSearchInput("");
    setCurrentPage(1);
  };

  const quickReassign = (enqId: string, staffName: string) => {
    const nowIso = new Date().toISOString();
    const next = enquiries.map((e) => {
      if (e.id !== enqId) return e;
      const nextStatus: MicroEnquiryStatus =
        staffName && e.status === "new" ? "assigned" : e.status;
      return {
        ...e,
        assignedTo: staffName,
        status: nextStatus,
        timelineEvents: [
          {
            id: `tl-${Date.now()}`,
            type: "assigned" as const,
            title: staffName ? `Assigned to ${staffName}` : "Unassigned",
            date: nowIso,
            by: "Sales Manager",
          },
          ...(e.timelineEvents || []),
        ],
      };
    });
    persistEnquiries(next);
    flashToast(staffName ? `Assigned ${enqId} to ${staffName}` : `Cleared assignment on ${enqId}`);
  };

  const allVisibleSelected =
    paginated.length > 0 && paginated.every((e) => selectedIds.includes(e.id));

  const toggleAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !paginated.some((e) => e.id === id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...paginated.map((e) => e.id)])));
    }
  };

  const handleBulkAssign = (staffName: string) => {
    if (!staffName || selectedIds.length === 0) return;
    const next = enquiries.map((e) =>
      selectedIds.includes(e.id)
        ? {
            ...e,
            assignedTo: staffName,
            status: e.status === "new" ? ("assigned" as MicroEnquiryStatus) : e.status,
          }
        : e
    );
    persistEnquiries(next);
    flashToast(`Assigned ${selectedIds.length} lead(s) to ${staffName}`);
    setSelectedIds([]);
  };

  const handleBulkClose = () => {
    if (selectedIds.length === 0) return;
    const next = enquiries.map((e) =>
      selectedIds.includes(e.id) ? { ...e, status: "closed" as MicroEnquiryStatus } : e
    );
    persistEnquiries(next);
    flashToast(`Marked ${selectedIds.length} lead(s) as Closed`);
    setSelectedIds([]);
  };

  const handleExportCsv = () => {
    const headers = [
      "Enquiry ID",
      "Flag",
      "Customer",
      "Phone",
      "Email",
      "Vertical",
      "Requirement",
      "Destination",
      "Travel Date",
      "Pax",
      "Budget",
      "Channel",
      "Status",
      "Priority",
      "Assigned To",
    ];
    const rows = filteredEnquiries.map((e) => [
      e.enquiryNumber || e.id,
      "MICRO BOOKING",
      e.customerName,
      e.phone,
      e.email,
      e.serviceType,
      e.requirementTitle,
      e.sectorOrDestination,
      e.travelDate,
      getMicroTotalPax(e),
      e.budget || 0,
      e.channel,
      e.status,
      e.priority,
      e.assignedTo || "Unassigned",
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `micro-enquiries-preview-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    flashToast(`Exported ${filteredEnquiries.length} micro leads to CSV`);
  };

  const handleCreateLead = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!newName.trim() || !newTitle.trim()) return;
    const nextNum = 47 + enquiries.length;
    const id = `ENQ-MB-0${nextNum}`;
    const record: MicroEnquiryRecord = {
      id,
      enquiryNumber: id,
      customerName: newName.trim(),
      phone: newPhone.trim() || "+91 98000 00000",
      email: newEmail.trim() || "guest@example.com",
      serviceType: newServiceType,
      isCombo: newIsCombo,
      requirementTitle: newTitle.trim(),
      sectorOrDestination: newDest.trim() || "Custom Sector",
      travelDate: newTravelDate || new Date().toISOString().slice(0, 10),
      adults: Math.max(1, Number(newAdults) || 1),
      children: Math.max(0, Number(newChildren) || 0),
      infants: 0,
      budget: newBudget ? Number(newBudget) : undefined,
      channel: newChannel,
      source: "LetsLive Tours",
      status: newAssignedTo ? "assigned" : "new",
      priority: newPriority,
      assignedTo: newAssignedTo,
      notes: newNotes.trim(),
      noteEntries: [],
      callLog: [],
      dnpCount: 0,
      tags: ["Micro Booking", MICRO_SERVICE_BADGE[newServiceType].label],
      linkedBookingIds: [],
      timelineEvents: [],
      createdAt: new Date().toISOString(),
    };
    persistEnquiries([record, ...enquiries]);
    setShowAddLead(false);
    setNewName("");
    setNewPhone("");
    setNewEmail("");
    setNewTitle("");
    setNewDest("");
    setNewBudget("");
    setNewNotes("");
    flashToast(`Created ${id}`);
  };

  return (
    <div className="space-y-4">
      <MicroTestingBanner onResetPreview={handleReset} />

      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2">
          <Check size={14} className="text-emerald-400" />
          {toastMsg}
        </div>
      )}

      {/* Exact /enquiries Page Container */}
      <div className="space-y-4">
        {/* Header matching Main Sales screenshot */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-800">All Enquiries</h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300 uppercase tracking-wider">
                Micro Bookings · TEST
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Full CRM pipeline — all incoming micro booking leads (flagged for merge into Main Sales)
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-slate-500">
              {totalCount} lead{totalCount !== 1 ? "s" : ""} (Page {currentPage} of {totalPages})
            </span>
            <button
              type="button"
              onClick={() => flashToast("Import Excel / CSV preview ready")}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 bg-white rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 shadow-xs transition-colors cursor-pointer"
            >
              <Upload size={13} /> Import Excel / CSV
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 bg-white rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-50 shadow-xs transition-colors cursor-pointer"
            >
              <Download size={13} /> Export CSV
            </button>
            <Link
              href="/micro-bookings/enquiries/pipeline"
              className="flex items-center gap-1.5 px-3 py-1.5 border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg text-xs font-semibold shadow-xs transition-colors"
            >
              <KanbanSquare size={13} /> Pipeline View
            </Link>
            <button
              type="button"
              onClick={() => setShowAddLead(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-600 text-white rounded-lg text-xs font-semibold hover:bg-cyan-700 shadow-xs transition-colors cursor-pointer"
            >
              <Plus size={13} /> Add Lead
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 border-b border-slate-200">
          {[
            { id: "all", label: "All Enquiries" },
            {
              id: "unassigned",
              label: `⚡ Unassigned Leads${unassignedCount > 0 ? ` (${unassignedCount})` : ""}`,
              highlight: unassignedCount > 0,
            },
            {
              id: "follow-ups",
              label: `Follow-ups Today${followUpsDueCount > 0 ? ` (${followUpsDueCount})` : ""}`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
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
              className={`px-4 py-2 text-xs font-semibold border-b-2 transition-colors -mb-px flex items-center gap-1.5 cursor-pointer ${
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

        {/* Smart Assignment Insights Bar (when Unassigned selected) */}
        {(activeTab === "unassigned" || assignedFilter === "unassigned") && (
          <div className="bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 border border-amber-200 rounded-2xl p-4 shadow-xs">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wider mb-1">
                  Smart Lead Assignment Insights
                </h4>
                <p className="text-xs text-amber-800">
                  {unassignedCount} unassigned lead{unassignedCount === 1 ? "" : "s"} waiting.
                  {recommendedStaff && (
                    <>
                      {" "}
                      Recommended: <strong className="underline">{recommendedStaff.name}</strong> (
                      {recommendedStaff.activeLeadsCount} active leads).
                    </>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {staffWorkloads.map((s) => (
                  <div
                    key={s.id}
                    className={`px-2.5 py-1 rounded-xl border text-xs flex items-center gap-1.5 bg-white ${
                      s.id === recommendedStaff?.id ? "border-amber-300 font-semibold" : "border-amber-200/80"
                    }`}
                  >
                    <User size={11} className="text-slate-400" />
                    <span>{s.firstName}</span>
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-700">
                      {s.activeLeadsCount} leads
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Always-visible 3-Row Filter Bar matching Main Sales Screenshot */}
        {activeTab !== "follow-ups" && (
          <div className="space-y-2.5">
            {/* Row 1: Search + Status Popover + Closed Inquiries + Status Chips + Lead Age + DNP Filter + Micro Vertical */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-1.5 flex-1 min-w-[220px] max-w-sm">
                <Search size={14} className="text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search name, email, phone, package..."
                  className="bg-transparent border-none outline-none text-xs sm:text-sm w-full"
                />
                {searchInput && (
                  <button type="button" onClick={() => setSearchInput("")}>
                    <X size={13} className="text-slate-400" />
                  </button>
                )}
              </div>

              {/* Status Multi-Select Popover */}
              <div className="relative" ref={statusDropdownRef}>
                <button
                  type="button"
                  onClick={() => setShowStatusDropdown(!showStatusDropdown)}
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 border transition-all text-xs font-semibold cursor-pointer ${
                    selectedStatuses.length > 0
                      ? "bg-cyan-50 border-cyan-300 text-cyan-900"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <Filter size={11} className="text-slate-400" />
                  <span className="text-[11px] font-bold text-slate-700">Status:</span>
                  <span className="text-[11px] font-semibold">
                    {selectedStatuses.length === 0
                      ? "All"
                      : selectedStatuses.length === 1
                      ? MICRO_CRM_STATUS_LABELS[selectedStatuses[0]] || selectedStatuses[0]
                      : `${selectedStatuses.length} selected`}
                  </span>
                  <ChevronDown size={11} className="text-slate-400" />
                </button>

                {showStatusDropdown && (
                  <div className="absolute left-0 top-full mt-1.5 w-72 bg-white rounded-xl shadow-xl border border-slate-200 p-3 z-50">
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                      <span className="text-xs font-bold text-slate-800">Filter by Status</span>
                      <button
                        type="button"
                        onClick={() => setSelectedStatuses([])}
                        className="text-[11px] text-slate-500 underline"
                      >
                        Clear All
                      </button>
                    </div>
                    <div className="max-h-60 overflow-y-auto space-y-1">
                      {MICRO_FILTER_STATUS_ITEMS.map((item) => (
                        <label
                          key={item.id}
                          className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-slate-50 cursor-pointer text-xs"
                        >
                          <input
                            type="checkbox"
                            checked={selectedStatuses.includes(item.id)}
                            onChange={() => toggleStatus(item.id)}
                            className="rounded border-slate-300 text-cyan-600"
                          />
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              MICRO_CRM_STATUS_COLORS[item.id] || "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {item.label}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Closed Inquiries Quick Button */}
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
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 border transition-all text-xs font-semibold cursor-pointer ${
                  selectedStatuses.length === 1 && selectedStatuses[0] === "closed"
                    ? "bg-red-600 border-red-700 text-white"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-red-50 hover:text-red-700"
                }`}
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
              </button>

              {/* Status Chips Toggle Button */}
              <button
                type="button"
                onClick={() => setShowStatusChips(!showStatusChips)}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                  showStatusChips || selectedStatuses.length > 0
                    ? "bg-slate-100 border-slate-300 text-slate-800"
                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                <span>Status Chips</span>
                {showStatusChips ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              </button>

              {/* Lead Age Dropdown */}
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1">
                <Clock size={11} className="text-slate-500 shrink-0" />
                <span className="text-[11px] font-bold text-slate-700">Lead Age:</span>
                <select
                  value={leadAgeFilter}
                  onChange={(e) => {
                    setLeadAgeFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="bg-white border border-slate-200 text-slate-800 text-[11px] font-semibold rounded-md px-1.5 py-0.5"
                >
                  {LEAD_AGE_OPTIONS.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* DNP Filter Button */}
              <button
                type="button"
                onClick={() => {
                  setDnpOnly(!dnpOnly);
                  setCurrentPage(1);
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                  dnpOnly
                    ? "bg-rose-600 text-white border-rose-600"
                    : "bg-rose-50/80 text-rose-800 border-rose-200/80 hover:bg-rose-100"
                }`}
              >
                <Phone size={11} className={dnpOnly ? "text-white" : "text-rose-600"} />
                <span>DNP Filter</span>
              </button>

              {/* Micro Vertical Filter */}
              <select
                value={verticalFilter}
                onChange={(e) => {
                  setVerticalFilter(e.target.value as "all" | MicroServiceType);
                  setCurrentPage(1);
                }}
                className="bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-amber-900"
                title="Micro Vertical Filter"
              >
                <option value="all">Micro Vertical: All</option>
                {(Object.keys(MICRO_SERVICE_BADGE) as MicroServiceType[]).map((svc) => (
                  <option key={svc} value={svc}>
                    {MICRO_SERVICE_BADGE[svc].emoji} {MICRO_SERVICE_BADGE[svc].label}
                  </option>
                ))}
              </select>
            </div>

            {/* Row 2: Salesperson Dropdown + Inline Horizontal Channels */}
            <div className="flex flex-wrap items-center gap-2">
              <div
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 border ${
                  assignedFilter !== "all"
                    ? "bg-indigo-50 border-indigo-300 text-indigo-900"
                    : "bg-slate-50 border-slate-200 text-slate-700"
                }`}
              >
                <User size={12} className="text-slate-500 shrink-0" />
                <span className="text-[11px] font-bold">Salesperson:</span>
                <select
                  value={assignedFilter}
                  onChange={(e) => {
                    setAssignedFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="bg-white border border-slate-200 text-slate-800 text-[11px] font-semibold rounded-md px-2 py-0.5"
                >
                  <option value="all">All Sales Reps</option>
                  <option value="unassigned">⚡ Unassigned Leads</option>
                  {MICRO_SALES_STAFF.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Inline Channel Pills matching Main Sales screenshot */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedChannels([]);
                    setCurrentPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    selectedChannels.length === 0
                      ? "bg-slate-800 text-white shadow-2xs"
                      : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  All Channels
                </button>
                {ALL_MICRO_CHANNELS.map((c) => {
                  const isSelected = selectedChannels.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleChannel(c.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-cyan-700 text-white font-bold ring-1 ring-cyan-500"
                          : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <span>{c.icon}</span>
                      <span>{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Row 3: Date From/To + All Destinations + PAX */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-slate-400 font-medium">Date:</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setCurrentPage(1);
                }}
                className="border border-slate-200 rounded-lg px-2 py-1 text-xs bg-white"
              />
              <span className="text-[11px] text-slate-400">to</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setCurrentPage(1);
                }}
                className="border border-slate-200 rounded-lg px-2 py-1 text-xs bg-white"
              />

              <select
                value={destinationFilter}
                onChange={(e) => {
                  setDestinationFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="border border-slate-200 rounded-lg px-2 py-1 text-xs bg-white text-slate-700 font-medium max-w-[170px]"
              >
                <option value="">All Destinations</option>
                {uniqueDestinations.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>

              <input
                type="number"
                min={1}
                value={paxFilter}
                onChange={(e) => {
                  setPaxFilter(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="PAX"
                className="border border-slate-200 rounded-lg px-2 py-1 text-xs bg-white w-16"
              />
            </div>

            {/* Collapsible Status Chips Panel */}
            {showStatusChips && (
              <div className="flex items-center gap-1.5 flex-wrap p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mr-1">
                  Status Chips:
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedStatuses([])}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                    selectedStatuses.length === 0
                      ? "bg-slate-800 text-white"
                      : "bg-white border border-slate-200 text-slate-600"
                  }`}
                >
                  All Statuses
                </button>
                {MICRO_FILTER_STATUS_ITEMS.map((item) => {
                  const active = selectedStatuses.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleStatus(item.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                        active
                          ? "bg-cyan-600 text-white"
                          : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      <span>{active ? "✓" : "+"}</span>
                      {item.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Active Filters Strip */}
        {activeFiltersCount > 0 && (
          <div className="flex items-center gap-2 flex-wrap bg-slate-100/90 border border-slate-200 rounded-2xl px-3.5 py-2 text-xs">
            <span className="font-bold text-slate-700 flex items-center gap-1">
              <Filter size={12} className="text-cyan-600" /> Active Filters ({activeFiltersCount}):
            </span>
            {verticalFilter !== "all" && (
              <span className="inline-flex items-center gap-1 bg-amber-50 border border-amber-200 text-amber-800 px-2 py-0.5 rounded-md font-semibold text-[11px]">
                {MICRO_SERVICE_BADGE[verticalFilter].emoji} {MICRO_SERVICE_BADGE[verticalFilter].label}
                <button type="button" onClick={() => setVerticalFilter("all")}>
                  <X size={11} />
                </button>
              </span>
            )}
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-[11px] font-bold text-rose-600 hover:underline ml-auto cursor-pointer"
            >
              Clear All
            </button>
          </div>
        )}

        {/* Select all Bar + Bulk Action Strip (Exact Main Sales Screenshot) */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={allVisibleSelected}
              onChange={toggleAllVisible}
              className="rounded border-slate-300 text-cyan-600 w-3.5 h-3.5"
            />
            <span>Select all</span>
          </label>

          {selectedIds.length > 0 && (
            <div className="flex items-center gap-2 bg-slate-900 text-white px-3 py-1.5 rounded-xl text-xs">
              <CheckSquare size={13} className="text-cyan-400" />
              <span className="font-semibold">{selectedIds.length} selected</span>
              <select
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) handleBulkAssign(e.target.value);
                  e.target.value = "";
                }}
                className="bg-slate-800 border border-slate-700 rounded-lg px-2 py-0.5 text-xs text-white"
              >
                <option value="">Assign to...</option>
                {MICRO_SALES_STAFF.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleBulkClose}
                className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-700 font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          )}
        </div>

        {/* Stacked Lead Cards (Matches uploaded real dashboard screenshot + Micro Booking Flag!) */}
        {paginated.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 py-16 text-center text-slate-400 space-y-2">
            <MessageSquare size={28} className="mx-auto opacity-40" />
            <p className="text-sm font-medium text-slate-600">No micro enquiries found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {paginated.map((e) => {
              const svc = MICRO_SERVICE_BADGE[e.serviceType] || MICRO_SERVICE_BADGE.flight;
              const totalPax = getMicroTotalPax(e);
              const isSelected = selectedIds.includes(e.id);
              const channelLabel = MICRO_CHANNEL_ICONS[e.channel] || e.channel;

              return (
                <div key={e.id} className="flex items-start gap-3">
                  {/* Left Outside Checkbox matching screenshot */}
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() =>
                      setSelectedIds((prev) =>
                        prev.includes(e.id) ? prev.filter((x) => x !== e.id) : [...prev, e.id]
                      )
                    }
                    className="mt-5 rounded border-slate-300 text-cyan-600 w-4 h-4 shrink-0 cursor-pointer"
                  />

                  {/* White Card */}
                  <div
                    className={`flex-1 bg-white rounded-2xl border p-4 sm:p-5 transition-colors flex flex-col lg:flex-row lg:items-stretch justify-between gap-4 ${
                      isSelected ? "border-cyan-400 ring-2 ring-cyan-100" : "border-slate-200 hover:border-cyan-200"
                    }`}
                  >
                    {/* Card Left Body */}
                    <div className="flex-1 min-w-0 space-y-1.5">
                      {/* Badge Line matching screenshot + Micro Booking Flag */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-mono font-bold text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded-lg">
                          {e.enquiryNumber || e.id}
                        </span>
                        <Link
                          href={`/micro-bookings/enquiries/${e.id}`}
                          className="text-sm font-bold text-slate-900 hover:text-cyan-700"
                        >
                          {e.customerName}
                        </Link>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                            MICRO_PRIORITY_COLORS[e.priority] || MICRO_PRIORITY_COLORS.medium
                          }`}
                        >
                          {e.priority}
                        </span>
                        <span className="text-xs text-slate-400 capitalize">{channelLabel}</span>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {e.source || "LetsLive Tours"}
                        </span>
                        {/* Explicit Micro Booking Flag Badge */}
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-300">
                          <Tag size={10} /> MICRO BOOKING
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${svc.pillClass}`}
                        >
                          {svc.emoji} {svc.label}
                          {e.isCombo ? " + Combo" : ""}
                        </span>
                        {(e.dnpCount || 0) > 0 && (
                          <span className="text-[11px] font-semibold bg-red-100 text-red-700 px-2 py-0.5 rounded-full">
                            DNP ×{e.dnpCount}
                          </span>
                        )}
                      </div>

                      {/* Email · Phone */}
                      <p className="text-xs text-slate-400">
                        {e.email} · {e.phone}
                      </p>

                      {/* Location Pin Line matching screenshot */}
                      {e.sectorOrDestination && (
                        <p className="text-xs text-slate-500 flex items-center gap-1 font-medium">
                          <MapPin size={12} className="text-rose-500 shrink-0" />
                          <span>{e.sectorOrDestination}</span>
                        </p>
                      )}

                      {/* Grey Summary Strip matching screenshot */}
                      <div className="bg-slate-50 rounded-xl px-3.5 py-2.5 text-xs text-slate-600 border border-slate-100/80">
                        {e.requirementTitle}
                        {e.notes ? ` · ${e.notes}` : ""}
                      </div>

                      {/* Footer Metadata Left matching screenshot */}
                      <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] text-slate-400">
                        <span className="font-medium text-slate-500">
                          {svc.label} {e.isCombo ? "(Combo)" : "Only"}
                        </span>
                        {e.budget ? (
                          <span className="text-slate-600 font-medium">
                            💰 Budget: ₹{e.budget.toLocaleString("en-IN")}
                          </span>
                        ) : null}
                        <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                          <Users size={11} className="text-slate-500" /> {totalPax} pax
                        </span>
                        {e.followUpDate && (
                          <span className="inline-flex items-center gap-1 text-purple-700 bg-purple-50 px-2 py-0.5 rounded font-medium">
                            <Calendar size={10} /> Follow-up: {formatMicroDate(e.followUpDate)}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Card Right Column matching screenshot */}
                    <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-2 shrink-0 min-w-[200px] pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                      <span
                        className={`text-xs font-semibold px-3 py-1 rounded-full border ${
                          MICRO_CRM_STATUS_COLORS[e.status] || "bg-blue-100 text-blue-700 border-blue-200"
                        }`}
                      >
                        {MICRO_CRM_STATUS_LABELS[e.status] || e.status}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-medium">
                          <User size={11} className="text-slate-400" />
                          {e.assignedTo || "Unassigned"}
                        </span>
                        <select
                          value=""
                          onChange={(ev) => {
                            if (ev.target.value !== "") {
                              quickReassign(
                                e.id,
                                ev.target.value === "__unassign__" ? "" : ev.target.value
                              );
                            }
                          }}
                          className="text-[11px] border border-slate-200 rounded-lg px-2 py-1 bg-white text-slate-600 cursor-pointer"
                        >
                          <option value="">Reassign...</option>
                          <option value="__unassign__">Unassigned</option>
                          {MICRO_SALES_STAFF.map((s) => (
                            <option key={s.id} value={s.name}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-col items-end gap-1">
                        <span className="text-[11px] text-slate-400 flex items-center gap-1">
                          <Clock size={10} /> {formatMicroDate(e.createdAt)}
                        </span>
                        <Link
                          href={`/micro-bookings/enquiries/${e.id}`}
                          className="text-xs font-semibold text-cyan-600 hover:underline flex items-center gap-0.5"
                        >
                          View details →
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalCount > itemsPerPage && (
          <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
            <span>
              Showing {(currentPage - 1) * itemsPerPage + 1}–{Math.min(currentPage * itemsPerPage, totalCount)} of{" "}
              {totalCount} enquiries
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="px-2 font-semibold text-slate-700">
                Page {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add Lead Modal */}
      {showAddLead && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateLead}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">Add New Micro Lead (Test)</h2>
                <p className="text-xs text-slate-500">Automatically flagged as MICRO BOOKING</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddLead(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Full Name *</label>
                <input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Mr. Rahul Sharma"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Phone *</label>
                <input
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="+91 98200 11223"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Email</label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="rahul@example.com"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Micro Vertical *</label>
                <select
                  value={newServiceType}
                  onChange={(e) => setNewServiceType(e.target.value as MicroServiceType)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  {(Object.keys(MICRO_SERVICE_BADGE) as MicroServiceType[]).map((svc) => (
                    <option key={svc} value={svc}>
                      {MICRO_SERVICE_BADGE[svc].emoji} {MICRO_SERVICE_BADGE[svc].label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-600 block mb-1">
                  Requirement / Service Summary *
                </label>
                <input
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. BOM → HAN → DAD → PQC 4-Sector Flights (4 Pax)"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Destination / Sector</label>
                <input
                  value={newDest}
                  onChange={(e) => setNewDest(e.target.value)}
                  placeholder="e.g. Vietnam, Goa, Dubai"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Travel Date</label>
                <input
                  type="date"
                  value={newTravelDate}
                  onChange={(e) => setNewTravelDate(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Adults</label>
                  <input
                    type="number"
                    min={1}
                    value={newAdults}
                    onChange={(e) => setNewAdults(Number(e.target.value))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Children</label>
                  <input
                    type="number"
                    min={0}
                    value={newChildren}
                    onChange={(e) => setNewChildren(Number(e.target.value))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Budget (₹)</label>
                <input
                  type="number"
                  value={newBudget}
                  onChange={(e) => setNewBudget(e.target.value)}
                  placeholder="e.g. 120000"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Channel</label>
                <select
                  value={newChannel}
                  onChange={(e) => setNewChannel(e.target.value as MicroEnquiryChannel)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  {ALL_MICRO_CHANNELS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.icon} {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Priority</label>
                <select
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value as any)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-600 block mb-1">Assign To</label>
                <select
                  value={newAssignedTo}
                  onChange={(e) => setNewAssignedTo(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="">Unassigned</option>
                  {MICRO_SALES_STAFF.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name} ({s.role})
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newIsCombo}
                    onChange={(e) => setNewIsCombo(e.target.checked)}
                    className="rounded border-slate-300 text-cyan-600"
                  />
                  Multi-service Micro Combo
                </label>
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-600 block mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowAddLead(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-cyan-600 text-white hover:bg-cyan-700"
              >
                Create Lead (Preview)
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
