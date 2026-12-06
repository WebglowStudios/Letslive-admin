"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { MicroClientWebViewCard } from "@/components/micro-bookings/MicroVoucherModal";
import {
  INITIAL_MICRO_BOOKINGS,
  MicroBookingRecord,
  loadPreviewMicroBookings,
} from "@/components/micro-bookings/mockData";

export default function MicroBookingFrontendPreviewPage() {
  const params = useParams();
  const id = decodeURIComponent(String(params?.id || ""));
  const [booking, setBooking] = useState<MicroBookingRecord | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const list = loadPreviewMicroBookings();
    const matched =
      list.find((b) => b.id === id) ||
      INITIAL_MICRO_BOOKINGS.find((b) => b.id === id) ||
      null;
    setBooking(matched);
    setReady(true);
  }, [id]);

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white text-sm text-slate-500">
        Loading client booking preview...
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white gap-3 p-6 text-center">
        <p className="text-lg font-bold text-slate-900">Booking Preview Not Found</p>
        <p className="text-sm text-slate-500">
          No sample micro booking matches &ldquo;{id}&rdquo;.
        </p>
        <Link
          href="/micro-bookings"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-slate-900 text-white"
        >
          <ArrowLeft size={14} /> Back to Micro Bookings
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Slim Testing Preview Ribbon */}
      <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
        <span>
          <strong>CLIENT FRONTEND PREVIEW (TESTING)</strong> · Responsive view mirroring{" "}
          <span className="font-mono">letslivetours.com/{booking.shortCode}</span> across desktop, tablet &amp; mobile
        </span>
        <Link
          href={`/micro-bookings/ops/${booking.id}`}
          className="inline-flex items-center gap-1 font-bold text-amber-950 hover:underline"
        >
          <ArrowLeft size={12} /> Back to Admin Ops
        </Link>
      </div>

      <MicroClientWebViewCard booking={booking} fullPage />

      <footer className="border-t border-slate-200 bg-slate-50 py-6 text-center text-xs text-slate-500">
        Lets Live Tours · www.letslivetours.com · Support: +91 77700 88466 · info@letslivetours.com
      </footer>
    </div>
  );
}
