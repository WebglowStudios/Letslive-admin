"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function MicroEnquiriesPipelineRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/enquiries/pipeline?category=micro");
  }, [router]);
  return (
    <div className="p-8 text-center text-sm text-slate-400">
      Redirecting to Sales Pipeline (Micro Leads)...
    </div>
  );
}
