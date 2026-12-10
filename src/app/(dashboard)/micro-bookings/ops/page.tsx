"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  Filter,
  Eye,
  AlertTriangle,
  X,
  User,
  Calendar,
  Bell,
  ArrowUpDown,
  Plus,
  Receipt,
  FileText,
  Tag,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { MicroTestingBanner } from "@/components/micro-bookings/MicroTestingBanner";
import { MicroVoucherModal, ServiceIcon } from "@/components/micro-bookings/MicroVoucherModal";
import {
  MICRO_SALES_STAFF,
  MicroBookingRecord,
  MicroServiceType,
  SERVICE_CONFIG,
  computeMicroFinancials,
  getServicesList,
  getTravellersList,
  loadPreviewMicroBookings,
  resetPreviewMicroBookings,
  savePreviewMicroBookings,
} from "@/components/micro-bookings/mockData";

const IST_OFFSET_MS = 330 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function toIstDayMs(dateInput: string | Date): number | null {
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return null;
  const shifted = new Date(d.getTime() + IST_OFFSET_MS);
  return Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate());
}

function getMicroDepartureUrgency(
  b: MicroBookingRecord
): { label: string; tone: string; isUrgent: boolean; diffDays: number } | null {
  if (!b.serviceDate || b.status === "completed") return null;
  const startDay = toIstDayMs(b.serviceDate);
  const todayDay = toIstDayMs(new Date());
  if (startDay === null || todayDay === null) return null;

  const diffDays = Math.round((startDay - todayDay) / DAY_MS);
  if (diffDays === 0) {
    return { label: "Departing Today", tone: "bg-red-100 text-red-700 border-red-200", isUrgent: true, diffDays };
  }
  if (diffDays === 1) {
    return { label: "Tomorrow", tone: "bg-red-50 text-red-700 border-red-200", isUrgent: true, diffDays };
  }
  if (diffDays >= 2 && diffDays <= 7) {
    return { label: `In ${diffDays}d • Urgent`, tone: "bg-amber-100 text-amber-800 border-amber-300", isUrgent: true, diffDays };
  }
  if (diffDays >= 8 && diffDays <= 15) {
    return { label: `In ${diffDays} days`, tone: "bg-cyan-50 text-cyan-700 border-cyan-200", isUrgent: false, diffDays };
  }
  if (diffDays >= 16 && diffDays <= 30) {
    return { label: `In ${diffDays} days`, tone: "bg-slate-100 text-slate-700 border-slate-200", isUrgent: false, diffDays };
  }
  if (diffDays < 0) {
    return { label: "Past Start Date", tone: "bg-slate-100 text-slate-500 border-slate-200", isUrgent: false, diffDays };
  }
  return { label: `In ${diffDays} days`, tone: "bg-slate-100 text-slate-600 border-slate-200", isUrgent: false, diffDays };
}

const statusColors: Record<string, string> = {
  quote: "bg-indigo-100 text-indigo-700",
  draft: "bg-blue-100 text-blue-700",
  confirmed: "bg-cyan-100 text-cyan-700",
  "voucher-issued": "bg-teal-100 text-teal-700",
  "in-progress": "bg-amber-100 text-amber-700",
  completed: "bg-emerald-100 text-emerald-700",
};

function getInitials(name?: string): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return parts.length > 1
    ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    : parts[0].slice(0, 2).toUpperCase();
}

export default function MicroOpsPage() {
  const [bookings, setBookings] = useState<MicroBookingRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [verticalFilter, setVerticalFilter] = useState<"all" | MicroServiceType>("all");
  const [hasPendingPayment, setHasPendingPayment] = useState(false);
  const [financePendingOnly, setFinancePendingOnly] = useState(false);
  const [assignedFilter, setAssignedFilter] = useState("all");
  const [salespersonFilter, setSalespersonFilter] = useState("all");
  const [upcomingWindow, setUpcomingWindow] = useState<"all" | "7" | "15" | "30" | "upcoming" | "custom">("all");
  const [sortBy, setSortBy] = useState<"created-desc" | "travel-asc" | "travel-desc">("created-desc");
  const [startFrom, setStartFrom] = useState("");
  const [startTo, setStartTo] = useState("");
  const [search, setSearch] = useState("");
  const [modalTarget, setModalTarget] = useState<{ booking: MicroBookingRecord; mode: "voucher" | "invoice" | "quote" } | null>(null);

  useEffect(() => {
    setBookings(loadPreviewMicroBookings());
  }, []);

  function selectUpcomingWindow(next: "all" | "7" | "15" | "30" | "upcoming") {
    const resolved = upcomingWindow === next && next !== "all" ? "all" : next;
    setUpcomingWindow(resolved);
    setStartFrom("");
    setStartTo("");
    if (resolved !== "all") {
      setSortBy("travel-asc");
    }
  }

  function quickAssignOps(bookingId: string, staffName: string) {
    const next = bookings.map((b) => (b.id === bookingId ? { ...b, opsAssignee: staffName } : b));
    setBookings(next);
    savePreviewMicroBookings(next);
  }

  // Alert counts matching Main Operations
  const alertCounts = useMemo(() => {
    const todayDay = toIstDayMs(new Date()) || 0;
    let next2Days = 0;
    let next7Days = 0;
    let next15Days = 0;
    let next30Days = 0;
    let allUpcoming = 0;

    bookings.forEach((b) => {
      if (b.status === "completed") return;
      const dDay = toIstDayMs(b.serviceDate);
      if (dDay === null) return;
      const diff = Math.round((dDay - todayDay) / DAY_MS);
      if (diff >= 0) {
        allUpcoming += 1;
        if (diff <= 2) next2Days += 1;
        if (diff <= 7) next7Days += 1;
        if (diff <= 15) next15Days += 1;
        if (diff <= 30) next30Days += 1;
      }
    });

    return { next2Days, next7Days, next15Days, next30Days, allUpcoming };
  }, [bookings]);

  const opsStaffNames = useMemo(
    () => Array.from(new Set([...MICRO_SALES_STAFF.map((s) => s.name), ...bookings.map((b) => b.opsAssignee).filter(Boolean)])),
    [bookings]
  );

  const salesStaffNames = useMemo(
    () => Array.from(new Set([...MICRO_SALES_STAFF.map((s) => s.name), ...bookings.map((b) => b.salesperson).filter(Boolean)])),
    [bookings]
  );

  const filtered = useMemo(() => {
    const todayDay = toIstDayMs(new Date()) || 0;
    const list = bookings.filter((b) => {
      const fin = computeMicroFinancials(b);
      const services = getServicesList(b);

      if (verticalFilter !== "all" && !services.some((s) => s.serviceType === verticalFilter)) return false;
      if (statusFilter !== "all" && b.status !== statusFilter) return false;
      if (hasPendingPayment && fin.pending <= 0) return false;
      if (financePendingOnly && !fin.hasPendingApproval) return false;
      if (assignedFilter !== "all" && b.opsAssignee !== assignedFilter) return false;
      if (salespersonFilter !== "all" && b.salesperson !== salespersonFilter) return false;

      if (upcomingWindow !== "all") {
        const sDay = toIstDayMs(b.serviceDate);
        if (sDay === null) return false;
        const diff = Math.round((sDay - todayDay) / DAY_MS);
        if (upcomingWindow === "7" && (diff < 0 || diff > 7)) return false;
        if (upcomingWindow === "15" && (diff < 0 || diff > 15)) return false;
        if (upcomingWindow === "30" && (diff < 0 || diff > 30)) return false;
        if (upcomingWindow === "upcoming" && diff < 0) return false;
        if (upcomingWindow === "custom") {
          const dStr = b.serviceDate.slice(0, 10);
          if (startFrom && dStr < startFrom) return false;
          if (startTo && dStr > startTo) return false;
        }
      }

      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${b.id} ${b.title} ${b.guestName} ${b.vendorName} ${fin.primaryRef}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "travel-asc") return new Date(a.serviceDate).getTime() - new Date(b.serviceDate).getTime();
      if (sortBy === "travel-desc") return new Date(b.serviceDate).getTime() - new Date(a.serviceDate).getTime();
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [
    bookings,
    verticalFilter,
    statusFilter,
    hasPendingPayment,
    financePendingOnly,
    assignedFilter,
    salespersonFilter,
    upcomingWindow,
    startFrom,
    startTo,
    search,
    sortBy,
  ]);

  const pendingApprovalsCount = bookings.filter((b) => computeMicroFinancials(b).hasPendingApproval).length;

  return (
    <div className="space-y-6">
      <MicroTestingBanner
        onResetPreview={() => {
          setBookings(resetPreviewMicroBookings());
        }}
      />

      {/* Exact /operations Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold text-slate-800">Operations</h1>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300 uppercase tracking-wider">
              MICRO BOOKINGS · TEST
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Post-sales trip management — flights, hotels, vendors, payments (uniform Main Ops UI mirror)
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/operations/vendors"
            className="flex items-center gap-2 px-3 py-2 bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-200"
          >
            Vendors
          </Link>
          <button
            type="button"
            onClick={() => setFinancePendingOnly((p) => !p)}
            className={`flex items-center gap-2 px-3 py-2 border rounded-lg text-xs font-semibold cursor-pointer ${
              financePendingOnly
                ? "bg-amber-100 border-amber-300 text-amber-900"
                : "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
            }`}
          >
            <AlertTriangle size={14} /> Finance ({pendingApprovalsCount})
          </button>
          <Link
            href="/operations/salesperson"
            className="flex items-center gap-2 px-3 py-2 bg-amber-50 border border-amber-200 text-amber-700 rounded-lg text-xs font-semibold hover:bg-amber-100"
          >
            Performance
          </Link>
          <Link
            href="/micro-bookings/new"
            className="flex items-center gap-1.5 px-3 py-2 bg-cyan-600 text-white rounded-lg text-xs font-semibold hover:bg-cyan-700"
          >
            <Plus size={14} /> New Micro Op
          </Link>
        </div>
      </div>

      {/* Upcoming Departures Alert Bar (Matches Main /operations/page.tsx verbatim) */}
      {(alertCounts.allUpcoming > 0 || upcomingWindow !== "all") && (
        <div
          className={`rounded-xl border p-3.5 flex flex-wrap items-center justify-between gap-3 ${
            alertCounts.next7Days > 0
              ? "bg-amber-50/70 border-amber-200"
              : "bg-cyan-50/60 border-cyan-200"
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                alertCounts.next7Days > 0 ? "bg-amber-100 text-amber-700" : "bg-cyan-100 text-cyan-700"
              }`}
            >
              <Bell size={16} />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800 flex items-center gap-2 flex-wrap">
                <span>Upcoming Tour Alerts (Micro Services)</span>
                {alertCounts.next2Days > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700 border border-red-200">
                    {alertCounts.next2Days} Starting in 48h
                  </span>
                )}
              </p>
              <p className="text-[11px] text-slate-600">
                {alertCounts.next7Days > 0
                  ? `${alertCounts.next7Days} active micro booking${alertCounts.next7Days > 1 ? "s" : ""} departing within 7 days — verify PNRs, vouchers & vendors.`
                  : `${alertCounts.allUpcoming} upcoming active micro booking${alertCounts.allUpcoming > 1 ? "s" : ""} scheduled.`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: "7", label: "Next 7 Days", count: alertCounts.next7Days, urgent: true },
                { key: "15", label: "Next 15 Days", count: alertCounts.next15Days, urgent: false },
                { key: "30", label: "Next 30 Days", count: alertCounts.next30Days, urgent: false },
                { key: "upcoming", label: "All Upcoming", count: alertCounts.allUpcoming, urgent: false },
              ] as const
            ).map((item) => {
              const isActive = upcomingWindow === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => selectUpcomingWindow(item.key)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 border cursor-pointer ${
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
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                      isActive
                        ? "bg-white/20 text-white"
                        : item.urgent && item.count > 0
                        ? "bg-amber-100 text-amber-800"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {item.count}
                  </span>
                </button>
              );
            })}
            {upcomingWindow !== "all" && (
              <button
                type="button"
                onClick={() => selectUpcomingWindow("all")}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 flex items-center gap-1 cursor-pointer"
              >
                <X size={12} /> Clear Window
              </button>
            )}
          </div>
        </div>
      )}

      {/* Filters Row matching Main /operations/page.tsx */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 flex-1 min-w-[220px] max-w-sm">
          <Search size={16} className="text-slate-400 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ID, customer, destination..."
            className="bg-transparent border-none outline-none text-sm w-full"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Sort By */}
          <div
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 border transition-colors ${
              sortBy !== "created-desc"
                ? "bg-cyan-50 border-cyan-300 text-cyan-900"
                : "bg-white border-slate-200 text-slate-700"
            }`}
          >
            <ArrowUpDown size={13} className={sortBy !== "created-desc" ? "text-cyan-600" : "text-slate-400"} />
            <span className="text-xs font-semibold">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent border-none text-slate-800 text-xs font-semibold focus:outline-none cursor-pointer"
            >
              <option value="travel-asc">Start Date (Soonest First)</option>
              <option value="travel-desc">Start Date (Latest First)</option>
              <option value="created-desc">Recently Created</option>
            </select>
          </div>

          {/* Custom Date Range */}
          <div
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 border transition-colors ${
              upcomingWindow === "custom" && (startFrom || startTo)
                ? "bg-cyan-50 border-cyan-300 text-cyan-900"
                : "bg-white border-slate-200 text-slate-700"
            }`}
          >
            <Calendar size={13} className="text-slate-400" />
            <span className="text-[11px] font-semibold text-slate-500">From</span>
            <input
              type="date"
              value={startFrom}
              onChange={(e) => {
                setStartFrom(e.target.value);
                setUpcomingWindow(e.target.value || startTo ? "custom" : "all");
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
              }}
              className="bg-transparent border-none text-xs font-medium text-slate-700 focus:outline-none"
            />
            {(startFrom || startTo) && (
              <button
                type="button"
                onClick={() => {
                  setStartFrom("");
                  setStartTo("");
                  setUpcomingWindow("all");
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={12} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setHasPendingPayment(!hasPendingPayment)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              hasPendingPayment
                ? "bg-amber-100 text-amber-700 border-amber-200 border"
                : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {hasPendingPayment ? "Clear Unpaid" : "Show Unpaid"}
          </button>

          <div className="w-px h-6 bg-slate-200 mx-1 hidden sm:block" />

          {/* Ops Assignee Filter */}
          <div
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 border transition-colors ${
              assignedFilter !== "all"
                ? "bg-cyan-50 border-cyan-300 text-cyan-900"
                : "bg-white border-slate-200 text-slate-700"
            }`}
          >
            <User size={13} className="text-slate-400" />
            <span className="text-xs font-semibold">Ops:</span>
            <select
              value={assignedFilter}
              onChange={(e) => setAssignedFilter(e.target.value)}
              className="bg-transparent border-none text-slate-800 text-xs font-semibold focus:outline-none cursor-pointer"
            >
              <option value="all">All Ops</option>
              {opsStaffNames.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          {/* Salesperson Filter */}
          <div
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 border transition-colors ${
              salespersonFilter !== "all"
                ? "bg-indigo-50 border-indigo-300 text-indigo-900"
                : "bg-white border-slate-200 text-slate-700"
            }`}
          >
            <User size={13} className="text-slate-400" />
            <span className="text-xs font-semibold">Sale:</span>
            <select
              value={salespersonFilter}
              onChange={(e) => setSalespersonFilter(e.target.value)}
              className="bg-transparent border-none text-slate-800 text-xs font-semibold focus:outline-none cursor-pointer"
            >
              <option value="all">All Sales</option>
              {salesStaffNames.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          {/* Micro Vertical Filter */}
          <div className="flex items-center gap-1.5 rounded-lg px-2.5 py-1 border bg-amber-50 border-amber-200 text-amber-900">
            <span className="text-xs font-bold">Vertical:</span>
            <select
              value={verticalFilter}
              onChange={(e) => setVerticalFilter(e.target.value as "all" | MicroServiceType)}
              className="bg-transparent border-none text-amber-950 text-xs font-semibold focus:outline-none cursor-pointer"
            >
              <option value="all">All Micro Services</option>
              {(["flight", "train", "hotel", "activity", "cab"] as const).map((vf) => (
                <option key={vf} value={vf}>
                  {SERVICE_CONFIG[vf].shortLabel}
                </option>
              ))}
            </select>
          </div>

          <Filter size={14} className="text-slate-400" />
          {["all", "quote", "draft", "confirmed", "voucher-issued", "in-progress", "completed"].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                statusFilter === s
                  ? "bg-cyan-600 text-white"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {s === "all" ? "All" : s.replace("-", " ")}
            </button>
          ))}
        </div>
      </div>

      {/* Exact 12-Column Operations Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider bg-slate-50">
                <th className="px-5 py-3">Operation</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Destination</th>
                <th className="px-5 py-3">Travel Date</th>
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
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={12} className="px-5 py-12 text-center text-sm text-slate-400">
                    No operations found for the selected filters.
                  </td>
                </tr>
              ) : (
                filtered.map((b) => {
                  const services = getServicesList(b);
                  const travellers = getTravellersList(b);
                  const fin = computeMicroFinancials(b);
                  const urgency = getMicroDepartureUrgency(b);

                  return (
                    <tr key={b.id} className={`hover:bg-slate-50 ${urgency?.isUrgent ? "bg-amber-50/30" : ""}`}>
                      {/* Operation Column with MICRO BOOKING flag */}
                      <td className="px-5 py-4">
                        <Link
                          href={`/micro-bookings/ops/${b.id}`}
                          className="text-sm font-bold text-cyan-700 hover:underline whitespace-nowrap"
                        >
                          {b.id}
                        </Link>
                        <div className="flex flex-wrap items-center gap-1 mt-1">
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-300">
                            <Tag size={8} /> MICRO BOOKING
                          </span>
                          {fin.uniqueServiceTypes.map((st) => {
                            const sCfg = SERVICE_CONFIG[st];
                            return (
                              <span
                                key={st}
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-semibold border ${sCfg.badgeClass}`}
                              >
                                <ServiceIcon type={st} size={9} />
                                {sCfg.shortLabel}
                              </span>
                            );
                          })}
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5">{formatDate(b.createdAt)}</p>
                      </td>

                      {/* Customer */}
                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-slate-700 whitespace-nowrap">{b.guestName}</p>
                        <p className="text-[10px] text-slate-400">{travellers.length} pax</p>
                      </td>

                      {/* Destination / Title */}
                      <td className="px-5 py-4">
                        <p className="text-sm text-slate-700 font-medium max-w-[220px] truncate" title={b.title}>
                          {b.title}
                        </p>
                        <p className="text-[10px] text-slate-400 truncate max-w-[220px]">
                          {fin.uniqueVendors.join(", ")}
                        </p>
                      </td>

                      {/* Travel Date + Departure Urgency Pill */}
                      <td className="px-5 py-4 text-sm text-slate-500">
                        <div className="whitespace-nowrap">
                          {b.serviceDate ? formatDate(b.serviceDate) : "—"}
                        </div>
                        {urgency && (
                          <span
                            className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${urgency.tone}`}
                          >
                            {urgency.isUrgent && <AlertTriangle size={10} />}
                            {urgency.label}
                          </span>
                        )}
                      </td>

                      {/* Assignee (Exact Sale + Ops Initials Badges matching /operations) */}
                      <td className="px-5 py-4">
                        <div className="flex flex-col gap-1">
                          {b.salesperson ? (
                            <div className="flex items-center gap-1.5">
                              <span className="text-[9px] font-bold text-indigo-400 uppercase">Sale</span>
                              <div className="w-5 h-5 rounded-full bg-indigo-50 flex items-center justify-center text-[9px] font-bold text-indigo-500 border border-indigo-200 uppercase">
                                {getInitials(b.salesperson)}
                              </div>
                              <span className="text-xs font-medium text-slate-700 whitespace-nowrap">
                                {b.salesperson}
                              </span>
                            </div>
                          ) : (
                            <span className="text-[9px] text-slate-300 italic">No salesperson</span>
                          )}

                          {b.opsAssignee ? (
                            <div className="flex items-center gap-1.5">
                              <span className="text-[9px] font-bold text-cyan-400 uppercase">Ops</span>
                              <div className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-[9px] font-bold text-slate-500 border border-slate-200 uppercase">
                                {getInitials(b.opsAssignee)}
                              </div>
                              <span className="text-xs font-medium text-slate-700 whitespace-nowrap">
                                {b.opsAssignee}
                              </span>
                            </div>
                          ) : (
                            <select
                              defaultValue=""
                              onChange={(ev) => {
                                if (ev.target.value) quickAssignOps(b.id, ev.target.value);
                              }}
                              className="text-[10px] border border-slate-200 rounded-lg px-1.5 py-1 bg-white text-slate-600"
                            >
                              <option value="">Assign ops...</option>
                              {opsStaffNames.map((n) => (
                                <option key={n} value={n}>
                                  {n}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      </td>

                      {/* Billed */}
                      <td className="px-5 py-4 text-sm font-semibold text-slate-700 whitespace-nowrap">
                        {formatCurrency(fin.sellingTotal)}
                      </td>

                      {/* Received */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        {fin.paid > 0 ? (
                          <div className="text-sm font-bold text-emerald-600">{formatCurrency(fin.paid)}</div>
                        ) : (
                          <div className="text-sm text-slate-400">—</div>
                        )}
                      </td>

                      {/* Pending */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        {fin.pending > 0 ? (
                          <div className="text-sm font-bold text-amber-600">{formatCurrency(fin.pending)}</div>
                        ) : (
                          <div className="text-sm text-emerald-500 font-medium">All Paid</div>
                        )}
                      </td>

                      {/* Vendor Cost */}
                      <td className="px-5 py-4 text-sm text-slate-600 whitespace-nowrap">
                        {formatCurrency(fin.vendorCostTotal)}
                      </td>

                      {/* Profit */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div
                          className="text-sm font-bold"
                          style={{ color: fin.profit >= 0 ? "#10b981" : "#ef4444" }}
                        >
                          {formatCurrency(fin.profit)}
                        </div>
                        <div className="text-[10px] text-slate-400">{fin.profitMargin}% margin</div>
                      </td>

                      {/* Status */}
                      <td className="px-5 py-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold capitalize whitespace-nowrap ${
                            statusColors[b.status] || "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {b.status.replace("-", " ")}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1.5">
                          <Link
                            href={`/micro-bookings/ops/${b.id}`}
                            className="p-1.5 rounded-lg hover:bg-cyan-50 text-slate-400 hover:text-cyan-600 inline-flex"
                            title="Open Micro Operation"
                          >
                            <Eye size={16} />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setModalTarget({ booking: b, mode: "invoice" })}
                            className="p-1.5 rounded-lg hover:bg-emerald-50 text-slate-400 hover:text-emerald-700 inline-flex cursor-pointer"
                            title="Tax Invoice Preview"
                          >
                            <Receipt size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setModalTarget({ booking: b, mode: "voucher" })}
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 inline-flex cursor-pointer"
                            title="Voucher Preview"
                          >
                            <FileText size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing {filtered.length} of {bookings.length} micro operation{bookings.length === 1 ? "" : "s"}
          </span>
          <span className="text-[11px] text-slate-400">
            Planned merge into Main Post-Sales (`/operations`) with Service Vertical filter
          </span>
        </div>
      </div>

      {modalTarget && (
        <MicroVoucherModal
          booking={modalTarget.booking}
          initialMode={modalTarget.mode}
          onClose={() => setModalTarget(null)}
        />
      )}
    </div>
  );
}
