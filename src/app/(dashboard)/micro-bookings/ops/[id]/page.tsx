"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

export default function MicroOpDetailRedirectPage() {
  const router = useRouter();
  const params = useParams();
  const id = String(params?.id || "");
  useEffect(() => {
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(id);
    const qs = typeof window !== "undefined" ? window.location.search : "";
    if (isObjectId) {
      router.replace(`/operations/${id}${qs}`);
    } else {
      router.replace("/operations?category=micro");
    }
  }, [id, router]);
  return (
    <div className="p-8 text-center text-sm text-slate-400">
      Redirecting to Operation Detail...
    </div>
  );
}
