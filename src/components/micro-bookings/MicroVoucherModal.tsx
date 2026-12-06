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
  Download,
  Star,
} from "lucide-react";
import {
  MicroBookingRecord,
  MicroServiceType,
  SERVICE_CONFIG,
  computeMicroFinancials,
  getServicesList,
  getTravellersList,
} from "./mockData";
import { buildMicroVoucherViewModel } from "./voucherLayout";
import { generateMicroVoucherPdf } from "@/lib/generateMicroVoucherPdf";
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

export function MicroVoucherPreviewCard({
  booking,
  serviceId,
}: {
  booking: MicroBookingRecord;
  serviceId?: string;
}) {
  const vm = buildMicroVoucherViewModel(booking, serviceId);

  return (
    <div
      className="rounded-2xl overflow-hidden shadow-lg border bg-white"
      style={{ borderColor: "#d4ecf0", color: "#0a1a1f" }}
    >
      {/* BAND 1: Scenic Hero Banner (matches Package PDF Cover aesthetic) */}
      <div
        className="relative h-56 sm:h-64 overflow-hidden bg-[#08151a]"
        style={{ borderBottom: "4px solid #F5A623" }}
      >
        <img
          src={vm.heroImage}
          alt={vm.headline}
          className="absolute inset-0 w-full h-full object-cover opacity-70"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = "none";
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to bottom, rgba(8,21,26,0.35) 0%, rgba(0,48,60,0.72) 100%)",
          }}
        />

        {/* Top Brand Row + QR */}
        <div className="relative z-10 px-6 pt-5 flex items-start justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className="px-3 py-1 rounded-md border text-xs font-extrabold tracking-widest uppercase text-white"
              style={{ backgroundColor: "rgba(8,21,26,0.65)", borderColor: "rgba(255,255,255,0.2)" }}
            >
              LET&apos;S LIVE <span style={{ color: "#F5A623" }}>TOURS</span>
            </div>
            <span
              className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider"
              style={{ backgroundColor: "#F5A623", color: "#0a1a1f" }}
            >
              Preview Voucher
            </span>
          </div>
          <QrSvgBlock seed={vm.qrSeed} size={58} />
        </div>

        {/* Lower Hero Title Overlay */}
        <div className="absolute bottom-4 left-6 right-6 z-10">
          <span
            className="inline-block px-3 py-1 rounded-full border text-[10px] font-bold uppercase tracking-wider text-white mb-2"
            style={{
              borderColor: "rgba(255,255,255,0.35)",
              backgroundColor: "rgba(8,21,26,0.55)",
            }}
          >
            {vm.badgeText}
          </span>
          <h3 className="text-xl sm:text-2xl font-extrabold text-white leading-tight">
            {vm.headline}
          </h3>
          <p className="text-xs sm:text-sm font-semibold mt-1 flex items-center gap-1.5" style={{ color: "#00AECC" }}>
            <span className="w-1.5 h-1.5 rounded-full inline-block shrink-0" style={{ backgroundColor: "#00AECC" }} />
            <span>{vm.subtitle}</span>
          </p>
        </div>
      </div>

      <div className="p-6 space-y-5 bg-white">
        {/* BAND 2: Price Hero Row + Right Stacked Reference Pills */}
        <div
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4"
          style={{ borderBottom: "1px solid #d4ecf0" }}
        >
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "#4a7a85" }}>
              Confirmed Service Total
            </p>
            <div className="text-3xl font-extrabold tracking-tight mt-0.5" style={{ color: "#004d5e" }}>
              {vm.priceText}
            </div>
            <p className="text-xs mt-1" style={{ color: "#1a3a42" }}>{vm.priceSubline}</p>
          </div>

          <div className="flex flex-col gap-2 sm:min-w-[230px]">
            {vm.rightPills.map((pill, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-4 px-3.5 py-2 rounded-lg text-xs"
                style={{
                  backgroundColor: "#f0fafa",
                  border: "1px solid #d4ecf0",
                  borderLeft: `3px solid ${idx === 0 ? "#F5A623" : "#00AECC"}`,
                }}
              >
                <span className="font-bold uppercase text-[10px]" style={{ color: "#4a7a85" }}>
                  {pill.label}
                </span>
                <span className="font-bold font-mono" style={{ color: "#004d5e" }}>
                  {pill.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* BAND 3: 4-Column Quick Spec Cards (Package PDF Glance Cards) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {vm.specs4.map((spec, idx) => (
            <div
              key={idx}
              className="rounded-lg p-3.5"
              style={{
                backgroundColor: "#f0fafa",
                border: "1px solid #d4ecf0",
                borderLeft: "3px solid #00AECC",
              }}
            >
              <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "#4a7a85" }}>
                {spec.label}
              </p>
              <p className="text-sm font-bold mt-1 break-words" style={{ color: "#004d5e" }}>
                {spec.value}
              </p>
            </div>
          ))}
        </div>

        {/* BAND 4: 2-Column Primary Service Cards */}
        <div>
          <div className="flex items-center gap-2 mb-2.5">
            <span className="w-5 h-1 rounded-full inline-block" style={{ backgroundColor: "#F5A623" }} />
            <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "#004d5e" }}>
              {vm.primarySectionTitle}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {vm.primaryCards.map((card, idx) => (
              <div
                key={idx}
                className="rounded-lg p-4 bg-white"
                style={{
                  border: "1px solid #d4ecf0",
                  borderLeft: "3px solid #F5A623",
                }}
              >
                <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "#007a96" }}>
                  {card.eyebrow}
                </p>
                <p className="text-sm font-bold mt-1" style={{ color: "#004d5e" }}>
                  {card.title}
                </p>
                <p className="text-xs mt-1" style={{ color: "#4a7a85" }}>
                  {card.subtitle}
                </p>
                {card.stars && (
                  <div className="flex items-center gap-1 mt-2" style={{ color: "#F5A623" }}>
                    {Array.from({ length: card.stars }).map((_, sIdx) => (
                      <Star key={sIdx} size={11} className="fill-current" />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* BAND 5: Wrapped Highlight / Inclusion Chips */}
        <div>
          <div className="flex items-center gap-2 mb-2.5">
            <span className="w-5 h-1 rounded-full inline-block" style={{ backgroundColor: "#F5A623" }} />
            <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "#004d5e" }}>
              {vm.chipsSectionTitle}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {vm.chips.map((chip, idx) => (
              <span
                key={idx}
                className="px-3 py-1.5 rounded-lg text-xs font-bold"
                style={{
                  backgroundColor: "#e0f5f7",
                  border: "1px solid #d4ecf0",
                  color: "#004d5e",
                }}
              >
                {chip}
              </span>
            ))}
          </div>
        </div>

        {/* BAND 6: 2-Column Bulleted Terms & Barcode Card */}
        <div>
          <div className="flex items-center gap-2 mb-2.5">
            <span className="w-5 h-1 rounded-full inline-block" style={{ backgroundColor: "#F5A623" }} />
            <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "#004d5e" }}>
              {vm.bulletsSectionTitle}
            </p>
          </div>
          <div
            className="rounded-xl p-4 space-y-4"
            style={{
              backgroundColor: "#f0fafa",
              border: "1px solid #d4ecf0",
            }}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs" style={{ color: "#1a3a42" }}>
              <ul className="space-y-1.5">
                {vm.bulletsLeft.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full shrink-0 mt-1.5" style={{ backgroundColor: "#F5A623" }} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <ul className="space-y-1.5">
                {vm.bulletsRight.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full shrink-0 mt-1.5" style={{ backgroundColor: "#00AECC" }} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div
              className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              style={{ borderTop: "1px solid #d4ecf0" }}
            >
              <p className="text-xs" style={{ color: "#4a7a85" }}>
                www.letslivetours.com · info@letslivetours.com · Pass:{" "}
                <span className="font-mono font-bold" style={{ color: "#004d5e" }}>
                  letslivetours.com/{booking.shortCode}
                </span>
              </p>
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="text-xs font-mono font-bold" style={{ color: "#004d5e" }}>
                  {booking.id}
                </span>
                <BarcodeSvgStrip seed={vm.refCode} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MicroClientMobileCard({ booking }: { booking: MicroBookingRecord }) {
  const cfg = SERVICE_CONFIG[booking.serviceType];
  const fin = computeMicroFinancials(booking);
  const services = getServicesList(booking);
  const travellers = getTravellersList(booking);
  const [copied, setCopied] = useState(false);

  const shortUrl = `https://letslivetours.com/${booking.shortCode}`;
  const summaryLabel = fin.isCombo ? `Combo (${services.length} services)` : cfg.shortLabel;
  const waText = `Hi ${booking.guestName}, your ${summaryLabel} booking (${booking.id}) for ${travellers.length} guest(s) is confirmed! View details & download your e-vouchers: ${shortUrl}`;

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
          <p className="font-bold text-slate-800">What guests see on mobile ({travellers.length} Guests · {services.length} Service{services.length > 1 ? "s" : ""}):</p>
          <ul className="list-disc pl-4 space-y-1">
            <li>Full traveller roster ({travellers.map((t) => t.name).join(", ")})</li>
            <li>Every bundled flight, hotel, activity, train &amp; cab confirmation code</li>
            <li>Scannable QR verification pass + consolidated &amp; individual PDF vouchers</li>
            <li>Remaining balance pay button via Razorpay link (if partial)</li>
          </ul>
        </div>
      </div>

      {/* Mobile Frame */}
      <div className="lg:col-span-6 flex justify-center">
        <div className="w-full max-w-[340px] rounded-[28px] border-4 border-slate-800 overflow-hidden shadow-lg bg-[#f0fafa]">
          <div className="px-4 py-3 text-white flex items-center justify-between" style={{ background: "#004d5e" }}>
            <div>
              <p className="text-[10px] font-bold tracking-wider uppercase" style={{ color: "#F5A623" }}>
                LetsLive Tours
              </p>
              <p className="text-xs text-cyan-100">
                {fin.isCombo ? `Multi-Service Pass (${services.length})` : "Mobile Travel Pass"}
              </p>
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
                {travellers.length} Guests · {booking.serviceDate}
              </p>
              <div className="flex flex-wrap gap-1 pt-1">
                {travellers.map((t) => (
                  <span key={t.id} className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-medium text-slate-700">
                    {t.name}
                  </span>
                ))}
              </div>
            </div>

            {/* Included Services List on Guest Phone */}
            <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Included Services ({services.length})
              </p>
              <div className="space-y-1.5">
                {services.map((srv) => {
                  const sCfg = SERVICE_CONFIG[srv.serviceType];
                  return (
                    <div key={srv.id} className="p-2 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-slate-800 truncate">{srv.title}</p>
                        <p className="text-[10px] text-slate-500">{sCfg.shortLabel} · Ref: {srv.referenceCode}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => generateMicroVoucherPdf(booking, srv.id)}
                        className="px-2 py-1 rounded bg-cyan-50 text-cyan-700 text-[10px] font-bold shrink-0 cursor-pointer hover:bg-cyan-100"
                      >
                        PDF
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-3">
              <div className="text-xs">
                <p className="font-bold text-slate-800 flex items-center gap-1">
                  <QrCode size={13} className="text-cyan-700" /> Quick Verification
                </p>
                <p className="text-slate-500 mt-0.5">Present at check-in / counter</p>
              </div>
              <QrSvgBlock seed={booking.id + fin.primaryRef} size={58} />
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Total Quote</span>
                <span className="font-bold text-slate-800">{formatCurrency(fin.sellingTotal)}</span>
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
              <button
                type="button"
                onClick={() => generateMicroVoucherPdf(booking)}
                className="w-full py-2 rounded-xl text-center text-xs font-bold text-white cursor-pointer"
                style={{ background: "#004d5e" }}
              >
                Download Consolidated Voucher PDF
              </button>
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
  initialServiceId,
  onClose,
}: {
  booking: MicroBookingRecord;
  initialMode?: "voucher" | "client";
  initialServiceId?: string;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<"voucher" | "client">(initialMode);
  const [selectedServiceId, setSelectedServiceId] = useState<string | undefined>(initialServiceId);
  const [downloading, setDownloading] = useState(false);
  const services = getServicesList(booking);

  async function handleDownloadPdf() {
    setDownloading(true);
    try {
      await generateMicroVoucherPdf(booking, selectedServiceId);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 sticky top-0 bg-white z-20">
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
              <>
                <button
                  type="button"
                  disabled={downloading}
                  onClick={handleDownloadPdf}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600 text-white hover:bg-cyan-700 disabled:opacity-60 cursor-pointer"
                >
                  <Download size={13} /> {downloading ? "Generating..." : "Download PDF"}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Printer size={13} /> Print
                </button>
              </>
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

        <div className="p-5 space-y-4">
          {mode === "voucher" && services.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5 pb-1">
              <span className="text-xs font-semibold text-slate-500 mr-1">Voucher Scope:</span>
              <button
                type="button"
                onClick={() => setSelectedServiceId(undefined)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  !selectedServiceId
                    ? "bg-cyan-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                Consolidated Combo ({services.length})
              </button>
              {services.map((srv) => (
                <button
                  key={srv.id}
                  type="button"
                  onClick={() => setSelectedServiceId(srv.id)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    selectedServiceId === srv.id
                      ? "bg-cyan-600 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <ServiceIcon type={srv.serviceType} size={12} />
                  <span>{SERVICE_CONFIG[srv.serviceType].shortLabel}: {srv.referenceCode}</span>
                </button>
              ))}
            </div>
          )}

          {mode === "voucher" ? (
            <MicroVoucherPreviewCard booking={booking} serviceId={selectedServiceId} />
          ) : (
            <MicroClientMobileCard booking={booking} />
          )}
        </div>
      </div>
    </div>
  );
}
