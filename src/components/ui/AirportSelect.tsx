"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Plane, Search, X } from "lucide-react";
import { AirportEntry, formatAirportValue, searchAirports } from "@/lib/airports";

interface AirportSelectProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
  compact?: boolean;
}

export default function AirportSelect({
  value,
  onChange,
  placeholder = "Mumbai (BOM)",
  className = "",
  compact = false,
}: AirportSelectProps) {
  const [open, setOpen] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(0);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Extract a clean search query even when value is already like "Mumbai (BOM T2)"
  const suggestions = useMemo(() => searchAirports(value, 14), [value]);

  useEffect(() => {
    setHighlightIdx(0);
  }, [value, open]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const pickAirport = (a: AirportEntry) => {
    onChange(formatAirportValue(a));
    setOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      setOpen(true);
      return;
    }
    if (!open) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightIdx((i) => Math.min(suggestions.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && suggestions[highlightIdx]) {
      e.preventDefault();
      pickAirport(suggestions[highlightIdx]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div ref={wrapperRef} className="relative w-full">
      <div className="relative flex items-center">
        <input
          type="text"
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            if (!open) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          className={
            className ||
            (compact
              ? "w-full pr-7 pl-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500 bg-white"
              : "w-full pr-8 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500 bg-white")
          }
        />
        {value ? (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => {
              onChange("");
              setOpen(true);
            }}
            className="absolute right-2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
            title="Clear airport"
          >
            <X size={compact ? 11 : 13} />
          </button>
        ) : (
          <Search
            size={compact ? 11 : 13}
            className="absolute right-2.5 text-slate-400 pointer-events-none"
          />
        )}
      </div>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden min-w-[260px]">
          <div className="px-2.5 py-1.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <span className="flex items-center gap-1">
              <Plane size={10} className="text-cyan-600" />
              Search Airport / IATA Code
            </span>
            <span>{suggestions.length} found</span>
          </div>
          <div className="max-h-56 overflow-y-auto divide-y divide-slate-50">
            {suggestions.length > 0 ? (
              suggestions.map((a, idx) => (
                <button
                  key={`${a.iata}-${a.city}`}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    pickAirport(a);
                  }}
                  className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    idx === highlightIdx ? "bg-cyan-50" : "hover:bg-slate-50"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 truncate">
                      {a.city}{" "}
                      <span className="text-[11px] font-normal text-slate-400">· {a.country}</span>
                    </p>
                    <p className="text-[10px] text-slate-500 truncate">{a.name}</p>
                  </div>
                  <span className="shrink-0 px-2 py-0.5 rounded-md bg-cyan-50 text-cyan-700 border border-cyan-200 font-mono text-[11px] font-bold">
                    {a.iata}
                  </span>
                </button>
              ))
            ) : (
              <div className="px-3 py-3 text-xs text-slate-500">
                No matching IATA code — press Tab or keep typing custom airport name.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
