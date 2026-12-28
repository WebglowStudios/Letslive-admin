"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { BookmarkPlus, Check, Loader2, Plane, Plus, Search, X } from "lucide-react";
import {
  AirportEntry,
  findAirportByValue,
  formatAirportValue,
  loadGlobalAirports,
  saveCustomAirport,
  searchAirportsWithMeta,
  subscribeAirports,
} from "@/lib/airports";

interface AirportSelectProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
  compact?: boolean;
}

function parseDraftFromQuery(raw: string): { city: string; iata: string; name: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { city: "", iata: "", name: "" };

  const parenMatch = trimmed.match(/^(.+?)\s*\(([A-Za-z0-9]{2,6})\)$/);
  if (parenMatch) {
    const city = parenMatch[1].trim();
    const iata = parenMatch[2].toUpperCase();
    return { city, iata, name: `${city} Airport` };
  }

  if (/^[A-Za-z0-9]{2,5}$/.test(trimmed)) {
    return { city: "", iata: trimmed.toUpperCase(), name: "" };
  }

  return { city: trimmed, iata: "", name: `${trimmed} Airport` };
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
  const [catalogTick, setCatalogTick] = useState(0);

  // Manual Save mini-form state
  const [showManualForm, setShowManualForm] = useState(false);
  const [customCity, setCustomCity] = useState("");
  const [customIata, setCustomIata] = useState("");
  const [customName, setCustomName] = useState("");
  const [customCountry, setCustomCountry] = useState("");
  const [savingCustom, setSavingCustom] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsub = subscribeAirports(() => setCatalogTick((t) => t + 1));
    void loadGlobalAirports();
    return unsub;
  }, []);

  const searchResult = useMemo(
    () => searchAirportsWithMeta(value, 60),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [value, catalogTick]
  );
  const suggestions = searchResult.items;

  const matchedAirport = useMemo(
    () => findAirportByValue(value),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [value, catalogTick]
  );

  useEffect(() => {
    setHighlightIdx(0);
  }, [value, open]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
        setShowManualForm(false);
        setManualError(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const openManualForm = () => {
    const draft = parseDraftFromQuery(value);
    setCustomCity(draft.city);
    setCustomIata(draft.iata);
    setCustomName(draft.name);
    setCustomCountry("");
    setManualError(null);
    setSavedBanner(null);
    setShowManualForm(true);
  };

  const pickAirport = (a: AirportEntry) => {
    onChange(formatAirportValue(a));
    setOpen(false);
    setShowManualForm(false);
  };

  const handleSaveManual = async () => {
    setManualError(null);
    const cityTrim = customCity.trim();
    const iataTrim = customIata.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!cityTrim || !iataTrim) {
      setManualError("Please enter both City and IATA/Airport Code.");
      return;
    }

    setSavingCustom(true);
    try {
      const { entry, synced } = await saveCustomAirport({
        city: cityTrim,
        iata: iataTrim,
        name: customName.trim(),
        country: customCountry.trim(),
      });
      onChange(formatAirportValue(entry));
      setSavedBanner(synced ? `Saved ${entry.city} (${entry.iata})` : `Saved locally`);
      setShowManualForm(false);
      setOpen(false);
    } catch (err) {
      setManualError(err instanceof Error ? err.message : "Could not save airport");
    } finally {
      setSavingCustom(false);
    }
  };

  const handleManualInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      void handleSaveManual();
    } else if (e.key === "Escape") {
      e.preventDefault();
      setShowManualForm(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      setOpen(true);
      void loadGlobalAirports();
      return;
    }
    if (!open || showManualForm) return;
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
          onFocus={() => {
            setOpen(true);
            void loadGlobalAirports();
          }}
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
              setShowManualForm(false);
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

      {savedBanner && !open && (
        <p className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-emerald-600">
          <Check size={10} /> {savedBanner}
        </p>
      )}

      {!open && value.trim() && (matchedAirport || value.trim().length > 22) && (
        <p
          className="mt-1 text-[11px] leading-snug text-slate-600 break-words"
          title={matchedAirport ? `${formatAirportValue(matchedAirport)} · ${matchedAirport.country}` : value}
        >
          {matchedAirport
            ? `${formatAirportValue(matchedAirport)}${matchedAirport.country ? ` · ${matchedAirport.country}` : ""}`
            : value.trim()}
        </p>
      )}

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden min-w-[290px]">
          <div className="px-2.5 py-1.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <span className="flex items-center gap-1">
              {searchResult.isLoading ? (
                <Loader2 size={10} className="text-cyan-600 animate-spin" />
              ) : (
                <Plane size={10} className="text-cyan-600" />
              )}
              IATA Directory
            </span>
            <span className="text-right">
              {value.trim()
                ? `${searchResult.totalMatches.toLocaleString()} / ${searchResult.totalCatalog.toLocaleString()}`
                : `${searchResult.totalCatalog.toLocaleString()} IATA codes`}
            </span>
          </div>

          {!showManualForm ? (
            <>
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
                        <p className="text-xs font-semibold text-slate-800 truncate flex items-center gap-1.5">
                          <span className="truncate">{a.city}</span>
                          {a.country && (
                            <span className="text-[11px] font-normal text-slate-400 shrink-0">
                              · {a.country}
                            </span>
                          )}
                          {a.isCustom && (
                            <span className="px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[9px] font-bold uppercase shrink-0">
                              Saved
                            </span>
                          )}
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
                    No matching IATA code in {searchResult.totalCatalog.toLocaleString()} airports.
                    Save it manually below or keep typing as free text.
                  </div>
                )}
              </div>

              <div className="px-2.5 py-2 bg-slate-50/90 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-[10px] text-slate-500 truncate">
                  {suggestions.length < searchResult.totalMatches
                    ? `Showing top ${suggestions.length} — keep typing to narrow`
                    : "Missing an airport or helipad?"}
                </span>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    openManualForm();
                  }}
                  className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-cyan-200 text-cyan-700 hover:bg-cyan-50 text-[11px] font-semibold cursor-pointer transition-colors"
                >
                  <Plus size={12} /> Manual Save
                </button>
              </div>
            </>
          ) : (
            <div className="p-3 space-y-2 bg-white">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                  <BookmarkPlus size={13} className="text-cyan-600" />
                  Save Custom Airport (Team Directory)
                </span>
                <button
                  type="button"
                  onClick={() => setShowManualForm(false)}
                  className="text-[11px] text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  Back
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                    City *
                  </label>
                  <input
                    type="text"
                    value={customCity}
                    onChange={(e) => setCustomCity(e.target.value)}
                    onKeyDown={handleManualInputKeyDown}
                    placeholder="e.g. Sindhudurg"
                    autoFocus
                    className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                    IATA / Code *
                  </label>
                  <input
                    type="text"
                    value={customIata}
                    onChange={(e) => setCustomIata(e.target.value.toUpperCase())}
                    onKeyDown={handleManualInputKeyDown}
                    placeholder="SDW"
                    maxLength={10}
                    className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs font-mono uppercase focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                    Airport Name
                  </label>
                  <input
                    type="text"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    onKeyDown={handleManualInputKeyDown}
                    placeholder="Optional"
                    className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                    Country
                  </label>
                  <input
                    type="text"
                    value={customCountry}
                    onChange={(e) => setCustomCountry(e.target.value)}
                    onKeyDown={handleManualInputKeyDown}
                    placeholder="e.g. India"
                    className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                </div>
              </div>

              {manualError && <p className="text-[11px] text-rose-600">{manualError}</p>}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowManualForm(false)}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveManual()}
                  disabled={savingCustom}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-700 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                >
                  {savingCustom ? (
                    <>
                      <Loader2 size={12} className="animate-spin" /> Saving...
                    </>
                  ) : (
                    <>
                      <Check size={12} /> Save & Select
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
