"use client";

import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Search, Filter, Eye, AlertTriangle, Trash2, X, User, Calendar, Bell, ArrowUpDown, ChevronLeft, ChevronRight, Receipt, Loader2, Plane } from "lucide-react";
import Link from "next/link";
import RoleGuard from "@/components/guards/RoleGuard";
import { useAuthStore } from "@/stores/authStore";
import { buildTaxInvoiceFromOperation, mergeTaxInvoiceData } from "@/lib/taxInvoice";

interface OperationPnrItem {
  pnr: string;
  type: string;
  airline?: string;
  flightNumber?: string;
  from?: string;
  to?: string;
  date?: string;
  isActiveTravel: boolean;
}

interface OperationItem {
  _id: string;
  operationId: string;
  operationCategory?: "package" | "micro";
  microServiceTypes?: string[];
  publicToken?: string;
  microMeta?: { bookingMode?: string; title?: string };
  customers?: { name: string; email: string; pax: number }[];
  customer?: { name: string; email: string; pax: number };
  booking?: any;
  bookings?: any[];
  clientName?: string;
  departureId?: string;
  destination: string;
  travelDates: { start: string; end: string };
  assignedTo?: { _id?: string; firstName: string; lastName: string };
  salesperson?: { _id?: string; firstName: string; lastName: string };
  sellingPrice: number;
  effectiveSelling?: number;   // live total billed (from CustomerPayments)
  totalReceived?: number;      // live total received
  totalVendorCost: number;
  grossProfit: number;
  profitPercentage: number;
  pendingPayment?: number;
  pnrs?: OperationPnrItem[];
  hasActivePnr?: boolean;
  status: string;
  createdAt: string;
}

interface AlertCounts {
  ongoing?: number;
  activePnr?: number;
  next2Days: number;
  next7Days: number;
  next15Days: number;
  next30Days: number;
  allUpcoming: number;
}

const IST_OFFSET_MS = 330 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function toIstDayMs(dateInput: string | Date): number | null {
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return null;
  const shifted = new Date(d.getTime() + IST_OFFSET_MS);
  return Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate());
}

function getDepartureUrgency(op: OperationItem): { label: string; tone: string; isUrgent: boolean } | null {
  if (!op.travelDates?.start || op.status === "completed" || op.status === "cancelled") return null;
  const startDay = toIstDayMs(op.travelDates.start);
  const todayDay = toIstDayMs(new Date());
  if (startDay === null || todayDay === null) return null;

  const diffDays = Math.round((startDay - todayDay) / DAY_MS);
  if (diffDays === 0) {
    return { label: "Departing Today", tone: "bg-red-100 text-red-700 border-red-200", isUrgent: true };
  }
  if (diffDays === 1) {
    return { label: "Tomorrow", tone: "bg-red-50 text-red-700 border-red-200", isUrgent: true };
  }
  if (diffDays >= 2 && diffDays <= 7) {
    return { label: `In ${diffDays}d • Urgent`, tone: "bg-amber-100 text-amber-800 border-amber-300", isUrgent: true };
  }
  if (diffDays >= 8 && diffDays <= 15) {
    return { label: `In ${diffDays} days`, tone: "bg-cyan-50 text-cyan-700 border-cyan-200", isUrgent: false };
  }
  if (diffDays >= 16 && diffDays <= 30) {
    return { label: `In ${diffDays} days`, tone: "bg-slate-100 text-slate-700 border-slate-200", isUrgent: false };
  }
  if (diffDays < 0) {
    const endDay = op.travelDates?.end ? toIstDayMs(op.travelDates.end) : null;
    if (endDay !== null && endDay >= todayDay) {
      return { label: "Ongoing", tone: "bg-emerald-50 text-emerald-700 border-emerald-200", isUrgent: false };
    }
    return { label: "Past Start Date", tone: "bg-slate-100 text-slate-500 border-slate-200", isUrgent: false };
  }
  return null;
}

export default function OperationsPage() {
  const [operations, setOperations] = useState<OperationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<"all" | "package" | "micro">(() => {
    if (typeof window === "undefined") return "all";
    const c = new URLSearchParams(window.location.search).get("category");
    return c === "package" || c === "micro" ? c : "all";
  });
  const [serviceTypeFilter, setServiceTypeFilter] = useState<string>(() => {
    if (typeof window === "undefined") return "all";
    return new URLSearchParams(window.location.search).get("serviceType") || "all";
  });
  const [statusFilter, setStatusFilter] = useState("all");
  const [hasPendingPayment, setHasPendingPayment] = useState(false);
  const [hasActivePnrOnly, setHasActivePnrOnly] = useState(false);
  const [pendingIncentivesOnly, setPendingIncentivesOnly] = useState(false);
  const [assignedFilter, setAssignedFilter] = useState("all");
  const [salespersonFilter, setSalespersonFilter] = useState("all");
  const [upcomingWindow, setUpcomingWindow] = useState<"all" | "ongoing" | "7" | "15" | "30" | "upcoming" | "custom">("all");
  const [sortBy, setSortBy] = useState<"created-desc" | "travel-asc" | "travel-desc">("created-desc");
  const [startFrom, setStartFrom] = useState("");
  const [startTo, setStartTo] = useState("");
  const [page, setPage] = useState(1);
  const [totalOps, setTotalOps] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [alertCounts, setAlertCounts] = useState<AlertCounts | null>(null);
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [operationToDelete, setOperationToDelete] = useState<string | null>(null);
  const [deleteReason, setDeleteReason] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === "admin";
  const isManager = user?.role === "admin" || user?.role === "manager" || user?.role === "ops-manager";
  const [staffList, setStaffList] = useState<{ _id: string; firstName: string; lastName: string }[]>([]);
  const [salesStaffList, setSalesStaffList] = useState<{ _id: string; firstName: string; lastName: string }[]>([]);

  const fetchOperations = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: "100", page: String(page), sortBy });
      if (categoryFilter !== "all") params.set("category", categoryFilter);
      if (categoryFilter === "micro" && serviceTypeFilter !== "all") params.set("serviceType", serviceTypeFilter);
      if (statusFilter !== "all" && !pendingIncentivesOnly) params.set("status", statusFilter);
      if (hasPendingPayment) params.set("hasPendingPayment", "true");
      if (hasActivePnrOnly) params.set("hasActivePnr", "true");
      if (pendingIncentivesOnly) params.set("incentiveStatus", "pending");
      if (assignedFilter && assignedFilter !== "all") params.set("assignedTo", assignedFilter);
      if (salespersonFilter && salespersonFilter !== "all") params.set("salesperson", salespersonFilter);
      if (upcomingWindow === "ongoing" || upcomingWindow === "7" || upcomingWindow === "15" || upcomingWindow === "30" || upcomingWindow === "upcoming") {
        params.set("window", upcomingWindow);
      } else if (upcomingWindow === "custom") {
        if (startFrom) params.set("startFrom", startFrom);
        if (startTo) params.set("startTo", startTo);
      }
      const res = await api.get(`/operations?${params}`);
      setOperations(res?.data || []);
      setTotalOps(res?.total ?? (res?.data?.length || 0));
      setTotalPages(res?.pages ?? 1);
      if (res?.alertCounts) setAlertCounts(res.alertCounts);
    } catch {
      setOperations([]);
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, serviceTypeFilter, statusFilter, hasPendingPayment, hasActivePnrOnly, pendingIncentivesOnly, assignedFilter, salespersonFilter, upcomingWindow, sortBy, startFrom, startTo, page]);

  function selectUpcomingWindow(next: "all" | "ongoing" | "7" | "15" | "30" | "upcoming") {
    const resolved = upcomingWindow === next && next !== "all" ? "all" : next;
    setUpcomingWindow(resolved);
    setStartFrom("");
    setStartTo("");
    setPage(1);
    if (resolved !== "all") {
      setSortBy("travel-asc");
    }
  }

  useEffect(() => {
    fetchOperations();
  }, [fetchOperations]);

  // Fetch department-segregated staff lists for assignment & filtering
  useEffect(() => {
    if (!isManager) return;
    api.get("/users/staff?department=ops").then((res) => {
      const list = res?.data || res || [];
      setStaffList(Array.isArray(list) ? list : []);
    }).catch(() => {});
    api.get("/users/staff?department=sales").then((res) => {
      const list = res?.data || res || [];
      setSalesStaffList(Array.isArray(list) ? list : []);
    }).catch(() => {});
  }, [isManager]);

  async function quickAssign(opId: string, staffId: string) {
    if (!staffId) return;
    try {
      await api.put(`/operations/${opId}`, { assignedTo: staffId });
      fetchOperations();
    } catch (err: any) {
      alert(err?.message || "Failed to assign operation");
    }
  }

  function confirmDelete(id: string) {
    setOperationToDelete(id);
    setDeleteReason("");
    setDeleteModalOpen(true);
  }

  async function executeDelete() {
    if (!operationToDelete) return;
    if (!deleteReason.trim()) {
      alert("A reason is required to delete an operation.");
      return;
    }

    setIsDeleting(true);
    try {
      const res = await api.del(`/operations/${operationToDelete}`, { body: JSON.stringify({ reason: deleteReason }) });
      if (res?.status === "success" || !res) {
        setDeleteModalOpen(false);
        setOperationToDelete(null);
        setDeleteReason("");
        fetchOperations();
      } else {
        alert("Failed to delete operation");
      }
    } catch (error: any) {
      alert(error.message || "Failed to delete operation");
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleDownloadOpInvoice(opId: string) {
    setDownloadingInvoiceId(opId);
    try {
      const [res, pdfMod] = await Promise.all([
        api.get(`/operations/${opId}`),
        import("@/lib/generateTaxInvoicePdf"),
      ]);
      const data = res?.data;
      if (!data?.operation) throw new Error("Operation details not found");
      const draft = buildTaxInvoiceFromOperation({
        op: data.operation,
        transports: data.transports || [],
        accommodations: data.accommodations || [],
        activities: data.activities || [],
        customerPayments: data.customerPayments || [],
      });
      const merged = mergeTaxInvoiceData(
        draft,
        data.operation?.taxInvoice || data.operation?.booking?.taxInvoice
      );
      await pdfMod.generateTaxInvoicePdf(merged);
    } catch (err: any) {
      alert(err?.message || "Failed to generate Tax Invoice PDF");
    } finally {
      setDownloadingInvoiceId(null);
    }
  }

  const statusColors: Record<string, string> = {
    planning: "bg-blue-100 text-blue-700",
    booked: "bg-cyan-100 text-cyan-700",
    "vendor-confirmed": "bg-teal-100 text-teal-700",
    "ready-to-go": "bg-lime-100 text-lime-800",
    "in-progress": "bg-amber-100 text-amber-700",
    completed: "bg-emerald-100 text-emerald-700",
    cancelled: "bg-red-100 text-red-700",
  };

  const filtered = operations.filter((op) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      op.operationId.toLowerCase().includes(q) ||
      (op.customers ? op.customers.some((c: any) => c.name.toLowerCase().includes(q)) : op.customer?.name?.toLowerCase().includes(q)) ||
      op.destination.toLowerCase().includes(q) ||
      (op.microMeta?.title ? op.microMeta.title.toLowerCase().includes(q) : false) ||
      (op.pnrs ? op.pnrs.some((p) => p.pnr.toLowerCase().includes(q)) : false)
    );
  });

  return (
    <RoleGuard permission="bookings.view">
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <AlertTriangle size={18} className="text-red-600" />
                Confirm Deletion
              </h3>
              <button onClick={() => setDeleteModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Are you sure you want to delete this operation? This action will permanently remove all associated transports, stays, activities, and payment schedules.
            </p>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Reason for Deletion <span className="text-red-500">*</span></label>
              <textarea
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                placeholder="e.g. Booking cancelled by user, duplicate record..."
                className="w-full text-xs border border-slate-200 rounded-lg p-2.5 outline-none focus:border-red-500 min-h-[80px]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setDeleteModalOpen(false)}
                disabled={isDeleting}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-semibold hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={executeDelete}
                disabled={isDeleting || !deleteReason.trim()}
                className="px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700 disabled:opacity-50 flex items-center gap-1.5"
              >
                {isDeleting ? "Deleting..." : "Delete Operation"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-slate-800">Operations</h1>
            <p className="text-xs text-slate-400">Post-sales trip management — flights, hotels, vendors, payments</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/micro-bookings/new" className="flex items-center gap-1.5 px-3 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 shadow-xs">
              ⚡ + Create Micro
            </Link>
            <Link href="/operations/vendors" className="flex items-center gap-2 px-3 py-2 bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-200">
              Vendors
            </Link>
            <Link href="/operations/finance" className="flex items-center gap-2 px-3 py-2 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg text-xs font-semibold hover:bg-emerald-100">
              <AlertTriangle size={14} /> Finance
            </Link>
            <Link href="/operations/salesperson" className="flex items-center gap-2 px-3 py-2 bg-amber-50 border border-amber-200 text-amber-700 rounded-lg text-xs font-semibold hover:bg-amber-100">
              Performance
            </Link>
          </div>
        </div>

        {/* Upcoming & Ongoing Departures Alert Bar */}
        {alertCounts && (alertCounts.allUpcoming > 0 || (alertCounts.ongoing || 0) > 0 || (alertCounts.activePnr || 0) > 0 || upcomingWindow !== "all" || hasActivePnrOnly) && (
          <div className={`rounded-xl border p-3.5 flex flex-wrap items-center justify-between gap-3 ${
            alertCounts.next7Days > 0
              ? "bg-amber-50/70 border-amber-200"
              : "bg-cyan-50/60 border-cyan-200"
          }`}>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                alertCounts.next7Days > 0 ? "bg-amber-100 text-amber-700" : "bg-cyan-100 text-cyan-700"
              }`}>
                <Bell size={16} />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800 flex items-center gap-2 flex-wrap">
                  <span>Live &amp; Upcoming Tour Alerts</span>
                  {(alertCounts.ongoing || 0) > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">
                      {alertCounts.ongoing} On Going Today
                    </span>
                  )}
                  {alertCounts.next2Days > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700 border border-red-200">
                      {alertCounts.next2Days} Starting in 48h
                    </span>
                  )}
                </p>
                <p className="text-[11px] text-slate-600">
                  {alertCounts.next7Days > 0
                    ? `${alertCounts.next7Days} active tour${alertCounts.next7Days > 1 ? "s" : ""} departing within 7 days — verify vendors & last-minute checks.`
                    : `${alertCounts.allUpcoming} upcoming active tour${alertCounts.allUpcoming > 1 ? "s" : ""} scheduled.`}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => selectUpcomingWindow("ongoing")}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 border ${
                  upcomingWindow === "ongoing"
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : (alertCounts.ongoing || 0) > 0
                    ? "bg-white text-emerald-800 border-emerald-300 hover:bg-emerald-50"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                <span>On Going</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                  upcomingWindow === "ongoing"
                    ? "bg-white/20 text-white"
                    : (alertCounts.ongoing || 0) > 0
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-slate-100 text-slate-600"
                }`}>
                  {alertCounts.ongoing ?? 0}
                </span>
              </button>
              <button
                onClick={() => {
                  const next = !hasActivePnrOnly;
                  setHasActivePnrOnly(next);
                  if (next) setSortBy("travel-asc");
                  setPage(1);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 border ${
                  hasActivePnrOnly
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-white text-indigo-800 border-indigo-200 hover:bg-indigo-50"
                }`}
              >
                <Plane size={12} />
                <span>Active Travel PNRs</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                  hasActivePnrOnly ? "bg-white/20 text-white" : "bg-indigo-50 text-indigo-700"
                }`}>
                  {alertCounts.activePnr ?? 0}
                </span>
              </button>
              {([
                { key: "7", label: "Next 7 Days", count: alertCounts.next7Days, urgent: true },
                { key: "15", label: "Next 15 Days", count: alertCounts.next15Days, urgent: false },
                { key: "30", label: "Next 30 Days", count: alertCounts.next30Days, urgent: false },
                { key: "upcoming", label: "All Upcoming", count: alertCounts.allUpcoming, urgent: false },
              ] as const).map((item) => {
                const isActive = upcomingWindow === item.key;
                return (
                  <button
                    key={item.key}
                    onClick={() => selectUpcomingWindow(item.key)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 border ${
                      isActive
                        ? item.urgent
                          ? "bg-amber-600 text-white border-amber-600"
                          : "bg-cyan-600 text-white border-cyan-600"
                        : item.urgent && item.count > 0
                        ? "bg-white text-amber-800 border-amber-300 hover:bg-amber-100"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <span>{item.label}</span>
                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                      isActive
                        ? "bg-white/20 text-white"
                        : item.urgent && item.count > 0
                        ? "bg-amber-100 text-amber-800"
                        : "bg-slate-100 text-slate-600"
                    }`}>
                      {item.count}
                    </span>
                  </button>
                );
              })}
              {(upcomingWindow !== "all" || hasActivePnrOnly) && (
                <button
                  onClick={() => { selectUpcomingWindow("all"); setHasActivePnrOnly(false); }}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 flex items-center gap-1"
                >
                  <X size={12} /> Clear Window
                </button>
              )}
            </div>
          </div>
        )}

        {/* Segment & Vertical Filter Strip */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mr-1">Category:</span>
          {[
            { id: "all" as const, label: "All Operations" },
            { id: "package" as const, label: "📦 Tour Packages" },
            { id: "micro" as const, label: "⚡ Micro Bookings" },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategoryFilter(cat.id);
                if (cat.id !== "micro") setServiceTypeFilter("all");
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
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
                { id: "all", label: "All Micro" },
                { id: "flight", label: "✈️ Flight" },
                { id: "hotel", label: "🏨 Hotel" },
                { id: "train", label: "🚂 Train" },
                { id: "activity", label: "🎯 Activity" },
                { id: "cab", label: "🚗 Transport / Cab" },
                { id: "combo", label: "✨ Combo" },
              ].map((svc) => (
                <button
                  key={svc.id}
                  type="button"
                  onClick={() => {
                    setServiceTypeFilter(svc.id);
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                    serviceTypeFilter === svc.id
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

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 flex-1 max-w-sm">
            <Search size={16} className="text-slate-400" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by ID, PNR, customer, destination..." className="bg-transparent border-none outline-none text-sm w-full" />
          </div>
          <div className="flex flex-wrap items-center gap-2 mt-2 lg:mt-0">
            {/* Sort By */}
            <div className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 border transition-colors ${
              sortBy !== "created-desc"
                ? "bg-cyan-50 border-cyan-300 text-cyan-900"
                : "bg-white border-slate-200 text-slate-700"
            }`}>
              <ArrowUpDown size={13} className={sortBy !== "created-desc" ? "text-cyan-600" : "text-slate-400"} />
              <span className="text-xs font-semibold">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => { setSortBy(e.target.value as "created-desc" | "travel-asc" | "travel-desc"); setPage(1); }}
                className="bg-transparent border-none text-slate-800 text-xs font-semibold focus:outline-none cursor-pointer"
              >
                <option value="travel-asc">Start Date (Soonest First)</option>
                <option value="travel-desc">Start Date (Latest First)</option>
                <option value="created-desc">Recently Created</option>
              </select>
            </div>

            {/* Custom Travel Date Range */}
            <div className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 border transition-colors ${
              upcomingWindow === "custom" && (startFrom || startTo)
                ? "bg-cyan-50 border-cyan-300 text-cyan-900"
                : "bg-white border-slate-200 text-slate-700"
            }`}>
              <Calendar size={13} className={upcomingWindow === "custom" ? "text-cyan-600" : "text-slate-400"} />
              <span className="text-[11px] font-semibold text-slate-500">From</span>
              <input
                type="date"
                value={startFrom}
                onChange={(e) => {
                  setStartFrom(e.target.value);
                  setUpcomingWindow(e.target.value || startTo ? "custom" : "all");
                  if (e.target.value) setSortBy("travel-asc");
                  setPage(1);
                }}
                className="bg-transparent border-none text-xs font-medium text-slate-700 focus:outline-none"
              />
              <span className="text-[11px] font-semibold text-slate-500">To</span>
              <input
                type="date"
                value={startTo}
                onChange={(e) => {
                  setStartTo(e.target.value);
                  setUpcomingWindow(startFrom || e.target.value ? "custom" : "all");
                  if (e.target.value) setSortBy("travel-asc");
                  setPage(1);
                }}
                className="bg-transparent border-none text-xs font-medium text-slate-700 focus:outline-none"
              />
              {(startFrom || startTo) && (
                <button
                  onClick={() => { setStartFrom(""); setStartTo(""); setUpcomingWindow("all"); setPage(1); }}
                  className="text-slate-400 hover:text-slate-600"
                  title="Clear custom date range"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            <button onClick={() => { setHasPendingPayment(!hasPendingPayment); setPage(1); }} className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${hasPendingPayment ? "bg-amber-100 text-amber-700 border-amber-200 border" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
              {hasPendingPayment ? "Clear Unpaid" : "Show Unpaid"}
            </button>
            {isAdmin && (
              <button 
                onClick={() => { setPendingIncentivesOnly(!pendingIncentivesOnly); if(!pendingIncentivesOnly) setStatusFilter("all"); setPage(1); }} 
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${pendingIncentivesOnly ? "bg-indigo-100 text-indigo-700 border-indigo-200 border" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"}`}
              >
                {pendingIncentivesOnly ? "Clear Incentives Filter" : "Pending Incentives"}
              </button>
            )}
            <div className="w-px h-6 bg-slate-200 mx-1"></div>

            {/* Assigned Ops Filter */}
            {isManager && staffList.length > 0 && (
              <div className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 border transition-colors ${
                assignedFilter !== "all"
                  ? "bg-cyan-50 border-cyan-300 text-cyan-900 shadow-2xs"
                  : "bg-white border-slate-200 text-slate-700"
              }`}>
                <User size={13} className={assignedFilter !== "all" ? "text-cyan-600" : "text-slate-400"} />
                <span className="text-xs font-semibold">Ops:</span>
                <select
                  value={assignedFilter}
                  onChange={(e) => { setAssignedFilter(e.target.value); setPage(1); }}
                  className="bg-transparent border-none text-slate-800 text-xs font-semibold focus:outline-none cursor-pointer"
                >
                  <option value="all">All Ops</option>
                  {staffList.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.firstName} {s.lastName}
                    </option>
                  ))}
                </select>
                {assignedFilter !== "all" && (
                  <button onClick={() => { setAssignedFilter("all"); setPage(1); }} className="text-slate-400 hover:text-slate-600">
                    <X size={12} />
                  </button>
                )}
              </div>
            )}

            {/* Salesperson Filter */}
            {isManager && salesStaffList.length > 0 && (
              <div className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 border transition-colors ${
                salespersonFilter !== "all"
                  ? "bg-indigo-50 border-indigo-300 text-indigo-900 shadow-2xs"
                  : "bg-white border-slate-200 text-slate-700"
              }`}>
                <User size={13} className={salespersonFilter !== "all" ? "text-indigo-600" : "text-slate-400"} />
                <span className="text-xs font-semibold">Sale:</span>
                <select
                  value={salespersonFilter}
                  onChange={(e) => { setSalespersonFilter(e.target.value); setPage(1); }}
                  className="bg-transparent border-none text-slate-800 text-xs font-semibold focus:outline-none cursor-pointer"
                >
                  <option value="all">All Sales</option>
                  {salesStaffList.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.firstName} {s.lastName}
                    </option>
                  ))}
                </select>
                {salespersonFilter !== "all" && (
                  <button onClick={() => { setSalespersonFilter("all"); setPage(1); }} className="text-slate-400 hover:text-slate-600">
                    <X size={12} />
                  </button>
                )}
              </div>
            )}

            <Filter size={14} className="text-slate-400" />
            <button
              onClick={() => selectUpcomingWindow("ongoing")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                upcomingWindow === "ongoing"
                  ? "bg-emerald-600 text-white"
                  : "bg-white border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
              }`}
            >
              On Going
            </button>
            {["all", "planning", "booked", "vendor-confirmed", "ready-to-go", "in-progress", "completed"].map((s) => (
              <button
                key={s}
                onClick={() => {
                  setStatusFilter(s);
                  setPendingIncentivesOnly(false);
                  if (s === "all" && upcomingWindow === "ongoing") setUpcomingWindow("all");
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                  statusFilter === s && !pendingIncentivesOnly && !(s === "all" && upcomingWindow === "ongoing")
                    ? "bg-cyan-600 text-white"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {s === "all" ? "All" : s.replace(/-/g, " ")}
              </button>
            ))}
          </div>
        </div>

        {/* Active PNR / On Going Heading Banner */}
        {(hasActivePnrOnly || upcomingWindow === "ongoing") && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-50 via-cyan-50 to-indigo-50 border border-cyan-200">
            <div className="flex items-center gap-2">
              <Plane size={15} className="text-cyan-700" />
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                {upcomingWindow === "ongoing" && hasActivePnrOnly
                  ? "On Going Trips & Active Travel PNRs"
                  : upcomingWindow === "ongoing"
                    ? "On Going Trips — Active Travel Today"
                    : "All PNRs With Active Date of Travel"}
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white text-cyan-800 border border-cyan-200">
                {filtered.length} Operation{filtered.length === 1 ? "" : "s"}
                {filtered.reduce((s, o) => s + (o.pnrs?.filter((p) => p.isActiveTravel).length || 0), 0) > 0
                  ? ` · ${filtered.reduce((s, o) => s + (o.pnrs?.filter((p) => p.isActiveTravel).length || 0), 0)} Active PNR(s)`
                  : ""}
              </span>
            </div>
            <button
              type="button"
              onClick={() => { setUpcomingWindow("all"); setHasActivePnrOnly(false); setPage(1); }}
              className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 underline cursor-pointer"
            >
              Show All Operations
            </button>
          </div>
        )}

        {/* Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider bg-slate-50">
                  <th className="px-5 py-3">Operation</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Destination</th>
                  <th className="px-5 py-3">Travel Date</th>
                  <th className="px-5 py-3">PNR</th>
                  <th className="px-5 py-3">Assignee</th>
                  <th className="px-5 py-3">Billed</th>
                  <th className="px-5 py-3">Received</th>
                  <th className="px-5 py-3">Pending</th>
                  <th className="px-5 py-3">Vendor Cost</th>
                  <th className="px-5 py-3">Profit</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={13} className="px-5 py-12 text-center text-sm text-slate-400">Loading operations...</td></tr>
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={13} className="px-5 py-12 text-center text-sm text-slate-400">No operations found for the selected filters.</td></tr>
                ) : (
                  filtered.map((op) => {
                    const urgency = getDepartureUrgency(op);
                    return (
                    <tr key={op._id} className={`hover:bg-slate-50 ${urgency?.isUrgent ? "bg-amber-50/30" : ""}`}>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-sm font-bold text-cyan-700">{op.operationId}</p>
                          {op.operationCategory === "micro" && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 uppercase">
                              ⚡ MICRO{op.microServiceTypes && op.microServiceTypes.length > 0 ? ` · ${op.microServiceTypes.join("+")}` : ""}
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400">{formatDate(op.createdAt)}</p>
                      </td>
                      <td className="px-5 py-4">
                        {(op.customers && op.customers.length > 1) || op.departureId ? (
                          <>
                            <div className="flex items-center gap-2 mb-0.5">
                              <p className="text-sm font-medium text-slate-700">Group Tour</p>
                              <span className="text-[9px] font-bold text-indigo-700 bg-indigo-100 px-1.5 py-0.5 rounded uppercase border border-indigo-200">Group</span>
                            </div>
                            <p className="text-[10px] text-slate-400 font-bold bg-slate-100 inline-block px-1.5 py-0.5 rounded mt-0.5 border border-slate-200">
                              {op.customers ? op.customers.reduce((sum, c) => sum + (c.pax || 0), 0) : (op.customer?.pax || 0)} Total Pax
                            </p>
                            {op.customers && op.customers.length > 0 && (
                              <p className="text-[9px] text-slate-400 mt-1">{op.customers.length} booking(s)</p>
                            )}
                          </>
                        ) : (
                          <>
                            <p className="text-sm font-medium text-slate-700">
                              {op.customer?.name?.trim() ||
                                op.customers?.[0]?.name?.trim() ||
                                (op.booking?.primaryTraveller?.firstName
                                  ? `${op.booking.primaryTraveller.firstName} ${op.booking.primaryTraveller.lastName || ""}`.trim()
                                  : "") ||
                                (op.booking?.user?.firstName
                                  ? `${op.booking.user.firstName} ${op.booking.user.lastName || ""}`.trim()
                                  : "") ||
                                (op.bookings?.[0]?.primaryTraveller?.firstName
                                  ? `${op.bookings[0].primaryTraveller.firstName} ${op.bookings[0].primaryTraveller.lastName || ""}`.trim()
                                  : "") ||
                                (op.bookings?.[0]?.user?.firstName
                                  ? `${op.bookings[0].user.firstName} ${op.bookings[0].user.lastName || ""}`.trim()
                                  : "") ||
                                op.clientName?.trim() ||
                                "Customer"}
                            </p>
                            <p className="text-[10px] text-slate-400">{op.customers?.[0]?.pax || op.customer?.pax || 0} pax</p>
                          </>
                        )}
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-600">
                        {op.operationCategory === "micro" && op.microMeta?.title ? (
                          <div>
                            <p className="font-medium text-slate-800 line-clamp-2" title={op.microMeta.title}>
                              {op.microMeta.title}
                            </p>
                            {op.destination && op.destination.trim() !== op.microMeta.title.trim() && (
                              <p className="text-[11px] text-slate-400 mt-0.5">{op.destination}</p>
                            )}
                          </div>
                        ) : (
                          op.destination
                        )}
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-500">
                        <div className="whitespace-nowrap">{op.travelDates?.start ? formatDate(op.travelDates.start) : "—"}</div>
                        {urgency && (
                          <span className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${urgency.tone}`}>
                            {urgency.isUrgent && <AlertTriangle size={10} />}
                            {urgency.label}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        {op.pnrs && op.pnrs.length > 0 ? (
                          <div className="flex flex-col gap-1 max-w-[165px]">
                            {op.pnrs.map((p, pi) => (
                              <div
                                key={`${p.pnr}-${pi}`}
                                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[11px] font-mono font-bold w-fit ${
                                  p.isActiveTravel
                                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                    : "bg-slate-50 text-slate-500 border-slate-200"
                                }`}
                                title={[p.airline, p.flightNumber, p.from && p.to ? `${p.from} -> ${p.to}` : "", p.date ? formatDate(p.date) : ""].filter(Boolean).join(" · ")}
                              >
                                <span className="truncate max-w-[95px]">{p.pnr}</span>
                                {p.flightNumber && (
                                  <span className="text-[9px] font-sans font-semibold opacity-75">{p.flightNumber}</span>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-300">—</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-col gap-1">
                          {/* Salesperson */}
                          {(op as any).salesperson ? (
                            <div className="flex items-center gap-1.5">
                              <span className="text-[9px] font-bold text-indigo-400 uppercase">Sale</span>
                              <div className="w-5 h-5 rounded-full bg-indigo-50 flex items-center justify-center text-[9px] font-bold text-indigo-500 border border-indigo-200 uppercase">
                                {(op as any).salesperson.firstName[0]}{(op as any).salesperson.lastName[0]}
                              </div>
                              <span className="text-xs font-medium text-slate-700 whitespace-nowrap">{(op as any).salesperson.firstName} {(op as any).salesperson.lastName}</span>
                            </div>
                          ) : (
                            <span className="text-[9px] text-slate-300 italic">No salesperson</span>
                          )}
                          {/* Ops Person */}
                          {op.assignedTo ? (
                            <div className="flex items-center gap-1.5">
                              <span className="text-[9px] font-bold text-cyan-400 uppercase">Ops</span>
                              <div className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-[9px] font-bold text-slate-500 border border-slate-200 uppercase">
                                {op.assignedTo.firstName[0]}{op.assignedTo.lastName[0]}
                              </div>
                              <span className="text-xs font-medium text-slate-700 whitespace-nowrap">{op.assignedTo.firstName} {op.assignedTo.lastName}</span>
                            </div>
                          ) : (
                            <div className="flex flex-col gap-1 items-start">
                              <span className="text-[10px] font-bold text-orange-600 bg-orange-50 border border-orange-200 px-2 py-0.5 rounded-full">
                                Ops Unassigned
                              </span>
                              {isManager && staffList.length > 0 && (
                                <select
                                  defaultValue=""
                                  onChange={(ev) => quickAssign(op._id, ev.target.value)}
                                  className="text-[10px] border border-slate-200 rounded-lg px-1.5 py-1 bg-white text-slate-600 cursor-pointer focus:outline-none focus:ring-1 focus:ring-cyan-500 max-w-[130px]"
                                >
                                  <option value="">Assign ops...</option>
                                  {staffList.map((s) => (
                                    <option key={s._id} value={s._id}>{s.firstName} {s.lastName}</option>
                                  ))}
                                </select>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-sm font-semibold text-slate-700">{formatCurrency(op.effectiveSelling ?? op.sellingPrice)}</td>
                      <td className="px-5 py-4">
                        {op.totalReceived !== undefined && op.totalReceived > 0 ? (
                          <div className="text-sm font-bold text-emerald-600">{formatCurrency(op.totalReceived)}</div>
                        ) : (
                          <div className="text-sm text-slate-400">—</div>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        {op.pendingPayment !== undefined && op.pendingPayment > 0 ? (
                          <div className="text-sm font-bold text-amber-600">{formatCurrency(op.pendingPayment)}</div>
                        ) : (
                          <div className="text-sm text-emerald-500 font-medium">All Paid</div>
                        )}
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-600">{formatCurrency(op.totalVendorCost)}</td>
                      <td className="px-5 py-4">
                        <div className="text-sm font-bold" style={{ color: op.grossProfit >= 0 ? "#10b981" : "#ef4444" }}>
                          {formatCurrency(op.grossProfit)}
                        </div>
                        <div className="text-[10px] text-slate-400">{op.profitPercentage}% margin</div>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold capitalize ${statusColors[op.status] || "bg-slate-100 text-slate-600"}`}>
                          {op.status.replace(/-/g, " ")}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDownloadOpInvoice(op._id)}
                            disabled={downloadingInvoiceId === op._id}
                            className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-600 hover:text-emerald-700 inline-flex disabled:opacity-50 cursor-pointer"
                            title="Download Tax Invoice PDF"
                          >
                            {downloadingInvoiceId === op._id ? <Loader2 size={15} className="animate-spin" /> : <Receipt size={15} />}
                          </button>
                          <Link href={`/operations/${op._id}`} className="p-1.5 rounded-lg hover:bg-cyan-50 text-slate-400 hover:text-cyan-600 inline-flex" title="View Operation">
                            <Eye size={16} />
                          </Link>
                          {isAdmin && (
                            <button onClick={() => confirmDelete(op._id)} className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600" title="Delete Operation">
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          {totalOps > 0 && (
            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between text-xs text-slate-500">
              <span>Showing {filtered.length} of {totalOps} operation{totalOps === 1 ? "" : "s"}</span>
              {totalPages > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold disabled:opacity-40 flex items-center gap-1 hover:bg-slate-50"
                  >
                    <ChevronLeft size={13} /> Prev
                  </button>
                  <span className="font-semibold text-slate-700">Page {page} of {totalPages}</span>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page >= totalPages}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold disabled:opacity-40 flex items-center gap-1 hover:bg-slate-50"
                  >
                    Next <ChevronRight size={13} />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </RoleGuard>
  );
}
