"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  LayoutGrid,
  List,
  Phone,
  Users,
  Calendar,
  MapPin,
  Search,
  IndianRupee,
  ArrowLeft,
  GripVertical,
  Check,
} from "lucide-react";
import { MicroTestingBanner } from "@/components/micro-bookings/MicroTestingBanner";
import {
  INITIAL_MICRO_ENQUIRIES,
  MICRO_SALES_STAFF,
  MicroEnquiryRecord,
  MicroEnquiryStatus,
  MicroServiceType,
  loadPreviewMicroEnquiries,
  resetPreviewMicroEnquiries,
  savePreviewMicroEnquiries,
} from "@/components/micro-bookings/mockData";
import {
  MICRO_CHANNEL_ICONS,
  MICRO_SERVICE_BADGE,
  formatMicroDate,
  getMicroTotalPax,
} from "@/components/micro-bookings/microCrmConstants";

const COLUMNS: {
  id: MicroEnquiryStatus;
  label: string;
  color: string;
  bg: string;
  dot: string;
}[] = [
  { id: "new", label: "New", color: "border-blue-400", bg: "bg-blue-50/70", dot: "bg-blue-500" },
  { id: "assigned", label: "Assigned", color: "border-indigo-400", bg: "bg-indigo-50/70", dot: "bg-indigo-500" },
  { id: "in-progress", label: "In Progress", color: "border-cyan-400", bg: "bg-cyan-50/70", dot: "bg-cyan-500" },
  { id: "follow-up", label: "Follow-Up", color: "border-amber-400", bg: "bg-amber-50/70", dot: "bg-amber-500" },
  { id: "dnp", label: "DNP", color: "border-red-400", bg: "bg-red-50/70", dot: "bg-red-500" },
  { id: "negotiation", label: "Negotiation", color: "border-purple-400", bg: "bg-purple-50/70", dot: "bg-purple-500" },
  { id: "converted", label: "Converted", color: "border-emerald-400", bg: "bg-emerald-50/70", dot: "bg-emerald-500" },
];

const PRIORITY_DOTS: Record<string, string> = {
  low: "bg-slate-400",
  medium: "bg-blue-500",
  high: "bg-amber-500",
  urgent: "bg-red-500",
};

function mapStatusToColumn(status: string): MicroEnquiryStatus {
  if (status === "ytc") return "new";
  if (status === "whatsapp-sent" || status === "callback-scheduled" || status === "responded") return "follow-up";
  if (status === "busy") return "dnp";
  const match = COLUMNS.find((c) => c.id === status);
  return match ? match.id : "new";
}

export default function MicroEnquiriesPipelinePage() {
  const [enquiries, setEnquiries] = useState<MicroEnquiryRecord[]>(INITIAL_MICRO_ENQUIRIES);
  const [viewMode, setViewMode] = useState<"board" | "matrix">("board");
  const [search, setSearch] = useState("");
  const [staffFilter, setStaffFilter] = useState("all");
  const [verticalFilter, setVerticalFilter] = useState<"all" | MicroServiceType>("all");
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    setEnquiries(loadPreviewMicroEnquiries());
  }, []);

  const flashToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  const handleReset = () => {
    setEnquiries(resetPreviewMicroEnquiries());
    flashToast("Sample Micro Pipeline restored");
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((e) => {
      if (e.status === "closed") return false;
      if (staffFilter === "unassigned" && e.assignedTo) return false;
      if (staffFilter !== "all" && staffFilter !== "unassigned" && e.assignedTo !== staffFilter) return false;
      if (verticalFilter !== "all" && e.serviceType !== verticalFilter) return false;
      if (q) {
        const hay = `${e.id} ${e.customerName} ${e.sectorOrDestination} ${e.requirementTitle} ${e.phone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enquiries, search, staffFilter, verticalFilter]);

  const moveLeadToStage = (leadId: string, nextStatus: MicroEnquiryStatus) => {
    const targetCol = COLUMNS.find((c) => c.id === nextStatus);
    const nowIso = new Date().toISOString();
    const next = enquiries.map((e) => {
      if (e.id !== leadId || mapStatusToColumn(e.status) === nextStatus) return e;
      return {
        ...e,
        status: nextStatus,
        timelineEvents: [
          {
            id: `tl-${Date.now()}`,
            type: "status_change" as const,
            title: `Pipeline moved to ${targetCol?.label || nextStatus}`,
            date: nowIso,
            by: "Sales Desk",
          },
          ...(e.timelineEvents || []),
        ],
      };
    });
    setEnquiries(next);
    savePreviewMicroEnquiries(next);
    flashToast(`Moved ${leadId} to ${targetCol?.label || nextStatus}`);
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

      {/* Header matching /enquiries/pipeline */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/micro-bookings/enquiries"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold shadow-xs"
          >
            <ArrowLeft size={13} /> List View
          </Link>
          <h1 className="text-lg font-bold text-slate-800">Sales Pipeline (Micro Bookings)</h1>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200 uppercase">
            TEST · Drag & Drop Mirror
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
            <Search size={13} className="text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter pipeline..."
              className="text-xs outline-none w-36"
            />
          </div>

          <select
            value={staffFilter}
            onChange={(e) => setStaffFilter(e.target.value)}
            className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
          >
            <option value="all">All Sales Team</option>
            <option value="unassigned">Unassigned Only</option>
            {MICRO_SALES_STAFF.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={verticalFilter}
            onChange={(e) => setVerticalFilter(e.target.value as "all" | MicroServiceType)}
            className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
          >
            <option value="all">All Verticals</option>
            {(Object.keys(MICRO_SERVICE_BADGE) as MicroServiceType[]).map((svc) => (
              <option key={svc} value={svc}>
                {MICRO_SERVICE_BADGE[svc].emoji} {MICRO_SERVICE_BADGE[svc].label}
              </option>
            ))}
          </select>

          <div className="flex bg-slate-100 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode("board")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                viewMode === "board" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
              }`}
            >
              <LayoutGrid size={12} /> Board
            </button>
            <button
              type="button"
              onClick={() => setViewMode("matrix")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                viewMode === "matrix" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
              }`}
            >
              <List size={12} /> Staff Matrix
            </button>
          </div>
        </div>
      </div>

      {/* Kanban Board View */}
      {viewMode === "board" ? (
        <div className="flex gap-3.5 overflow-x-auto pb-4 items-start">
          {COLUMNS.map((col) => {
            const colLeads = filtered.filter((e) => mapStatusToColumn(e.status) === col.id);
            const totalVal = colLeads.reduce((acc, e) => acc + (e.budget || 0), 0);
            const isOver = dragOverCol === col.id;

            return (
              <div
                key={col.id}
                onDragOver={(ev) => {
                  ev.preventDefault();
                  if (dragOverCol !== col.id) setDragOverCol(col.id);
                }}
                onDragLeave={() => setDragOverCol(null)}
                onDrop={(ev) => {
                  ev.preventDefault();
                  setDragOverCol(null);
                  if (draggedId) {
                    moveLeadToStage(draggedId, col.id);
                    setDraggedId(null);
                  }
                }}
                className={`w-72 shrink-0 flex flex-col rounded-2xl border-2 transition-colors min-h-[420px] ${
                  isOver ? `${col.color} ${col.bg}` : "border-slate-200/80 bg-slate-50/70"
                }`}
              >
                {/* Column Header */}
                <div className={`px-3.5 py-3 rounded-t-2xl border-b border-slate-200/70 ${col.bg}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${col.dot}`} />
                      <span className="text-xs font-bold text-slate-800">{col.label}</span>
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-white/90 text-slate-700 border border-slate-200/80">
                        {colLeads.length}
                      </span>
                    </div>
                    {totalVal > 0 && (
                      <span className="text-[11px] font-semibold text-slate-600 flex items-center">
                        <IndianRupee size={10} />
                        {totalVal.toLocaleString("en-IN")}
                      </span>
                    )}
                  </div>
                </div>

                {/* Cards */}
                <div className="p-2.5 space-y-2.5 flex-1">
                  {colLeads.length === 0 ? (
                    <div className="text-center py-10 text-[11px] text-slate-400 italic">
                      Drop lead here
                    </div>
                  ) : (
                    colLeads.map((e) => {
                      const svc = MICRO_SERVICE_BADGE[e.serviceType] || MICRO_SERVICE_BADGE.flight;
                      const pax = getMicroTotalPax(e);
                      return (
                        <div
                          key={e.id}
                          draggable
                          onDragStart={() => setDraggedId(e.id)}
                          onDragEnd={() => {
                            setDraggedId(null);
                            setDragOverCol(null);
                          }}
                          className={`bg-white rounded-xl border border-slate-200 p-3 shadow-xs hover:shadow-md hover:border-cyan-300 transition-all cursor-grab active:cursor-grabbing ${
                            draggedId === e.id ? "opacity-50" : ""
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5 mb-1.5">
                            <span className="text-[10px] font-mono font-bold text-cyan-700 bg-cyan-50 px-1.5 py-0.5 rounded">
                              {e.enquiryNumber || e.id}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`w-2 h-2 rounded-full ${PRIORITY_DOTS[e.priority] || "bg-blue-500"}`}
                                title={`Priority: ${e.priority}`}
                              />
                              <GripVertical size={12} className="text-slate-300" />
                            </div>
                          </div>

                          <Link
                            href={`/micro-bookings/enquiries/${e.id}`}
                            className="text-xs font-bold text-slate-900 hover:text-cyan-700 block truncate mb-1"
                          >
                            {e.customerName}
                          </Link>

                          <div className="flex flex-wrap items-center gap-1 mb-1.5">
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-300">
                              MICRO BOOKING
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border ${svc.pillClass}`}
                            >
                              {svc.emoji} {svc.label}
                            </span>
                            {(e.dnpCount || 0) > 0 && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-700">
                                DNP ×{e.dnpCount}
                              </span>
                            )}
                          </div>

                          <p className="text-[11px] text-slate-600 line-clamp-2 mb-2">{e.requirementTitle}</p>

                          <div className="space-y-1 text-[10px] text-slate-500">
                            <div className="flex items-center gap-1 truncate">
                              <MapPin size={10} className="text-cyan-600 shrink-0" />
                              <span className="truncate">{e.sectorOrDestination}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1">
                                <Users size={10} /> {pax} Pax
                              </span>
                              {e.budget ? (
                                <span className="font-semibold text-slate-700">
                                  ₹{e.budget.toLocaleString("en-IN")}
                                </span>
                              ) : null}
                            </div>
                            {e.followUpDate && (
                              <div className="flex items-center gap-1 text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded">
                                <Calendar size={10} />
                                <span>Follow-up {formatMicroDate(e.followUpDate)}</span>
                              </div>
                            )}
                          </div>

                          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                            <span>{MICRO_CHANNEL_ICONS[e.channel]?.split(" ")[0]} {e.channel}</span>
                            <span className={e.assignedTo ? "text-slate-600 font-medium" : "text-amber-600 font-semibold"}>
                              {e.assignedTo || "Unassigned"}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Staff Matrix View */
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="py-3 px-4 font-bold sticky left-0 bg-slate-50 z-10 min-w-[160px]">
                  Salesperson
                </th>
                {COLUMNS.map((c) => (
                  <th key={c.id} className="py-3 px-3 font-bold min-w-[140px]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${c.dot}`} />
                      {c.label}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[{ id: "unassigned", name: "Unassigned" }, ...MICRO_SALES_STAFF].map((member) => {
                const isUnassigned = member.id === "unassigned";
                return (
                  <tr key={member.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-bold text-slate-800 sticky left-0 bg-white border-r border-slate-100">
                      {member.name}
                    </td>
                    {COLUMNS.map((c) => {
                      const matches = filtered.filter(
                        (e) =>
                          mapStatusToColumn(e.status) === c.id &&
                          (isUnassigned ? !e.assignedTo : e.assignedTo === member.name)
                      );
                      return (
                        <td key={c.id} className="py-2.5 px-3 align-top">
                          {matches.length === 0 ? (
                            <span className="text-slate-300">—</span>
                          ) : (
                            <div className="space-y-1.5">
                              {matches.map((m) => (
                                <Link
                                  key={m.id}
                                  href={`/micro-bookings/enquiries/${m.id}`}
                                  className="block p-1.5 rounded-lg bg-slate-50 hover:bg-cyan-50 border border-slate-200 hover:border-cyan-200 transition-colors"
                                >
                                  <div className="font-mono text-[10px] font-bold text-cyan-700">{m.id}</div>
                                  <div className="font-semibold text-slate-800 truncate">{m.customerName}</div>
                                  <div className="text-[10px] text-slate-500">
                                    {MICRO_SERVICE_BADGE[m.serviceType].emoji}{" "}
                                    {m.budget ? `₹${m.budget.toLocaleString("en-IN")}` : m.sectorOrDestination}
                                  </div>
                                </Link>
                              ))}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
