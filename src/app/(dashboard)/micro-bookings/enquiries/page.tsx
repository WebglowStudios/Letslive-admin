"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function MicroEnquiriesRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/enquiries?category=micro");
  }, [router]);
  return (
    <div className="p-8 text-center text-sm text-slate-400">
      Redirecting to Enquiries (Micro Leads)...
    </div>
  );
}
