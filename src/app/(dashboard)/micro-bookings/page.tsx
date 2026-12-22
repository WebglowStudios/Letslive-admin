"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function MicroBookingsRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/operations?category=micro");
  }, [router]);
  return (
    <div className="p-8 text-center text-sm text-slate-400">
      Redirecting to Post-Sales Operations (Micro Bookings)...
    </div>
  );
}
