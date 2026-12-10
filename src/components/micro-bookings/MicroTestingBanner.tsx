"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FlaskConical, Plus, LayoutList, TrendingUp, RotateCcw, MessageSquare, KanbanSquare } from "lucide-react";

interface MicroTestingBannerProps {
  onResetPreview?: () => void;
}

export function MicroTestingBanner({ onResetPreview }: MicroTestingBannerProps) {
  const pathname = usePathname();

  const navLinks = [
    { href: "/micro-bookings/enquiries", label: "Micro Enquiries", icon: <MessageSquare size={14} />, exact: false, excludePrefix: "/micro-bookings/enquiries/pipeline" },
    { href: "/micro-bookings/enquiries/pipeline", label: "Micro Pipeline", icon: <KanbanSquare size={14} />, exact: true },
    { href: "/micro-bookings", label: "Micro Bookings", icon: <LayoutList size={14} />, exact: true },
    { href: "/micro-bookings/ops", label: "Micro Ops & P&L", icon: <TrendingUp size={14} />, exact: false },
    { href: "/micro-bookings/new", label: "Create Quote / Booking", icon: <Plus size={14} />, exact: true },
  ];

  return (
    <div className="space-y-4">
      {/* Testing / Non-Functional Flag Banner */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-amber-100 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
            <FlaskConical size={16} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-amber-500 text-white">
                Testing · Do Not Use Yet
              </span>
              <span className="text-sm font-bold text-amber-950">
                Micro Bookings UI Preview (Frontend Prototype Only)
              </span>
            </div>
            <p className="text-xs text-amber-800 mt-0.5">
              Isolated from the live package/booking backend. Uses browser-only sample records so you &amp; the client can review workflows (Micro Sales Enquiries, Quotations, Flights, Hotels, Activities, Trains, Transfers, GST Tax Invoices, Branded Vouchers &amp; Client Web Views) before backend integration. Once approved for production, Micro Enquiries will merge into Main Sales (`/enquiries`) and Micro Ops &amp; P&amp;L will merge into Main Post-Sales (`/operations`) with vertical filters.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onResetPreview && (
            <button
              type="button"
              onClick={onResetPreview}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-amber-300 text-amber-900 hover:bg-amber-100/60 transition-colors cursor-pointer"
            >
              <RotateCcw size={13} />
              Reset Sample Data
            </button>
          )}
        </div>
      </div>

      {/* Sub-navigation matching bookings/ops pill bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-max">
          {navLinks.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href) && !(item.excludePrefix && pathname.startsWith(item.excludePrefix));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                  active
                    ? "bg-white text-slate-900 shadow-sm font-semibold"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
