"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

export default function MicroEnquiryDetailRedirectPage() {
  const router = useRouter();
  const params = useParams();
  const id = String(params?.id || "");
  useEffect(() => {
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(id);
    if (isObjectId) {
      router.replace(`/enquiries/${id}`);
    } else {
      router.replace("/enquiries?category=micro");
    }
  }, [id, router]);
  return (
    <div className="p-8 text-center text-sm text-slate-400">
      Redirecting to Enquiry Detail...
    </div>
  );
}
