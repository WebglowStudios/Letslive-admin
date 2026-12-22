"use client";

import { useParams } from "next/navigation";
import { MicroBookingForm } from "@/components/micro-bookings/MicroBookingForm";

export default function EditMicroBookingPage() {
  const params = useParams();
  const id = String(params?.id || "");
  return <MicroBookingForm operationId={id} />;
}
