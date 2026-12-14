"use client";

import { useEffect, useState } from "react";
import {
  AdminTaxInvoiceData,
  AdminTaxLineCategory,
  AdminTaxLineItem,
  AdminTaxMode,
  CATEGORY_HSN_SAC_DEFAULTS,
  COMPANY_BILLING_INFO,
  INDIAN_STATES,
  computeAdminTaxSummary,
  mergeTaxInvoiceData,
} from "@/lib/taxInvoice";
import { formatDate } from "@/lib/utils";
import { Download, Printer, Plus, Trash2, RefreshCw, Save, Ban, CheckCircle2 } from "lucide-react";

function fmtInr2(val: number): string {
  return (Number(val) || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

interface AdminTaxInvoicePanelProps {
  /** Freshly generated invoice draft derived from current Booking/Operations data */
  defaultDraft: AdminTaxInvoiceData;
  /** Optional saved taxInvoice snapshot persisted on Operation/Booking */
  savedConfig?: Partial<AdminTaxInvoiceData> | null;
  /** Optional persist callback to save overrides to backend */
  onSave?: (invoiceData: AdminTaxInvoiceData) => Promise<void>;
  /** Optional context label (e.g., Booking vs Operations) */
  contextLabel?: string;
}

export function AdminTaxInvoicePanel({
  defaultDraft,
  savedConfig,
  onSave,
  contextLabel,
}: AdminTaxInvoicePanelProps) {
  const [invoice, setInvoice] = useState<AdminTaxInvoiceData>(() =>
    mergeTaxInvoiceData(defaultDraft, savedConfig)
  );
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [newExclusionText, setNewExclusionText] = useState("");

  // Keep live paymentMade synced when payments change on the page
  useEffect(() => {
    setInvoice((prev) => ({
      ...prev,
      paymentMade: defaultDraft.paymentMade,
      tripRef: prev.tripRef || defaultDraft.tripRef,
      destination: prev.destination || defaultDraft.destination,
    }));
  }, [defaultDraft.paymentMade, defaultDraft.tripRef, defaultDraft.destination]);

  const tax = computeAdminTaxSummary(invoice);

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      const { generateTaxInvoicePdf } = await import("@/lib/generateTaxInvoicePdf");
      await generateTaxInvoicePdf(invoice);
    } catch (err) {
      console.error("Failed to generate Tax Invoice PDF:", err);
      alert("Failed to generate Tax Invoice PDF.");
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleSave = async () => {
    if (!onSave) return;
    setSavingConfig(true);
    setSaveMessage(null);
    try {
      await onSave(invoice);
      setSaveMessage("Tax invoice settings saved!");
      setTimeout(() => setSaveMessage(null), 3000);
    } catch (err: any) {
      alert(err?.message || "Failed to save tax invoice settings.");
    } finally {
      setSavingConfig(false);
    }
  };

  const handleResetFromLiveData = () => {
    if (!confirm("Reset invoice line items, excluded items & billing amounts back to live Booking/Operations data?")) {
      return;
    }
    setInvoice(defaultDraft);
  };

  const updateLine = (lineId: string, patch: Partial<AdminTaxLineItem>) => {
    setInvoice((prev) => ({
      ...prev,
      lines: prev.lines.map((l) => (l.id === lineId ? { ...l, ...patch } : l)),
    }));
  };

  const removeLine = (lineId: string) => {
    setInvoice((prev) => ({
      ...prev,
      lines: prev.lines.filter((l) => l.id !== lineId),
    }));
  };

  const handleAddLine = () => {
    const id = `line-custom-${Date.now()}`;
    setInvoice((prev) => ({
      ...prev,
      lines: [
        ...prev.lines,
        {
          id,
          category: "custom",
          title: "Additional Travel Service / Expense",
          specs: ["Custom expense or add-on item"],
          hsnSac: CATEGORY_HSN_SAC_DEFAULTS.custom.code,
          qty: 1,
          qtyUnit: "Item",
          sellingAmount: 0,
          gstRate: 5,
          taxMode: "inclusive",
          excluded: false,
        },
      ],
    }));
  };

  const applyGlobalTaxMode = (gstRate: number, taxMode: AdminTaxMode) => {
    setInvoice((prev) => ({
      ...prev,
      lines: prev.lines.map((l) =>
        l.excluded ? l : { ...l, gstRate, taxMode }
      ),
    }));
  };

  const handleAddExcludedNote = () => {
    const trimmed = newExclusionText.trim();
    if (!trimmed) return;
    setInvoice((prev) => ({
      ...prev,
      excludedNotes: [...(prev.excludedNotes || []), trimmed],
    }));
    setNewExclusionText("");
  };

  return (
    <div className="space-y-4">
      {/* ─── GST & TAX INVOICE LIVE EDITOR ─── */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
              GST &amp; Tax Invoice Settings {contextLabel ? `(${contextLabel})` : ""}
            </p>
            <p className="text-[11px] text-slate-400">
              Review all expenses (Flights, Hotels, Transfers, Activities, Visa, Insurance), exclusions, Place of Supply &amp; GST/TCS before sending to client.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleResetFromLiveData}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200 cursor-pointer"
              title="Re-sync line items from live Booking / Operations data"
            >
              <RefreshCw size={13} /> Sync Live Data
            </button>
            {onSave && (
              <button
                type="button"
                disabled={savingConfig}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 text-white text-xs font-semibold hover:bg-cyan-700 disabled:opacity-60 cursor-pointer"
              >
                <Save size={13} /> {savingConfig ? "Saving..." : saveMessage ? "✓ Saved" : "Save Invoice"}
              </button>
            )}
            <button
              type="button"
              disabled={downloadingPdf}
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-60 cursor-pointer shadow-xs"
            >
              <Download size={14} /> {downloadingPdf ? "Generating PDF..." : "Download Tax Invoice PDF"}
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

        {/* Invoice Metadata Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Invoice #</label>
            <input
              type="text"
              value={invoice.invoiceNumber}
              onChange={(e) => setInvoice((p) => ({ ...p, invoiceNumber: e.target.value }))}
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Place of Supply</label>
            <select
              value={invoice.placeOfSupply}
              onChange={(e) => setInvoice((p) => ({ ...p, placeOfSupply: e.target.value }))}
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
              onChange={(e) => setInvoice((p) => ({ ...p, customerGstin: e.target.value.toUpperCase() }))}
              placeholder="e.g. 27ABCDE1234F1Z5"
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-mono uppercase"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Trip / Booking Ref</label>
            <input
              type="text"
              value={invoice.tripRef}
              onChange={(e) => setInvoice((p) => ({ ...p, tripRef: e.target.value.toUpperCase() }))}
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-mono uppercase"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Invoice Date</label>
            <input
              type="date"
              value={invoice.invoiceDate}
              onChange={(e) => setInvoice((p) => ({ ...p, invoiceDate: e.target.value }))}
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Due Date</label>
            <input
              type="date"
              value={invoice.dueDate}
              onChange={(e) => setInvoice((p) => ({ ...p, dueDate: e.target.value }))}
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Payment Terms</label>
            <input
              type="text"
              value={invoice.terms}
              onChange={(e) => setInvoice((p) => ({ ...p, terms: e.target.value }))}
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">TCS % (Overseas Packages)</label>
            <select
              value={invoice.tcsRate || 0}
              onChange={(e) => setInvoice((p) => ({ ...p, tcsRate: Number(e.target.value) || 0 }))}
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
            >
              <option value={0}>0% (No TCS)</option>
              <option value={5}>5% TCS</option>
              <option value={20}>20% TCS</option>
            </select>
          </div>
        </div>

        {/* Bill To Details Override */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Bill To Name</label>
            <input
              type="text"
              value={invoice.customerName}
              onChange={(e) => setInvoice((p) => ({ ...p, customerName: e.target.value }))}
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Billing Address (Optional)</label>
            <input
              type="text"
              value={invoice.billingAddress || ""}
              onChange={(e) => setInvoice((p) => ({ ...p, billingAddress: e.target.value }))}
              placeholder="City, State, PIN..."
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Payment Made (₹)</label>
            <input
              type="number"
              min={0}
              value={invoice.paymentMade}
              onChange={(e) => setInvoice((p) => ({ ...p, paymentMade: Number(e.target.value) || 0 }))}
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-mono"
            />
          </div>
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
                onClick={handleAddLine}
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
                    <div className="sm:col-span-2">
                      <label className="text-[9px] text-slate-400 uppercase block mb-0.5">Tax Mode</label>
                      <select
                        value={curMode}
                        disabled={curGst === 0 || Boolean(line.excluded)}
                        onChange={(e) => updateLine(line.id, { taxMode: e.target.value as AdminTaxMode })}
                        className="w-full px-2 py-1 border border-slate-200 rounded bg-white text-xs disabled:opacity-50"
                      >
                        <option value="inclusive">Inclusive</option>
                        <option value="exclusive">Exclusive</option>
                        <option value="none">No Tax</option>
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
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={(line.specs || []).join(" | ")}
                      onChange={(e) =>
                        updateLine(line.id, {
                          specs: e.target.value
                            .split("|")
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="Line item details separated by | (e.g. Flight sector | Hotel room | Dates)"
                      className="w-full px-2 py-1 border border-slate-200 rounded bg-white text-[11px] text-slate-600"
                    />
                    {line.excluded && (
                      <input
                        type="text"
                        value={line.excludedReason || ""}
                        onChange={(e) => updateLine(line.id, { excludedReason: e.target.value })}
                        placeholder="Exclusion reason (e.g. Booked directly by client)"
                        className="w-full px-2 py-1 border border-amber-300 rounded bg-white text-[11px] text-amber-900"
                      />
                    )}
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
                      setInvoice((p) => ({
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

            <p className="text-slate-600">
              Thanks for choosing {COMPANY_BILLING_INFO.legalName} for your journey.
            </p>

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
