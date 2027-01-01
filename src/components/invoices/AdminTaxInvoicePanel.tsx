"use client";

import { useEffect, useState } from "react";
import {
  AdminInvoiceItemMode,
  AdminTaxInvoiceData,
  AdminTaxLineCategory,
  AdminTaxLineItem,
  AdminTaxMode,
  CATEGORY_HSN_SAC_DEFAULTS,
  COMPANY_BILLING_INFO,
  INDIAN_STATES,
  combineTransportInvoiceLines,
  computeAdminTaxSummary,
  mergeTaxInvoiceData,
} from "@/lib/taxInvoice";
import { formatDate } from "@/lib/utils";
import { Download, Printer, Plus, Trash2, RefreshCw, Save, Ban, CheckCircle2, Sparkles, Building2, AlertTriangle } from "lucide-react";

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

const ITEM_MODE_OPTIONS: { id: AdminInvoiceItemMode; label: string; hint: string }[] = [
  { id: "consolidated", label: "Package Total", hint: "Single Tour Package row" },
  { id: "category", label: "Accommodation Total", hint: "Hotels grouped + categories" },
  { id: "individual_hotels", label: "Individual Hotels", hint: "Each hotel as separate row" },
  { id: "fully_itemized", label: "All Items Detailed", hint: "Each hotel, flight & activity" },
];

const QTY_UNITS = ["Pax", "Night", "Room", "Room-Night", "Day", "Vehicle", "Item", "Package"];

function fmtInr2(val: number): string {
  return (Number(val) || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

interface AdminTaxInvoicePanelProps {
  /** Freshly generated invoice draft derived from current Booking/Operations data */
  defaultDraft: AdminTaxInvoiceData;
  /** Optional builder that re-generates a draft in consolidated / category / individual_hotels / fully_itemized mode */
  buildDraftForMode?: (mode: AdminInvoiceItemMode) => AdminTaxInvoiceData;
  /** Optional saved taxInvoice snapshot persisted on Operation/Booking */
  savedConfig?: Partial<AdminTaxInvoiceData> | null;
  /** Optional persist callback to save overrides to backend */
  onSave?: (invoiceData: AdminTaxInvoiceData) => Promise<void>;
  /** Optional context label (e.g., Booking vs Operations) */
  contextLabel?: string;
}

export function AdminTaxInvoicePanel({
  defaultDraft,
  buildDraftForMode,
  savedConfig,
  onSave,
  contextLabel,
}: AdminTaxInvoicePanelProps) {
  const [invoice, setInvoice] = useState<AdminTaxInvoiceData>(() =>
    mergeTaxInvoiceData(defaultDraft, savedConfig)
  );
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [newExclusionText, setNewExclusionText] = useState("");
  const userTouchedOrSavedRef = useState(() => ({ current: false }))[0];

  // Keep live paymentMade, reference billed total & auto-generated lines synced when live ops data refreshes
  useEffect(() => {
    setInvoice((prev) => ({
      ...prev,
      paymentMade: defaultDraft.paymentMade,
      targetBilledAmount: defaultDraft.targetBilledAmount,
      tripRef: prev.tripRef || defaultDraft.tripRef,
      destination: prev.destination || defaultDraft.destination,
      ...(!userTouchedOrSavedRef.current && !(savedConfig?.lines && savedConfig.lines.length > 0)
        ? { lines: defaultDraft.lines }
        : {}),
    }));
  }, [
    defaultDraft.paymentMade,
    defaultDraft.targetBilledAmount,
    defaultDraft.tripRef,
    defaultDraft.destination,
    defaultDraft.lines,
    savedConfig?.lines,
    userTouchedOrSavedRef,
  ]);

  const updateInvoice = (updater: (prev: AdminTaxInvoiceData) => AdminTaxInvoiceData) => {
    userTouchedOrSavedRef.current = true;
    setInvoice((prev) => updater(prev));
    setHasUnsavedChanges(true);
  };

  const tax = computeAdminTaxSummary(invoice);
  const currentMode: AdminInvoiceItemMode = invoice.itemDisplayMode || "category";

  const flashBanner = (msg: string) => {
    setSaveMessage(msg);
    setTimeout(() => setSaveMessage((cur) => (cur === msg ? null : cur)), 3200);
  };

  const getFreshDraft = (mode: AdminInvoiceItemMode): AdminTaxInvoiceData =>
    buildDraftForMode ? buildDraftForMode(mode) : { ...defaultDraft, itemDisplayMode: mode };

  const persistInvoice = async (dataToSave: AdminTaxInvoiceData) => {
    if (!onSave) return;
    setSavingConfig(true);
    try {
      await onSave(dataToSave);
      userTouchedOrSavedRef.current = true;
      setHasUnsavedChanges(false);
      flashBanner("Tax invoice saved!");
    } finally {
      setSavingConfig(false);
    }
  };

  const handleSaveAndDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      if (onSave && hasUnsavedChanges) {
        await onSave(invoice);
        setHasUnsavedChanges(false);
        flashBanner("Saved & generated PDF!");
      }
      const { generateTaxInvoicePdf } = await import("@/lib/generateTaxInvoicePdf");
      await generateTaxInvoicePdf(invoice);
    } catch (err: any) {
      console.error("Failed to generate Tax Invoice PDF:", err);
      alert(err?.message || "Failed to generate Tax Invoice PDF.");
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleSave = async () => {
    if (!onSave) return;
    try {
      await persistInvoice(invoice);
    } catch (err: any) {
      alert(err?.message || "Failed to save tax invoice settings.");
    }
  };

  const handleSwitchItemMode = (mode: AdminInvoiceItemMode) => {
    const fresh = getFreshDraft(mode);
    updateInvoice((prev) => ({
      ...prev,
      itemDisplayMode: mode,
      lines: prev.combineTransport ? combineTransportInvoiceLines(fresh.lines) : fresh.lines,
      excludedNotes: fresh.excludedNotes.length > 0 ? fresh.excludedNotes : prev.excludedNotes,
      targetBilledAmount: fresh.targetBilledAmount,
    }));
    const label = ITEM_MODE_OPTIONS.find((m) => m.id === mode)?.label || mode;
    flashBanner(`Autofetched items (${label})`);
  };

  const handleToggleCombineTransport = (combine: boolean) => {
    if (combine) {
      updateInvoice((prev) => ({
        ...prev,
        combineTransport: true,
        lines: combineTransportInvoiceLines(prev.lines),
      }));
      flashBanner("Combined Flight, Train, Bus & Ferry into one Transport line");
      return;
    }

    const fresh = getFreshDraft(currentMode);
    const transportCats = new Set<AdminTaxLineCategory>(["flight", "train", "bus", "ferry"]);
    const separatedTransportLines = fresh.lines.filter((l) => transportCats.has(l.category));
    updateInvoice((prev) => {
      const withoutCombined = prev.lines.filter(
        (l) => l.id !== "line-transport-combined" && !transportCats.has(l.category)
      );
      return {
        ...prev,
        combineTransport: false,
        lines:
          separatedTransportLines.length > 0
            ? [...separatedTransportLines, ...withoutCombined]
            : prev.lines,
      };
    });
    flashBanner("Restored separate Flight, Train, Bus & Ferry items");
  };

  const handleAutofetchPart = (scope: "all" | "hotels" | "transport_activities" | "exclusions") => {
    const fresh = getFreshDraft(currentMode);
    if (scope === "all") {
      updateInvoice((prev) => ({
        ...prev,
        customerName: prev.customerName || fresh.customerName,
        customerPhone: prev.customerPhone || fresh.customerPhone,
        customerEmail: prev.customerEmail || fresh.customerEmail,
        travelDatesLabel: fresh.travelDatesLabel || prev.travelDatesLabel,
        lines: fresh.lines,
        excludedNotes: fresh.excludedNotes,
        targetBilledAmount: fresh.targetBilledAmount,
      }));
      flashBanner("Autofetched all items & exclusions from live data");
      return;
    }

    if (scope === "hotels") {
      const freshHotelMode: AdminInvoiceItemMode =
        currentMode === "individual_hotels" || currentMode === "fully_itemized"
          ? currentMode
          : "individual_hotels";
      const hotelDraft = getFreshDraft(freshHotelMode);
      const hotelLines = hotelDraft.lines.filter((l) => l.category === "hotel");
      updateInvoice((prev) => ({
        ...prev,
        itemDisplayMode: freshHotelMode === "individual_hotels" && prev.itemDisplayMode === "category" ? "individual_hotels" : prev.itemDisplayMode,
        lines: [
          ...prev.lines.filter((l) => l.category !== "hotel"),
          ...hotelLines,
        ],
      }));
      flashBanner(`Autofetched ${hotelLines.length} hotel item(s)`);
      return;
    }

    if (scope === "transport_activities") {
      const cats = new Set<AdminTaxLineCategory>(["flight", "train", "bus", "ferry", "transfer", "activity"]);
      const syncedLines = fresh.lines.filter((l) => cats.has(l.category));
      updateInvoice((prev) => ({
        ...prev,
        lines: [
          ...prev.lines.filter((l) => !cats.has(l.category)),
          ...syncedLines,
        ],
      }));
      flashBanner(`Autofetched ${syncedLines.length} transport & activity item(s)`);
      return;
    }

    if (scope === "exclusions") {
      updateInvoice((prev) => ({
        ...prev,
        excludedNotes: fresh.excludedNotes,
      }));
      flashBanner("Autofetched package exclusions");
    }
  };

  const handleScaleToMatchBookingTotal = () => {
    const target = Number(invoice.targetBilledAmount) || 0;
    if (target <= 0) return;
    const activeTotal = tax.grandTotal;
    if (activeTotal <= 0) return;
    const ratio = target / activeTotal;
    updateInvoice((prev) => ({
      ...prev,
      lines: prev.lines.map((l) => {
        if (l.excluded) return l;
        return {
          ...l,
          sellingAmount: Math.max(0, Math.round((Number(l.sellingAmount) || 0) * ratio)),
        };
      }),
    }));
    flashBanner(`Adjusted line items to match ₹${target.toLocaleString("en-IN")}`);
  };

  const handleResetAllFromLiveData = () => {
    if (!confirm("Reset EVERYTHING (metadata, customer info, line items & exclusions) back to live Booking/Operations data?")) {
      return;
    }
    setInvoice(getFreshDraft(currentMode));
    setHasUnsavedChanges(true);
    flashBanner("Reset entire invoice from live data");
  };

  const updateLine = (lineId: string, patch: Partial<AdminTaxLineItem>) => {
    updateInvoice((prev) => ({
      ...prev,
      lines: prev.lines.map((l) => (l.id === lineId ? { ...l, ...patch } : l)),
    }));
  };

  const removeLine = (lineId: string) => {
    updateInvoice((prev) => ({
      ...prev,
      lines: prev.lines.filter((l) => l.id !== lineId),
    }));
  };

  const handleAddLine = (presetCategory: AdminTaxLineCategory = "custom") => {
    const def = CATEGORY_HSN_SAC_DEFAULTS[presetCategory] || CATEGORY_HSN_SAC_DEFAULTS.custom;
    const id = `line-${presetCategory}-${Date.now()}`;
    updateInvoice((prev) => ({
      ...prev,
      lines: [
        ...prev.lines,
        {
          id,
          category: presetCategory,
          title: presetCategory === "hotel" ? "Hotel / Resort Stay" : "Additional Travel Service / Expense",
          specs: [presetCategory === "hotel" ? "City · Room Category · Meal Plan" : "Custom expense or add-on item"],
          hsnSac: def.code,
          qty: 1,
          qtyUnit: def.unit,
          sellingAmount: 0,
          gstRate: def.gstRate,
          taxMode: def.taxMode,
          excluded: false,
        },
      ],
    }));
  };

  const applyGlobalTaxMode = (gstRate: number, taxMode: AdminTaxMode) => {
    updateInvoice((prev) => ({
      ...prev,
      lines: prev.lines.map((l) =>
        l.excluded ? l : { ...l, gstRate, taxMode }
      ),
    }));
  };

  const handleAddExcludedNote = () => {
    const trimmed = newExclusionText.trim();
    if (!trimmed) return;
    updateInvoice((prev) => ({
      ...prev,
      excludedNotes: [...(prev.excludedNotes || []), trimmed],
    }));
    setNewExclusionText("");
  };

  const trimmedGstin = (invoice.customerGstin || "").trim().toUpperCase();
  const isGstinInvalid = Boolean(trimmedGstin && !GSTIN_REGEX.test(trimmedGstin));
  const gstinStatePrefix = trimmedGstin.length >= 2 ? trimmedGstin.slice(0, 2) : "";
  const matchingStateOption = gstinStatePrefix
    ? INDIAN_STATES.find((s) => s.includes(`(${gstinStatePrefix})`))
    : undefined;
  const gstinStateMismatch = Boolean(
    !isGstinInvalid && matchingStateOption && invoice.placeOfSupply !== matchingStateOption
  );
  const targetDiff = invoice.targetBilledAmount && invoice.targetBilledAmount > 0
    ? Math.round((tax.grandTotal - invoice.targetBilledAmount) * 100) / 100
    : 0;

  return (
    <div className="space-y-4">
      {/* ─── GST & TAX INVOICE LIVE EDITOR ─── */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
              <span>GST &amp; Tax Invoice Settings {contextLabel ? `(${contextLabel})` : ""}</span>
              {hasUnsavedChanges && (
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                  Unsaved Changes
                </span>
              )}
              {saveMessage && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                  ✓ {saveMessage}
                </span>
              )}
            </p>
            <p className="text-[11px] text-slate-400">
              Switch between Package Total, Accommodation Total, or Individual Hotels, autofetch items, edit fields &amp; generate PDF right here.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleResetAllFromLiveData}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200 cursor-pointer"
              title="Reset entire invoice (header & items) from live Booking / Operations data"
            >
              <RefreshCw size={13} /> Reset All
            </button>
            {onSave && (
              <button
                type="button"
                disabled={savingConfig}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 text-white text-xs font-semibold hover:bg-cyan-700 disabled:opacity-60 cursor-pointer"
              >
                <Save size={13} /> {savingConfig ? "Saving..." : "Save Invoice"}
              </button>
            )}
            <button
              type="button"
              disabled={downloadingPdf || savingConfig}
              onClick={handleSaveAndDownloadPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-60 cursor-pointer shadow-xs"
            >
              <Download size={14} /> {downloadingPdf ? "Generating PDF..." : onSave && hasUnsavedChanges ? "Save & Download PDF" : "Download Tax Invoice PDF"}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
            >
              <Printer size={14} /> Print
            </button>
          </div>
        </div>

        {/* Display Mode & Autofetch Bar */}
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <Sparkles size={12} className="text-cyan-600" /> Item Breakdown &amp; Hotel Display Mode
            </span>
            <div className="flex flex-wrap gap-1.5">
              {ITEM_MODE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSwitchItemMode(opt.id)}
                  title={opt.hint}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer border ${
                    currentMode === opt.id
                      ? "bg-[#004d5e] text-white border-[#004d5e] shadow-xs"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200/70">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mr-1">
              Autofetch Live Data:
            </span>
            <button
              type="button"
              onClick={() => handleAutofetchPart("all")}
              className="px-2.5 py-1 rounded-md bg-white border border-cyan-200 text-cyan-800 hover:bg-cyan-50 text-[11px] font-semibold cursor-pointer"
            >
              ↻ Autofetch All Items
            </button>
            <button
              type="button"
              onClick={() => handleAutofetchPart("hotels")}
              className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-[11px] font-semibold cursor-pointer"
            >
              🏨 Autofetch Individual Hotels
            </button>
            <button
              type="button"
              onClick={() => handleAutofetchPart("transport_activities")}
              className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-[11px] font-semibold cursor-pointer"
            >
              ✈️ Autofetch Flights / Ferry &amp; Activities
            </button>
            <button
              type="button"
              onClick={() => handleAutofetchPart("exclusions")}
              className="px-2.5 py-1 rounded-md bg-white border border-amber-200 text-amber-800 hover:bg-amber-50 text-[11px] font-semibold cursor-pointer"
            >
              🚫 Autofetch Exclusions
            </button>
            <div className="ml-auto inline-flex bg-white border border-slate-200 rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => handleToggleCombineTransport(false)}
                className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                  !invoice.combineTransport
                    ? "bg-[#004d5e] text-white"
                    : "text-slate-600 hover:text-slate-800"
                }`}
                title="Show Flights, Trains, Intercity Bus, and Ferry separately"
              >
                Separate Transport
              </button>
              <button
                type="button"
                onClick={() => handleToggleCombineTransport(true)}
                className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                  invoice.combineTransport
                    ? "bg-[#004d5e] text-white"
                    : "text-slate-600 hover:text-slate-800"
                }`}
                title="Combine Flights, Trains, Bus & Ferry into one Transport Services row"
              >
                Combine Transport
              </button>
            </div>
          </div>
        </div>

        {/* Reconciliation / GSTIN Edge-Case Alerts */}
        {(Math.abs(targetDiff) > 1 || isGstinInvalid || gstinStateMismatch) && (
          <div className="space-y-2">
            {Math.abs(targetDiff) > 1 && invoice.targetBilledAmount && (
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <div className="flex items-center gap-2">
                  <AlertTriangle size={14} className="text-amber-600 shrink-0" />
                  <span>
                    Invoice Total (<strong>₹{fmtInr2(tax.grandTotal)}</strong>) differs from Booking/Ops Billed Total (
                    <strong>₹{fmtInr2(invoice.targetBilledAmount)}</strong>) by{" "}
                    <strong>{targetDiff > 0 ? `+₹${fmtInr2(targetDiff)}` : `-₹${fmtInr2(Math.abs(targetDiff))}`}</strong>.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleScaleToMatchBookingTotal}
                  className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold cursor-pointer"
                >
                  Scale Items to Match ₹{invoice.targetBilledAmount.toLocaleString("en-IN")}
                </button>
              </div>
            )}
            {isGstinInvalid && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
                <AlertTriangle size={14} className="text-rose-600 shrink-0" />
                <span>Customer GSTIN looks invalid — standard format is 15 characters (e.g. 27ABCDE1234F1Z5).</span>
              </div>
            )}
            {gstinStateMismatch && matchingStateOption && (
              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900">
                <span>
                  Customer GSTIN starts with state code <strong>{gstinStatePrefix}</strong>, while Place of Supply is{" "}
                  <strong>{invoice.placeOfSupply}</strong>.
                </span>
                <button
                  type="button"
                  onClick={() => updateInvoice((p) => ({ ...p, placeOfSupply: matchingStateOption }))}
                  className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer"
                >
                  Match Place of Supply to {matchingStateOption}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Invoice Metadata Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Invoice #</label>
            <input
              type="text"
              value={invoice.invoiceNumber}
              onChange={(e) => updateInvoice((p) => ({ ...p, invoiceNumber: e.target.value }))}
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Place of Supply</label>
            <select
              value={invoice.placeOfSupply}
              onChange={(e) => updateInvoice((p) => ({ ...p, placeOfSupply: e.target.value }))}
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
            >
              {INDIAN_STATES.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Customer GSTIN (Optional)</label>
            <input
              type="text"
              value={invoice.customerGstin || ""}
              onChange={(e) => updateInvoice((p) => ({ ...p, customerGstin: e.target.value.toUpperCase() }))}
              placeholder="e.g. 27ABCDE1234F1Z5"
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-mono uppercase"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Trip / Booking Ref</label>
            <input
              type="text"
              value={invoice.tripRef}
              onChange={(e) => updateInvoice((p) => ({ ...p, tripRef: e.target.value.toUpperCase() }))}
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-mono uppercase"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Invoice Date</label>
            <input
              type="date"
              value={invoice.invoiceDate}
              onChange={(e) => updateInvoice((p) => ({ ...p, invoiceDate: e.target.value }))}
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Due Date</label>
            <input
              type="date"
              value={invoice.dueDate}
              onChange={(e) => updateInvoice((p) => ({ ...p, dueDate: e.target.value }))}
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Payment Terms</label>
            <input
              type="text"
              value={invoice.terms}
              onChange={(e) => updateInvoice((p) => ({ ...p, terms: e.target.value }))}
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">TCS % (Overseas Packages)</label>
            <select
              value={invoice.tcsRate || 0}
              onChange={(e) => updateInvoice((p) => ({ ...p, tcsRate: Number(e.target.value) || 0 }))}
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
            >
              <option value={0}>0% (No TCS)</option>
              <option value={5}>5% TCS</option>
              <option value={20}>20% TCS</option>
            </select>
          </div>
        </div>

        {/* Bill To Details Override */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Bill To Name</label>
            <input
              type="text"
              value={invoice.customerName}
              onChange={(e) => updateInvoice((p) => ({ ...p, customerName: e.target.value }))}
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Customer Phone</label>
            <input
              type="text"
              value={invoice.customerPhone || ""}
              onChange={(e) => updateInvoice((p) => ({ ...p, customerPhone: e.target.value }))}
              placeholder="+91 ..."
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Customer Email</label>
            <input
              type="email"
              value={invoice.customerEmail || ""}
              onChange={(e) => updateInvoice((p) => ({ ...p, customerEmail: e.target.value }))}
              placeholder="client@email.com"
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Billing Address (Optional)</label>
            <input
              type="text"
              value={invoice.billingAddress || ""}
              onChange={(e) => updateInvoice((p) => ({ ...p, billingAddress: e.target.value }))}
              placeholder="City, State, PIN..."
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Travel Dates Label</label>
            <input
              type="text"
              value={invoice.travelDatesLabel || ""}
              onChange={(e) => updateInvoice((p) => ({ ...p, travelDatesLabel: e.target.value }))}
              placeholder="e.g. 14 Oct 2026 → 20 Oct 2026"
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Payment Made (₹)</label>
            <input
              type="number"
              min={0}
              value={invoice.paymentMade}
              onChange={(e) => updateInvoice((p) => ({ ...p, paymentMade: Math.max(0, Number(e.target.value) || 0) }))}
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-mono"
            />
          </div>
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Invoice Remarks / Custom Note (Optional)</label>
          <input
            type="text"
            value={invoice.notes || ""}
            onChange={(e) => updateInvoice((p) => ({ ...p, notes: e.target.value }))}
            placeholder="Optional note shown in the bottom-left block of the invoice & PDF..."
            className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
          />
        </div>

        {/* Service / Expense-Wise GST & Inclusion Config */}
        <div className="space-y-2.5 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] font-bold text-slate-500 uppercase">
              Expense &amp; Service Line Items (Flights, Hotels, Activities, Visa, Misc)
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => applyGlobalTaxMode(5, "inclusive")}
                className="px-2 py-1 text-[10px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
              >
                All 5% Inclusive
              </button>
              <button
                type="button"
                onClick={() => applyGlobalTaxMode(5, "exclusive")}
                className="px-2 py-1 text-[10px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
              >
                All 5% Exclusive
              </button>
              <button
                type="button"
                onClick={() => applyGlobalTaxMode(0, "none")}
                className="px-2 py-1 text-[10px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
              >
                All 0%
              </button>
              <button
                type="button"
                onClick={() => handleAddLine("hotel")}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-indigo-50 border border-indigo-200 text-indigo-800 hover:bg-indigo-100 rounded cursor-pointer"
              >
                <Building2 size={12} /> + Add Hotel
              </button>
              <button
                type="button"
                onClick={() => handleAddLine("custom")}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-[#004d5e] text-white hover:bg-[#003a47] rounded cursor-pointer"
              >
                <Plus size={12} /> Add Expense / Line
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {invoice.lines.map((line) => {
              const curGst = line.gstRate ?? 0;
              const curMode: AdminTaxMode = line.taxMode || (curGst > 0 ? "inclusive" : "none");
              const computedRow = tax.lines.find((cl) => cl.id === line.id);
              return (
                <div
                  key={line.id}
                  className={`rounded-xl p-2.5 border text-xs space-y-2 ${
                    line.excluded
                      ? "bg-amber-50/60 border-amber-200"
                      : "bg-slate-50 border-slate-200/80"
                  }`}
                >
                  <div className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-center">
                    <div className="col-span-2 sm:col-span-3">
                      <label className="text-[9px] text-slate-400 uppercase block mb-0.5">Item Title</label>
                      <input
                        type="text"
                        value={line.title}
                        onChange={(e) => updateLine(line.id, { title: e.target.value })}
                        className="w-full px-2 py-1 border border-slate-200 rounded bg-white font-semibold text-slate-800 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[9px] text-slate-400 uppercase block mb-0.5">Category</label>
                      <select
                        value={line.category}
                        onChange={(e) => {
                          const cat = e.target.value as AdminTaxLineCategory;
                          const def = CATEGORY_HSN_SAC_DEFAULTS[cat] || CATEGORY_HSN_SAC_DEFAULTS.custom;
                          updateLine(line.id, { category: cat, hsnSac: def.code, qtyUnit: def.unit });
                        }}
                        className="w-full px-2 py-1 border border-slate-200 rounded bg-white text-xs"
                      >
                        <option value="package">Tour Package</option>
                        <option value="flight">Flight</option>
                        <option value="train">Train</option>
                        <option value="bus">Intercity Bus</option>
                        <option value="ferry">Ferry / Cruise</option>
                        <option value="hotel">Hotel / Stay</option>
                        <option value="transfer">Transfer / Cab</option>
                        <option value="activity">Activities</option>
                        <option value="visa">Visa</option>
                        <option value="insurance">Insurance</option>
                        <option value="misc">Misc Expense</option>
                        <option value="custom">Custom</option>
                      </select>
                    </div>
                    <div className="sm:col-span-1">
                      <label className="text-[9px] text-slate-400 uppercase block mb-0.5">HSN/SAC</label>
                      <input
                        type="text"
                        value={line.hsnSac}
                        onChange={(e) => updateLine(line.id, { hsnSac: e.target.value })}
                        className="w-full px-2 py-1 border border-slate-200 rounded bg-white font-mono text-xs"
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <label className="text-[9px] text-slate-400 uppercase block mb-0.5">Qty</label>
                      <input
                        type="number"
                        min={1}
                        value={line.qty}
                        onChange={(e) => updateLine(line.id, { qty: Math.max(1, Number(e.target.value) || 1) })}
                        className="w-full px-2 py-1 border border-slate-200 rounded bg-white text-xs text-right"
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <label className="text-[9px] text-slate-400 uppercase block mb-0.5">Unit</label>
                      <select
                        value={QTY_UNITS.includes(line.qtyUnit) ? line.qtyUnit : "Item"}
                        onChange={(e) => updateLine(line.id, { qtyUnit: e.target.value })}
                        className="w-full px-1 py-1 border border-slate-200 rounded bg-white text-xs"
                      >
                        {QTY_UNITS.map((u) => (
                          <option key={u} value={u}>{u}</option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-1">
                      <label className="text-[9px] text-slate-400 uppercase block mb-0.5">Amount (₹)</label>
                      <input
                        type="number"
                        min={0}
                        disabled={Boolean(line.excluded)}
                        value={line.excluded ? 0 : line.sellingAmount}
                        onChange={(e) => updateLine(line.id, { sellingAmount: Math.max(0, Number(e.target.value) || 0) })}
                        className="w-full px-2 py-1 border border-slate-200 rounded bg-white text-xs text-right font-mono disabled:opacity-50"
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <label className="text-[9px] text-slate-400 uppercase block mb-0.5">GST %</label>
                      <select
                        value={curGst}
                        disabled={Boolean(line.excluded)}
                        onChange={(e) => {
                          const rate = Number(e.target.value);
                          updateLine(line.id, {
                            gstRate: rate,
                            taxMode: rate === 0 ? "none" : curMode === "none" ? "inclusive" : curMode,
                          });
                        }}
                        className="w-full px-1.5 py-1 border border-slate-200 rounded bg-white text-xs disabled:opacity-50"
                      >
                        <option value={0}>0%</option>
                        <option value={5}>5%</option>
                        <option value={12}>12%</option>
                        <option value={18}>18%</option>
                      </select>
                    </div>
                    <div className="sm:col-span-1">
                      <label className="text-[9px] text-slate-400 uppercase block mb-0.5">Tax Mode</label>
                      <select
                        value={curMode}
                        disabled={curGst === 0 || Boolean(line.excluded)}
                        onChange={(e) => updateLine(line.id, { taxMode: e.target.value as AdminTaxMode })}
                        className="w-full px-1.5 py-1 border border-slate-200 rounded bg-white text-xs disabled:opacity-50"
                      >
                        <option value="inclusive">Incl.</option>
                        <option value="exclusive">Excl.</option>
                        <option value="none">None</option>
                      </select>
                    </div>
                    <div className="sm:col-span-1 flex items-end justify-end gap-1 pt-3">
                      <button
                        type="button"
                        onClick={() => updateLine(line.id, { excluded: !line.excluded })}
                        title={line.excluded ? "Mark Included in Invoice" : "Mark Excluded (Not Billed in Package)"}
                        className={`p-1.5 rounded border text-[10px] font-bold cursor-pointer ${
                          line.excluded
                            ? "bg-amber-100 border-amber-300 text-amber-800"
                            : "bg-emerald-50 border-emerald-200 text-emerald-700"
                        }`}
                      >
                        {line.excluded ? <Ban size={12} /> : <CheckCircle2 size={12} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeLine(line.id)}
                        className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer"
                        title="Remove line item"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
                    <textarea
                      rows={Math.min(3, Math.max(1, (line.specs || []).length))}
                      value={(line.specs || []).join("\n")}
                      onChange={(e) =>
                        updateLine(line.id, {
                          specs: e.target.value.split("\n"),
                        })
                      }
                      onBlur={(e) =>
                        updateLine(line.id, {
                          specs: e.target.value
                            .split("\n")
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="Line item details (press Enter for new line)"
                      className="w-full px-2 py-1 border border-slate-200 rounded bg-white text-[11px] text-slate-600 resize-y"
                    />
                    {line.excluded ? (
                      <input
                        type="text"
                        value={line.excludedReason || ""}
                        onChange={(e) => updateLine(line.id, { excludedReason: e.target.value })}
                        placeholder="Exclusion reason (e.g. Booked directly by client)"
                        className="w-full px-2 py-1 border border-amber-300 rounded bg-white text-[11px] text-amber-900"
                      />
                    ) : computedRow ? (
                      <div className="text-[11px] text-slate-500 sm:text-right font-mono">
                        Base: ₹{fmtInr2(computedRow.baseAmount)} · Tax: ₹{fmtInr2(computedRow.cgstAmount + computedRow.sgstAmount + computedRow.igstAmount)} · Total:{" "}
                        <strong className="text-slate-800">₹{fmtInr2(computedRow.lineTotal)}</strong>
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Excluded Services / Direct-Pay Notes Editor */}
        <div className="pt-3 border-t border-slate-100 space-y-2">
          <p className="text-[10px] font-bold text-slate-500 uppercase">
            Package Exclusions &amp; Client-Direct Items Shown on Invoice ({invoice.excludedNotes?.length || 0})
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={newExclusionText}
              onChange={(e) => setNewExclusionText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddExcludedNote()}
              placeholder="Add excluded service/expense (e.g. Flights excluded, Visa fees extra, Personal expenses)..."
              className="flex-1 px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
            />
            <button
              type="button"
              onClick={handleAddExcludedNote}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg cursor-pointer"
            >
              + Add Exclusion
            </button>
          </div>
          {invoice.excludedNotes && invoice.excludedNotes.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {invoice.excludedNotes.map((note, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 text-[11px] bg-amber-50 border border-amber-200 text-amber-900 px-2.5 py-1 rounded-full"
                >
                  <span>{note}</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateInvoice((p) => ({
                        ...p,
                        excludedNotes: p.excludedNotes.filter((_, i) => i !== idx),
                      }))
                    }
                    className="text-amber-600 hover:text-red-600 font-bold cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ─── LIVE WYSIWYG TAX INVOICE PREVIEW (EXACT MICRO-BOOKINGS BASE TEMPLATE) ─── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden text-slate-900">
        {/* LetsLive Brand Accent Strip */}
        <div className="h-2 w-full bg-gradient-to-r from-[#004d5e] via-[#007a96] to-[#F5A623]" />

        {/* Header */}
        <div className="p-6 sm:p-8 border-b border-slate-200 flex flex-col sm:flex-row sm:items-start justify-between gap-6 bg-gradient-to-b from-cyan-50/40 to-white">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-white border border-slate-200/80 p-1.5 flex items-center justify-center shrink-0 shadow-xs">
              <img src="/logo.png" alt="Lets Live Tours" className="w-full h-full object-contain" />
            </div>
            <div className="space-y-0.5 text-xs text-slate-600">
              <h2 className="text-base font-extrabold text-[#004d5e] tracking-tight">
                {COMPANY_BILLING_INFO.legalName}
              </h2>
              {COMPANY_BILLING_INFO.addressLines.map((line, i) => (
                <p key={i} className="leading-snug">{line}</p>
              ))}
              <p className="pt-1 font-semibold text-slate-800">
                GSTIN: <span className="font-mono text-[#004d5e]">{COMPANY_BILLING_INFO.gstin}</span>
              </p>
              <p className="text-slate-500">
                {COMPANY_BILLING_INFO.phone} · {COMPANY_BILLING_INFO.email} · {COMPANY_BILLING_INFO.website}
              </p>
            </div>
          </div>

          <div className="sm:text-right space-y-1 shrink-0">
            <p className="text-2xl font-black tracking-wide text-[#004d5e]">TAX INVOICE</p>
            {invoice.tripRef && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-cyan-50 border border-cyan-200 text-[10px] font-bold text-[#004d5e] uppercase tracking-wider">
                REF · {invoice.tripRef}
              </div>
            )}
          </div>
        </div>

        {/* Metadata Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 border-b border-slate-200 bg-slate-50/50 text-xs">
          <div className="p-5 sm:px-8 space-y-1.5 md:border-r border-slate-200">
            <div className="flex justify-between gap-4">
              <span className="text-slate-500 font-medium">Invoice #</span>
              <span className="font-mono font-bold text-slate-900">{invoice.invoiceNumber}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500 font-medium">Invoice Date</span>
              <span className="font-semibold text-slate-800">{formatDate(invoice.invoiceDate)}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500 font-medium">Terms</span>
              <span className="font-semibold text-slate-800">{invoice.terms}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500 font-medium">Due Date</span>
              <span className="font-semibold text-slate-800">{formatDate(invoice.dueDate)}</span>
            </div>
          </div>

          <div className="p-5 sm:px-8 space-y-1.5 border-t md:border-t-0 border-slate-200">
            <div className="flex justify-between gap-4">
              <span className="text-slate-500 font-medium">Place Of Supply</span>
              <span className="font-bold text-slate-900">{invoice.placeOfSupply}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500 font-medium">Trip / Booking Ref</span>
              <span className="font-mono font-bold text-[#004d5e]">{invoice.tripRef || "—"}</span>
            </div>
            {invoice.destination && (
              <div className="flex justify-between gap-4">
                <span className="text-slate-500 font-medium">Destination</span>
                <span className="font-semibold text-slate-800">{invoice.destination}</span>
              </div>
            )}
            <div className="pt-1.5 mt-1.5 border-t border-slate-200/80 flex justify-between gap-4">
              <span className="text-slate-500 font-medium">GST Tax Supply</span>
              <span className="font-semibold text-slate-800">
                {tax.isInterState ? "Inter-State (IGST)" : "Intra-State (CGST + SGST)"}
              </span>
            </div>
          </div>
        </div>

        {/* Bill To Band */}
        <div className="px-6 sm:px-8 py-4 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Bill To</p>
            <p className="text-base font-extrabold text-slate-900 mt-0.5">{invoice.customerName}</p>
            {(invoice.customerPhone || invoice.customerEmail) && (
              <p className="text-xs text-slate-500">
                {[invoice.customerPhone, invoice.customerEmail].filter(Boolean).join(" · ")}
              </p>
            )}
            {invoice.billingAddress && (
              <p className="text-xs text-slate-500 mt-0.5">{invoice.billingAddress}</p>
            )}
            {invoice.travelDatesLabel && (
              <p className="text-xs font-semibold text-[#004d5e] mt-1">
                Travel Dates: {invoice.travelDatesLabel}
              </p>
            )}
          </div>
          {invoice.customerGstin && (
            <div className="text-left sm:text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Customer GSTIN</p>
              <p className="text-xs font-mono font-bold text-slate-800 mt-0.5">{invoice.customerGstin}</p>
            </div>
          )}
        </div>

        {/* Line Items Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#004d5e] text-white text-[11px] uppercase tracking-wider">
                <th className="py-3 px-3 text-center w-10 border-r border-white/15">#</th>
                <th className="py-3 px-4 text-left border-r border-white/15">Description</th>
                <th className="py-3 px-3 text-center border-r border-white/15">HSN / SAC</th>
                <th className="py-3 px-3 text-right border-r border-white/15">Qty</th>
                <th className="py-3 px-3 text-right border-r border-white/15">Rate (₹)</th>
                {tax.isInterState ? (
                  <>
                    <th className="py-3 px-2.5 text-center border-r border-white/15">IGST %</th>
                    <th className="py-3 px-3 text-right border-r border-white/15">IGST Amt</th>
                  </>
                ) : (
                  <>
                    <th className="py-3 px-2.5 text-center border-r border-white/15">CGST %</th>
                    <th className="py-3 px-3 text-right border-r border-white/15">CGST Amt</th>
                    <th className="py-3 px-2.5 text-center border-r border-white/15">SGST %</th>
                    <th className="py-3 px-3 text-right border-r border-white/15">SGST Amt</th>
                  </>
                )}
                <th className="py-3 px-4 text-right">Amount (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {tax.lines.map((line) => (
                <tr key={line.id} className="align-top hover:bg-slate-50/70">
                  <td className="py-3.5 px-3 text-center font-bold text-slate-500 border-r border-slate-100">
                    {line.index}
                  </td>
                  <td className="py-3.5 px-4 border-r border-slate-100 min-w-[230px]">
                    <p className="font-bold text-slate-900">{line.title}</p>
                    {line.specs.length > 0 && (
                      <div className="mt-1 space-y-0.5 text-[11px] text-slate-500 leading-snug">
                        {line.specs.map((sp, si) => (
                          <p key={si}>{sp}</p>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-3 text-center font-mono text-slate-700 border-r border-slate-100">
                    {line.hsnSac}
                  </td>
                  <td className="py-3.5 px-3 text-right text-slate-700 border-r border-slate-100 whitespace-nowrap">
                    <div className="font-semibold">{line.qty.toFixed(2)}</div>
                    <div className="text-[10px] text-slate-400">{line.qtyUnit}</div>
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono text-slate-700 border-r border-slate-100 whitespace-nowrap">
                    {fmtInr2(line.rate)}
                  </td>
                  {tax.isInterState ? (
                    <>
                      <td className="py-3.5 px-2.5 text-center text-slate-700 border-r border-slate-100">
                        {line.igstRate > 0 ? `${line.igstRate}%` : "-"}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-slate-700 border-r border-slate-100 whitespace-nowrap">
                        {line.igstAmount > 0 ? fmtInr2(line.igstAmount) : "-"}
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="py-3.5 px-2.5 text-center text-slate-700 border-r border-slate-100">
                        {line.cgstRate > 0 ? `${line.cgstRate}%` : "-"}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-slate-700 border-r border-slate-100 whitespace-nowrap">
                        {line.cgstAmount > 0 ? fmtInr2(line.cgstAmount) : "-"}
                      </td>
                      <td className="py-3.5 px-2.5 text-center text-slate-700 border-r border-slate-100">
                        {line.sgstRate > 0 ? `${line.sgstRate}%` : "-"}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-slate-700 border-r border-slate-100 whitespace-nowrap">
                        {line.sgstAmount > 0 ? fmtInr2(line.sgstAmount) : "-"}
                      </td>
                    </>
                  )}
                  <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                    {fmtInr2(line.lineTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Excluded Services / Expenses Band */}
        {(tax.excludedLines.length > 0 || (invoice.excludedNotes && invoice.excludedNotes.length > 0)) && (
          <div className="mx-6 sm:mx-8 my-4 p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5 text-xs">
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
              Excluded / Not Included in Invoice Total
            </p>
            <ul className="space-y-1 text-slate-700 text-[11px] list-disc pl-4">
              {tax.excludedLines.map((ex) => (
                <li key={ex.id}>
                  <strong>{ex.title}</strong>
                  {ex.excludedReason ? ` — ${ex.excludedReason}` : " (Excluded)"}
                  {ex.specs?.length ? ` (${ex.specs.join("; ")})` : ""}
                </li>
              ))}
              {(invoice.excludedNotes || []).map((note, idx) => (
                <li key={`note-${idx}`}>{note}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Bottom Split: Words & Bank Details + Totals */}
        <div className="grid grid-cols-1 md:grid-cols-12 border-t border-slate-200 bg-slate-50/40">
          <div className="md:col-span-7 p-6 sm:px-8 space-y-4 md:border-r border-slate-200 text-xs">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Total In Words
              </p>
              <p className="font-bold italic text-slate-800 mt-0.5">{tax.totalInWords}</p>
            </div>

            {invoice.notes ? (
              <p className="text-slate-700 bg-white border border-slate-200 rounded-lg px-3 py-2">{invoice.notes}</p>
            ) : (
              <p className="text-slate-600">
                Thanks for choosing {COMPANY_BILLING_INFO.legalName} for your journey.
              </p>
            )}

            <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-1 text-[11px] text-slate-600">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#004d5e] mb-1">
                Bank Account Details
              </p>
              <p>
                <strong>Account Name:</strong> {COMPANY_BILLING_INFO.bank.accountName}
              </p>
              <p>
                <strong>Account Number:</strong>{" "}
                <span className="font-mono font-semibold text-slate-800">
                  {COMPANY_BILLING_INFO.bank.accountNumber}
                </span>{" "}
                ({COMPANY_BILLING_INFO.bank.accountType})
              </p>
              <p>
                <strong>Customer ID:</strong> {COMPANY_BILLING_INFO.bank.customerId} ·{" "}
                <strong>IFSC Code:</strong>{" "}
                <span className="font-mono font-semibold text-slate-800">
                  {COMPANY_BILLING_INFO.bank.ifsc}
                </span>
              </p>
              <p>
                <strong>Bank:</strong> {COMPANY_BILLING_INFO.bank.bankName} ·{" "}
                <strong>Branch:</strong> {COMPANY_BILLING_INFO.bank.branch}
              </p>
            </div>
          </div>

          <div className="md:col-span-5 p-6 sm:px-8 space-y-2 text-xs bg-white border-t md:border-t-0 border-slate-200">
            <div className="flex justify-between items-center py-1 text-slate-600">
              <span>
                Sub Total{" "}
                {tax.hasInclusive ? "(Taxable Value)" : tax.hasExclusive ? "(Tax Exclusive)" : ""}
              </span>
              <span className="font-mono font-semibold text-slate-800">{fmtInr2(tax.subTotal)}</span>
            </div>

            {tax.isInterState
              ? tax.taxSlabs.map((slab) => (
                  <div key={`igst-${slab.gstRate}`} className="flex justify-between items-center py-1 text-slate-600">
                    <span>IGST ({slab.igstRate}%)</span>
                    <span className="font-mono">{fmtInr2(slab.igstAmount)}</span>
                  </div>
                ))
              : tax.taxSlabs.map((slab) => (
                  <div key={`gst-${slab.gstRate}`} className="space-y-1">
                    <div className="flex justify-between items-center py-0.5 text-slate-600">
                      <span>CGST ({slab.cgstRate}%)</span>
                      <span className="font-mono">{fmtInr2(slab.cgstAmount)}</span>
                    </div>
                    <div className="flex justify-between items-center py-0.5 text-slate-600">
                      <span>SGST ({slab.sgstRate}%)</span>
                      <span className="font-mono">{fmtInr2(slab.sgstAmount)}</span>
                    </div>
                  </div>
                ))}

            {tax.tcsRate > 0 && tax.tcsAmount > 0 && (
              <div className="flex justify-between items-center py-1 text-slate-600">
                <span>TCS ({tax.tcsRate}%)</span>
                <span className="font-mono">{fmtInr2(tax.tcsAmount)}</span>
              </div>
            )}

            <div className="flex justify-between items-center py-2.5 border-t border-slate-200 font-extrabold text-sm text-slate-900">
              <span>Total</span>
              <span className="font-mono">₹{fmtInr2(tax.grandTotal)}</span>
            </div>

            <div className="flex justify-between items-center py-1 text-emerald-700 font-semibold">
              <span>Payment Made</span>
              <span className="font-mono">(-) {fmtInr2(tax.paymentMade)}</span>
            </div>

            <div className="flex justify-between items-center py-2.5 px-3 rounded-lg bg-[#004d5e]/5 border border-[#004d5e]/15 font-extrabold text-sm text-[#004d5e]">
              <span>Balance Due</span>
              <span className="font-mono">₹{fmtInr2(tax.balanceDue)}</span>
            </div>
            {tax.excessPaid > 0 && (
              <div className="flex justify-between items-center py-1 text-emerald-700 font-bold text-xs">
                <span>Excess Paid / Credit</span>
                <span className="font-mono">₹{fmtInr2(tax.excessPaid)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-100 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>
            {COMPANY_BILLING_INFO.legalName} · GSTIN {COMPANY_BILLING_INFO.gstin}
          </span>
          <span>Computer generated Tax Invoice · Valid for official accounting</span>
        </div>
      </div>
    </div>
  );
}
