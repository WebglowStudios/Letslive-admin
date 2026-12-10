"use client";

import {
  COMPANY_BILLING_INFO,
  MicroBookingRecord,
  computeMicroTaxSummary,
} from "./mockData";
import { formatDate } from "@/lib/utils";

function fmtInr2(val: number): string {
  return (Number(val) || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function MicroInvoiceCard({ booking }: { booking: MicroBookingRecord }) {
  const tax = computeMicroTaxSummary(booking);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden text-slate-900">
      {/* LetsLive Brand Accent Strip */}
      <div className="h-2 w-full bg-gradient-to-r from-[#004d5e] via-[#007a96] to-[#F5A623]" />

      {/* Header: Brand Logo/Address + TAX INVOICE Title */}
      <div className="p-6 sm:p-8 border-b border-slate-200 flex flex-col sm:flex-row sm:items-start justify-between gap-6 bg-gradient-to-b from-cyan-50/40 to-white">
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-white border border-slate-200/80 p-1.5 flex items-center justify-center shrink-0 shadow-xs">
            <img
              src="/logo.png"
              alt="Lets Live Tours"
              className="w-full h-full object-contain"
            />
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
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-800 uppercase tracking-wider">
            TEST PREVIEW · {booking.id}
          </div>
        </div>
      </div>

      {/* Metadata & Bill-To Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 border-b border-slate-200 bg-slate-50/50 text-xs">
        <div className="p-5 sm:px-8 space-y-1.5 md:border-r border-slate-200">
          <div className="flex justify-between gap-4">
            <span className="text-slate-500 font-medium">Invoice #</span>
            <span className="font-mono font-bold text-slate-900">{tax.invoiceNumber}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-500 font-medium">Invoice Date</span>
            <span className="font-semibold text-slate-800">{formatDate(tax.invoiceDate)}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-500 font-medium">Terms</span>
            <span className="font-semibold text-slate-800">{tax.terms}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-500 font-medium">Due Date</span>
            <span className="font-semibold text-slate-800">{formatDate(tax.dueDate)}</span>
          </div>
        </div>

        <div className="p-5 sm:px-8 space-y-1.5 border-t md:border-t-0 border-slate-200">
          <div className="flex justify-between gap-4">
            <span className="text-slate-500 font-medium">Place Of Supply</span>
            <span className="font-bold text-slate-900">{tax.placeOfSupply}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-500 font-medium">Trip / Booking Ref</span>
            <span className="font-mono font-bold text-[#004d5e]">{tax.tripPnr}</span>
          </div>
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
          <p className="text-base font-extrabold text-slate-900 mt-0.5">{booking.guestName}</p>
          <p className="text-xs text-slate-500">
            {booking.guestPhone}
            {booking.guestEmail ? ` · ${booking.guestEmail}` : ""}
          </p>
          {booking.billingAddress && (
            <p className="text-xs text-slate-500 mt-0.5">{booking.billingAddress}</p>
          )}
        </div>
        {booking.customerGstin && (
          <div className="text-left sm:text-right">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Customer GSTIN</p>
            <p className="text-xs font-mono font-bold text-slate-800 mt-0.5">{booking.customerGstin}</p>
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
              <tr key={line.service.id} className="align-top hover:bg-slate-50/70">
                <td className="py-3.5 px-3 text-center font-bold text-slate-500 border-r border-slate-100">
                  {line.index}
                </td>
                <td className="py-3.5 px-4 border-r border-slate-100 min-w-[230px]">
                  <p className="font-bold text-slate-900">{line.service.title}</p>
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

      {/* Bottom Split: Words & Bank Details + Totals */}
      <div className="grid grid-cols-1 md:grid-cols-12 border-t border-slate-200 bg-slate-50/40">
        <div className="md:col-span-7 p-6 sm:px-8 space-y-4 md:border-r border-slate-200 text-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Total In Words
            </p>
            <p className="font-bold italic text-slate-800 mt-0.5">{tax.totalInWords}</p>
          </div>

          <p className="text-slate-600">Thanks for choosing {COMPANY_BILLING_INFO.legalName} for your journey.</p>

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
              {tax.hasInclusive ? "(Tax Inclusive)" : tax.hasExclusive ? "(Tax Exclusive)" : ""}
            </span>
            <span className="font-mono font-semibold text-slate-800">{fmtInr2(tax.subTotal)}</span>
          </div>

          {tax.isInterState ? (
            tax.totalIgst > 0 && (
              <div className="flex justify-between items-center py-1 text-slate-600">
                <span>IGST ({tax.igstSummaryRate}%)</span>
                <span className="font-mono">{fmtInr2(tax.totalIgst)}</span>
              </div>
            )
          ) : (
            <>
              {tax.totalCgst > 0 && (
                <div className="flex justify-between items-center py-1 text-slate-600">
                  <span>CGST ({tax.cgstSummaryRate}%)</span>
                  <span className="font-mono">{fmtInr2(tax.totalCgst)}</span>
                </div>
              )}
              {tax.totalSgst > 0 && (
                <div className="flex justify-between items-center py-1 text-slate-600">
                  <span>SGST ({tax.sgstSummaryRate}%)</span>
                  <span className="font-mono">{fmtInr2(tax.totalSgst)}</span>
                </div>
              )}
            </>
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

      {/* Clean LetsLive Footer */}
      <div className="px-6 py-3 bg-slate-100 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <span>
          {COMPANY_BILLING_INFO.legalName} · GSTIN {COMPANY_BILLING_INFO.gstin}
        </span>
        <span className="font-semibold text-amber-700">
          Preview UI — GST calculations &amp; invoice numbering active once connected to live Finance backend
        </span>
      </div>
    </div>
  );
}
