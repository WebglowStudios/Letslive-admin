"use client";

import { useEffect, useRef, useState } from "react";
import { Clock, X } from "lucide-react";

interface TimePickerProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  format?: "24h" | "12h";
}

const HOURS_24 = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const HOURS_12 = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0"));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));
const PERIODS = ["AM", "PM"] as const;

function parseTimeParts(
  raw?: string,
  format: "24h" | "12h" = "24h"
): { hour: string; minute: string; period: "AM" | "PM" } {
  const fallback = format === "24h"
    ? { hour: "09", minute: "00", period: "AM" as const }
    : { hour: "09", minute: "00", period: "AM" as const };
  if (!raw || !raw.trim()) return fallback;

  const str = raw.trim().toUpperCase().replace(/\s*HRS?$/, "").trim();
  const match12 = str.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (match12) {
    let h12 = Math.min(12, Math.max(1, parseInt(match12[1], 10)));
    const mNum = Math.min(59, Math.max(0, parseInt(match12[2], 10)));
    const period: "AM" | "PM" = match12[3] === "PM" ? "PM" : "AM";
    if (format === "24h") {
      let h24 = h12;
      if (period === "PM" && h12 < 12) h24 = h12 + 12;
      if (period === "AM" && h12 === 12) h24 = 0;
      return {
        hour: String(h24).padStart(2, "0"),
        minute: String(mNum).padStart(2, "0"),
        period,
      };
    }
    return {
      hour: String(h12).padStart(2, "0"),
      minute: String(mNum).padStart(2, "0"),
      period,
    };
  }

  const match24 = str.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const h24 = Math.min(23, Math.max(0, parseInt(match24[1], 10)));
    const mNum = Math.min(59, Math.max(0, parseInt(match24[2], 10)));
    const period: "AM" | "PM" = h24 >= 12 ? "PM" : "AM";
    if (format === "24h") {
      return {
        hour: String(h24).padStart(2, "0"),
        minute: String(mNum).padStart(2, "0"),
        period,
      };
    }
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return {
      hour: String(h12).padStart(2, "0"),
      minute: String(mNum).padStart(2, "0"),
      period,
    };
  }

  return fallback;
}

export default function TimePicker({
  value,
  onChange,
  placeholder = "09:00",
  className = "",
  format = "24h",
}: TimePickerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const hourListRef = useRef<HTMLDivElement>(null);
  const minuteListRef = useRef<HTMLDivElement>(null);

  const parsed = parseTimeParts(value, format);
  const hoursList = format === "24h" ? HOURS_24 : HOURS_12;

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const scrollToActive = (listEl: HTMLDivElement | null, attrVal: string) => {
      if (!listEl) return;
      const target = listEl.querySelector<HTMLElement>(`[data-val="${attrVal}"]`);
      if (target) {
        listEl.scrollTop = Math.max(0, target.offsetTop - listEl.clientHeight / 2 + target.clientHeight / 2);
      }
    };
    scrollToActive(hourListRef.current, parsed.hour);
    scrollToActive(minuteListRef.current, parsed.minute);
  }, [open, parsed.hour, parsed.minute]);

  function applySelection(next: { hour?: string; minute?: string; period?: "AM" | "PM" }) {
    const h = next.hour ?? parsed.hour;
    const m = next.minute ?? parsed.minute;
    const p = next.period ?? parsed.period;
    onChange(format === "24h" ? `${h}:${m}` : `${h}:${m} ${p}`);
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="relative flex items-center">
        <input
          type="text"
          value={value}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full pr-14 ${className}`}
        />
        <div className="absolute right-2 flex items-center gap-1">
          {value && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              className="p-0.5 text-slate-400 hover:text-slate-600 rounded"
              title="Clear time"
            >
              <X size={13} />
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className={`p-1 rounded transition-colors ${open ? "text-cyan-600 bg-cyan-50" : "text-slate-400 hover:text-cyan-600"}`}
            title="Choose time (24h)"
          >
            <Clock size={14} />
          </button>
        </div>
      </div>

      {open && (
        <div className={`absolute left-0 top-full mt-1.5 z-50 bg-white border border-slate-200 rounded-xl shadow-xl p-2.5 ${format === "24h" ? "w-[196px]" : "w-[236px]"}`}>
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {format === "24h" ? "Time (24h Hrs)" : "Select Time"}
            </span>
            <span className="text-xs font-bold text-cyan-700 font-mono">
              {value
                ? value
                : format === "24h"
                  ? `${parsed.hour}:${parsed.minute} hrs`
                  : `${parsed.hour}:${parsed.minute} ${parsed.period}`}
            </span>
          </div>

          <div className={`grid gap-1.5 ${format === "24h" ? "grid-cols-2" : "grid-cols-3"}`}>
            {/* Hours column */}
            <div>
              <div className="text-[10px] font-semibold text-slate-400 text-center mb-1">Hrs</div>
              <div ref={hourListRef} className="h-44 overflow-y-auto space-y-0.5 pr-0.5 border-r border-slate-100">
                {hoursList.map((h) => {
                  const active = Boolean(value) && parsed.hour === h;
                  return (
                    <button
                      key={h}
                      type="button"
                      data-val={h}
                      onClick={() => applySelection({ hour: h })}
                      className={`w-full py-1.5 rounded-md text-xs font-semibold transition-colors ${
                        active ? "bg-cyan-600 text-white" : "text-slate-700 hover:bg-cyan-50"
                      }`}
                    >
                      {h}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Minutes column */}
            <div>
              <div className="text-[10px] font-semibold text-slate-400 text-center mb-1">Min</div>
              <div ref={minuteListRef} className={`h-44 overflow-y-auto space-y-0.5 pr-0.5 ${format === "12h" ? "border-r border-slate-100" : ""}`}>
                {MINUTES.map((m) => {
                  const active = Boolean(value) && parsed.minute === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      data-val={m}
                      onClick={() => applySelection({ minute: m })}
                      className={`w-full py-1.5 rounded-md text-xs font-semibold transition-colors ${
                        active ? "bg-cyan-600 text-white" : "text-slate-700 hover:bg-cyan-50"
                      }`}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* AM / PM column (only for 12h mode) */}
            {format === "12h" && (
              <div>
                <div className="text-[10px] font-semibold text-slate-400 text-center mb-1">AM/PM</div>
                <div className="space-y-1">
                  {PERIODS.map((p) => {
                    const active = Boolean(value) && parsed.period === p;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => applySelection({ period: p })}
                        className={`w-full py-2 rounded-md text-xs font-bold transition-colors ${
                          active ? "bg-cyan-600 text-white" : "text-slate-700 hover:bg-cyan-50"
                        }`}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-2 mt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              className="text-[11px] font-semibold text-slate-500 hover:text-red-600 px-2 py-1 rounded hover:bg-slate-50"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => {
                if (!value) applySelection({});
                setOpen(false);
              }}
              className="text-[11px] font-bold bg-cyan-600 text-white px-3 py-1 rounded-md hover:bg-cyan-700"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
