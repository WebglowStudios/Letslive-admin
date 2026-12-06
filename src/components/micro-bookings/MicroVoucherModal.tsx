"use client";

import { useState } from "react";
import {
  Plane,
  Building2,
  Ticket,
  TrainFront,
  Car,
  X,
  Printer,
  Smartphone,
  FileText,
  Copy,
  Check,
  QrCode,
} from "lucide-react";
import {
  MicroBookingRecord,
  MicroServiceType,
  SERVICE_CONFIG,
  computeMicroFinancials,
} from "./mockData";
import { formatCurrency } from "@/lib/utils";

export function ServiceIcon({ type, size = 16 }: { type: MicroServiceType; size?: number }) {
  switch (type) {
    case "flight":
      return <Plane size={size} />;
    case "hotel":
      return <Building2 size={size} />;
    case "activity":
      return <Ticket size={size} />;
    case "train":
      return <TrainFront size={size} />;
    case "cab":
      return <Car size={size} />;
  }
}

export function QrSvgBlock({ seed, size = 76 }: { seed: string; size?: number }) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = ((hash << 5) - hash + seed.charCodeAt(i)) | 0;
  }
  const cells = 9;
  const cellSize = size / cells;
  const rects: { x: number; y: number; w: number; fill: string }[] = [];

  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const isFinder = (r < 3 && c < 3) || (r < 3 && c >= cells - 3) || (r >= cells - 3 && c < 3);
      const bit = ((hash >> ((r * 3 + c) % 28)) ^ (r * 7 + c * 13)) & 1;
      if (isFinder || bit) {
        rects.push({
          x: c * cellSize,
          y: r * cellSize,
          w: cellSize - 0.6,
          fill: isFinder ? "#004d5e" : "#0f172a",
        });
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="bg-white p-1.5 rounded-lg border border-slate-200 shrink-0"
    >
      {rects.map((rect, idx) => (
        <rect
          key={idx}
          x={rect.x}
          y={rect.y}
          width={rect.w}
          height={rect.w}
          rx={1}
          fill={rect.fill}
        />
      ))}
    </svg>
  );
}

export function BarcodeSvgStrip({ seed }: { seed: string }) {
  const bars: { x: number; w: number }[] = [];
  let x = 2;
  for (let i = 0; i < 32; i++) {
    const w = ((seed.charCodeAt(i % seed.length) + i) % 3) + 1.2;
    bars.push({ x, w });
    x += w + 2.2;
  }
  const totalW = Math.ceil(x);
  return (
    <svg width={totalW} height={28} viewBox={`0 0 ${totalW} 28`} className="bg-white px-1 rounded">
      {bars.map((b, i) => (
        <rect key={i} x={b.x} y={2} width={b.w} height={24} fill="#0f172a" />
      ))}
    </svg>
  );
}

export function MicroVoucherPreviewCard({ booking }: { booking: MicroBookingRecord }) {
  const cfg = SERVICE_CONFIG[booking.serviceType];
  const fin = computeMicroFinancials(booking);

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
      {/* Brand Header */}
      <div
        className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-white"
        style={{ background: "#004d5e", borderBottom: "4px solid #F5A623" }}
      >
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-widest" style={{ color: "#F5A623" }}>
              LetsLive Tours · {cfg.shortLabel} Voucher
            </span>
            <span className="px-2 py-0.5 rounded bg-amber-400/20 text-amber-200 text-[10px] font-bold uppercase">
              Preview Sample
            </span>
          </div>
          <h3 className="text-lg font-bold mt-1">{booking.title}</h3>
          <p className="text-xs text-cyan-100 mt-1">
            Ref: <span className="font-mono font-bold">{booking.id}</span> · Guest: {booking.guestName} ({booking.pax} Pax)
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right">
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-emerald-500 text-white">
              {booking.status.replace("-", " ")}
            </span>
            <p className="text-xs font-mono text-cyan-100 mt-1.5">{fin.primaryRef}</p>
          </div>
          <QrSvgBlock seed={booking.id + fin.primaryRef} size={72} />
        </div>
      </div>

      {/* Details Grid */}
      <div className="p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {Object.entries(booking.details).map(([key, val]) => (
            <div key={key} className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {key.replace(/([A-Z])/g, " $1")}
              </p>
              <p className="text-sm font-semibold text-slate-800 mt-0.5 break-words">{val || "—"}</p>
            </div>
          ))}
        </div>

        {/* Payment & Support Footer */}
        <div className="p-4 rounded-xl bg-cyan-50/60 border border-cyan-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 text-xs text-slate-700">
            <p className="font-bold text-cyan-900 uppercase tracking-wider text-[11px]">
              Payment &amp; Concierge Summary
            </p>
            <p>
              Total: <strong>{formatCurrency(booking.sellingPrice)}</strong> · Paid:{" "}
              <strong className="text-emerald-700">{formatCurrency(fin.paid)}</strong> · Pending:{" "}
              <strong className={fin.pending > 0 ? "text-amber-700" : "text-emerald-700"}>
                {formatCurrency(fin.pending)}
              </strong>
            </p>
            <p className="text-slate-500">
              24/7 Support: +91 77700 88466 · info@letslivetours.com · www.letslivetours.com
            </p>
          </div>
          <div className="flex flex-col items-end shrink-0">
            <BarcodeSvgStrip seed={fin.primaryRef} />
            <span className="text-[10px] font-mono text-slate-400 mt-1">{booking.id}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MicroClientMobileCard({ booking }: { booking: MicroBookingRecord }) {
  const cfg = SERVICE_CONFIG[booking.serviceType];
  const fin = computeMicroFinancials(booking);
  const [copied, setCopied] = useState(false);

  const shortUrl = `https://letslivetours.com/${booking.shortCode}`;
  const waText = `Hi ${booking.guestName}, your ${cfg.shortLabel} booking (${booking.id}) is confirmed! View details & download your e-voucher: ${shortUrl}`;

  function handleCopy(text: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-6 space-y-3">
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Short Mobile Client Link (Preview)
          </p>
          <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2">
            <span className="text-xs sm:text-sm font-mono font-semibold text-cyan-700 truncate">
              {shortUrl}
            </span>
            <button
              type="button"
              onClick={() => handleCopy(shortUrl)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-cyan-50 text-cyan-700 text-xs font-semibold hover:bg-cyan-100 cursor-pointer shrink-0"
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <button
            type="button"
            onClick={() => handleCopy(waText)}
            className="w-full py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer"
          >
            Copy Ready-to-Send WhatsApp Message
          </button>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2 text-xs text-slate-600">
          <p className="font-bold text-slate-800">What guests see on mobile:</p>
          <ul className="list-disc pl-4 space-y-1">
            <li>Live confirmation status &amp; reference ({fin.primaryRef})</li>
            <li>Scannable QR ticket / hotel check-in pass</li>
            <li>Remaining balance pay button via Razorpay link (if partial)</li>
            <li>One-tap branded PDF Voucher download</li>
          </ul>
        </div>
      </div>

      {/* Mobile Frame */}
      <div className="lg:col-span-6 flex justify-center">
        <div className="w-full max-w-[330px] rounded-[28px] border-4 border-slate-800 overflow-hidden shadow-lg bg-[#f0fafa]">
          <div className="px-4 py-3 text-white flex items-center justify-between" style={{ background: "#004d5e" }}>
            <div>
              <p className="text-[10px] font-bold tracking-wider uppercase" style={{ color: "#F5A623" }}>
                LetsLive Tours
              </p>
              <p className="text-xs text-cyan-100">Mobile Travel Pass</p>
            </div>
            <span className="text-[11px] font-mono bg-white/15 px-2 py-0.5 rounded">{booking.id}</span>
          </div>

          <div className="p-3.5 space-y-3">
            <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-700">
                  {booking.status.replace("-", " ")}
                </span>
                <span className="text-xs font-mono font-bold text-cyan-800">{fin.primaryRef}</span>
              </div>
              <p className="text-sm font-bold text-slate-900 leading-snug">{booking.title}</p>
              <p className="text-xs text-slate-500">
                {booking.guestName} · {booking.pax} Guests · {booking.serviceDate}
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-3">
              <div className="text-xs">
                <p className="font-bold text-slate-800 flex items-center gap-1">
                  <QrCode size={13} className="text-cyan-700" /> Quick Verification
                </p>
                <p className="text-slate-500 mt-0.5">Present at check-in / counter</p>
              </div>
              <QrSvgBlock seed={booking.id + fin.primaryRef} size={62} />
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Service Total</span>
                <span className="font-bold text-slate-800">{formatCurrency(booking.sellingPrice)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Paid</span>
                <span className="font-bold text-emerald-700">{formatCurrency(fin.paid)}</span>
              </div>
              {fin.pending > 0 && (
                <div className="flex justify-between pt-1 border-t border-slate-100">
                  <span className="font-bold text-slate-800">Balance Due</span>
                  <span className="font-bold text-amber-600">{formatCurrency(fin.pending)}</span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div
                className="w-full py-2 rounded-xl text-center text-xs font-bold text-white"
                style={{ background: "#004d5e" }}
              >
                Download Branded PDF Voucher
              </div>
              {fin.pending > 0 && (
                <div
                  className="w-full py-2 rounded-xl text-center text-xs font-bold text-slate-900"
                  style={{ background: "#F5A623" }}
                >
                  Pay Remaining {formatCurrency(fin.pending)}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MicroVoucherModal({
  booking,
  initialMode = "voucher",
  onClose,
}: {
  booking: MicroBookingRecord;
  initialMode?: "voucher" | "client";
  onClose: () => void;
}) {
  const [mode, setMode] = useState<"voucher" | "client">(initialMode);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 sticky top-0 bg-white z-10">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold px-2 py-1 rounded bg-slate-100 text-slate-700">
              {booking.id}
            </span>
            <div className="flex gap-1 bg-slate-100 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setMode("voucher")}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  mode === "voucher" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
                }`}
              >
                <FileText size={13} /> PDF Voucher
              </button>
              <button
                type="button"
                onClick={() => setMode("client")}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  mode === "client" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
                }`}
              >
                <Smartphone size={13} /> Client Mobile Link
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {mode === "voucher" && (
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600 text-white hover:bg-cyan-700 cursor-pointer"
              >
                <Printer size={13} /> Print / Save Preview PDF
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="p-5">
          {mode === "voucher" ? (
            <MicroVoucherPreviewCard booking={booking} />
          ) : (
            <MicroClientMobileCard booking={booking} />
          )}
        </div>
      </div>
    </div>
  );
}
