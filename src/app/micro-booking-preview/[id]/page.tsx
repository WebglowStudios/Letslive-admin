"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

export default function MicroClientPreviewRedirectPage() {
  const router = useRouter();
  const params = useParams();
  const id = String(params?.id || "");
  useEffect(() => {
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(id);
    if (isObjectId && typeof window !== "undefined") {
      const qs = window.location.search || "";
      const envUrl = process.env.NEXT_PUBLIC_FRONTEND_URL;
      const base = envUrl && !envUrl.includes("localhost")
        ? envUrl.replace(/\/$/, "")
        : "https://letslivetours.com";
      window.location.replace(`${base}/micro-booking/${id}${qs}`);
    } else {
      router.replace("/operations?category=micro");
    }
  }, [id, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6 text-sm text-slate-500">
      Redirecting to Customer Micro Booking View...
    </div>
  );
}
