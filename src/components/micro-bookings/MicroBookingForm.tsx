"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ImagePlus,
  Loader2,
  Plus,
  Save,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import {
  AirlineBrandMeta,
  AirlineLogoBadge,
  POPULAR_AIRLINE_PRESETS,
  getAllAirlines,
  loadCustomAirlines,
  saveCustomAirline,
} from "@/components/micro-bookings/airlineLogos";
import { ServiceIcon } from "@/components/micro-bookings/MicroVoucherModal";
import {
  HSN_SAC_DEFAULTS,
  MicroServiceType,
  MicroTraveller,
  SERVICE_CONFIG,
} from "@/components/micro-bookings/mockData";

/**
 * Customer / Quote-facing specs only — matches how Packages & Custom Itineraries separate
 * package/quote creation from Post-Sales Ops execution (vendors, costs, confirmations, payments, GST invoice).
 */
const QUOTE_SERVICE_FIELDS: Record<
  MicroServiceType,
  { key: string; label: string; placeholder: string; required?: boolean; options?: string[] }[]
> = {
  flight: [
    { key: "airline", label: "Airline Name", placeholder: "e.g. VietJet Air / IndiGo", required: true },
    { key: "flightNumber", label: "Flight Number", placeholder: "e.g. VJ 511 / VZ 983", required: true },
    { key: "aircraft", label: "Aircraft (Optional)", placeholder: "e.g. Airbus A321" },
    { key: "from", label: "Departure Airport & Terminal", placeholder: "e.g. Mumbai (CSIA T2)", required: true },
    { key: "to", label: "Arrival Airport & Terminal", placeholder: "e.g. Hanoi (Noibai T2)", required: true },
    { key: "schedule", label: "Timing (Dep → Arr)", placeholder: "e.g. 04:15 → 10:00", required: true },
    { key: "stops", label: "Stops", placeholder: "Non Stop", options: ["Non Stop", "1 Stop", "2 Stops"] },
    { key: "duration", label: "Total Duration", placeholder: "e.g. 4h 15m / 8h 35m" },
    { key: "layover", label: "Layover / Stop Details (Optional)", placeholder: "e.g. 3h 00m Layover in Bangkok" },
    { key: "cabinBaggage", label: "Cabin Baggage", placeholder: "e.g. 7 Kgs / Adult" },
    { key: "checkinBaggage", label: "Check-In Baggage", placeholder: "e.g. 30 Kgs / Adult" },
    { key: "cabinClass", label: "Cabin Class", placeholder: "e.g. Economy / Eco" },
    { key: "fareRule", label: "Fare Rule", placeholder: "e.g. Non-Refundable / Dynamic Fare" },
  ],
  hotel: [
    { key: "hotelName", label: "Hotel / Resort Name", placeholder: "e.g. JW Marriott Marquis", required: true },
    { key: "city", label: "City / Destination", placeholder: "e.g. Business Bay, Dubai", required: true },
    { key: "checkIn", label: "Check-In Date & Time", placeholder: "e.g. 27 Dec 2026 (03:00 PM)", required: true },
    { key: "checkOut", label: "Check-Out Date & Time", placeholder: "e.g. 30 Dec 2026 (12:00 PM)", required: true },
    { key: "roomCategories", label: "Room Categories & Count", placeholder: "e.g. 1x Deluxe Family King + Extra Bed", required: true },
    { key: "mealPlan", label: "Meal Plan", placeholder: "e.g. CP (Daily Breakfast)" },
    { key: "nights", label: "Total Nights", placeholder: "e.g. 3 Nights" },
  ],
  activity: [
    { key: "activityName", label: "Activity / Sightseeing Title", placeholder: "e.g. Burj Khalifa At The Top", required: true },
    { key: "venue", label: "Venue / Pickup Point", placeholder: "e.g. Dubai Mall Lower Ground", required: true },
    { key: "date", label: "Activity Date", placeholder: "e.g. 28 Dec 2026", required: true },
    { key: "timeSlot", label: "Time Slot", placeholder: "e.g. 05:30 PM – 07:00 PM", required: true },
    { key: "inclusions", label: "Inclusions", placeholder: "e.g. Fast-track entry, Level 124 & 125, Wi-Fi" },
  ],
  train: [
    { key: "trainNameNo", label: "Train Name & Number", placeholder: "e.g. 20643 Vande Bharat Exp", required: true },
    { key: "from", label: "Boarding Station", placeholder: "e.g. Chennai Central (MAS)", required: true },
    { key: "to", label: "Destination Station", placeholder: "e.g. Coimbatore Jn (CBE)", required: true },
    { key: "schedule", label: "Departure → Arrival Schedule", placeholder: "e.g. 14 Dec · 02:15 PM → 08:15 PM", required: true },
    { key: "travelClass", label: "Class", placeholder: "e.g. Executive Chair (EC)", required: true },
  ],
  cab: [
    {
      key: "transportMode",
      label: "Transport Mode",
      placeholder: "Select mode...",
      required: true,
      options: [
        "Private Car / SUV",
        "AC Bus / Volvo Coach",
        "Ferry / Speed Boat",
        "Shared Vehicle (SIC)",
        "Tempo Traveller / Minibus",
      ],
    },
    { key: "vehicleType", label: "Vehicle / Vessel / Coach Type", placeholder: "e.g. Innova Crysta / Makruzz Ferry / Volvo B11R", required: true },
    { key: "sharingType", label: "Allocation Type", placeholder: "e.g. Private / Shared SIC / Reserved Seats" },
    { key: "pickup", label: "Pickup / Boarding Point", placeholder: "e.g. Haddo Jetty / Dubai Airport T3", required: true },
    { key: "drop", label: "Drop-off / Arrival Point", placeholder: "e.g. Havelock Jetty / Hotel Lobby", required: true },
    { key: "dateTime", label: "Schedule (Date & Time)", placeholder: "e.g. 21 Dec 2026 · 08:00 AM → 09:30 AM", required: true },
  ],
};

interface DraftServiceRow {
  uid: string;
  existingId?: string;
  serviceType: MicroServiceType;
  serviceDate: string;
  sellingPrice: string;
  logoUrl: string;
  optionGroup: string;
  details: Record<string, string>;
}

function makeEmptyService(type: MicroServiceType = "flight"): DraftServiceRow {
  const defaultSell: Record<MicroServiceType, string> = {
    flight: "21500",
    hotel: "29000",
    activity: "6200",
    train: "5600",
    cab: "4500",
  };
  return {
    uid: `ROW-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    serviceType: type,
    serviceDate: new Date().toISOString().split("T")[0],
    sellingPrice: defaultSell[type],
    logoUrl: "",
    optionGroup: "Primary Itinerary",
    details: {},
  };
}

type MicroFormTab = "client" | "basic" | "services";
type ServiceSubTab = "all" | MicroServiceType;

export function MicroBookingForm({ operationId }: { operationId?: string }) {
  const router = useRouter();
  const isEdit = Boolean(operationId);

  const [loadingInitial, setLoadingInitial] = useState(isEdit);
  const [operationCode, setOperationCode] = useState("");
  const [activeTab, setActiveTab] = useState<MicroFormTab>("client");
  const [serviceSubTab, setServiceSubTab] = useState<ServiceSubTab>("all");
  const [bookingMode, setBookingMode] = useState<"booking" | "quote">("quote");
  const [customAirlines, setCustomAirlines] = useState<AirlineBrandMeta[]>(() => loadCustomAirlines());
  const [logoCreatorIdx, setLogoCreatorIdx] = useState<number | null>(null);
  const [newAirlineName, setNewAirlineName] = useState("");
  const [newAirlineCode, setNewAirlineCode] = useState("");
  const [newAirlineColor, setNewAirlineColor] = useState("#D91B23");
  const [newAirlineLogoUrl, setNewAirlineLogoUrl] = useState("");

  const [bookingTitle, setBookingTitle] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [salespersonId, setSalespersonId] = useState("");
  const [salesStaff, setSalesStaff] = useState<{ _id: string; firstName: string; lastName: string }[]>([]);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");

  const [travellers, setTravellers] = useState<MicroTraveller[]>([
    { id: "T-1", name: "", type: "adult", age: 32, idNumber: "" },
  ]);

  const [services, setServices] = useState<DraftServiceRow[]>([makeEmptyService("flight")]);
  const [sourceEnquiryId, setSourceEnquiryId] = useState<string | null>(null);
  const [sourceEnquiryCode, setSourceEnquiryCode] = useState<string>("");

  useEffect(() => {
    api.get("/users/staff?department=sales").then((res) => {
      const list = res?.data || res || [];
      if (Array.isArray(list)) setSalesStaff(list);
    }).catch(() => {});
  }, []);

  // Edit mode loader
  useEffect(() => {
    if (!operationId) return;
    setLoadingInitial(true);
    api.get(`/operations/${operationId}`).then((res) => {
      const d = res?.data || res;
      const op = d?.operation;
      if (!op) {
        setSubmitError("Micro booking/quote not found.");
        return;
      }
      setOperationCode(op.operationId || "");
      const meta = op.microMeta || {};
      setBookingMode(meta.bookingMode === "booking" ? "booking" : "quote");
      setBookingTitle(meta.title || op.destination || "");
      const lead = op.customers?.[0] || op.customer || {};
      setGuestPhone(lead.phone || "");
      setGuestEmail(lead.email || "");
      if (op.salesperson?._id) setSalespersonId(op.salesperson._id);
      setNotes(op.notes || meta.notes || "");

      if (Array.isArray(meta.travellers) && meta.travellers.length > 0) {
        setTravellers(
          meta.travellers.map((t: any, idx: number) => ({
            id: t.id || `T-${idx + 1}`,
            name: t.name || "",
            type: t.type === "child" || t.type === "infant" ? t.type : "adult",
            age: t.age,
            idNumber: t.idNumber || t.passportNumber || "",
            phone: t.phone,
          }))
        );
      } else if (lead.name) {
        setTravellers([{ id: "T-1", name: lead.name, type: "adult", phone: lead.phone }]);
      }

      const loadedRows: DraftServiceRow[] = [];
      (d.transports || []).forEach((tr: any) => {
        const sType: MicroServiceType = tr.type === "train" ? "train" : tr.type === "flight" ? "flight" : "cab";
        const leg = tr.legs?.[0] || {};
        loadedRows.push({
          uid: tr._id,
          existingId: tr._id,
          serviceType: sType,
          serviceDate: (tr.serviceDate || leg.date || op.travelDates?.start || "").toString().split("T")[0] || "",
          sellingPrice: String(tr.sellingPrice ?? 0),
          logoUrl: tr.logoUrl || "",
          optionGroup: tr.optionGroup || "Primary Itinerary",
          details: {
            ...(tr.details || {}),
            ...(sType === "flight"
              ? {
                  airline: tr.details?.airline || tr.airline || leg.airline || "",
                  flightNumber: tr.details?.flightNumber || tr.flightNumber || leg.flightNumber || "",
                  from: tr.details?.from || leg.from || "",
                  to: tr.details?.to || leg.to || "",
                }
              : sType === "train"
              ? {
                  trainNameNo: tr.details?.trainNameNo || tr.airline || tr.title || "",
                  from: tr.details?.from || leg.from || "",
                  to: tr.details?.to || leg.to || "",
                }
              : {
                  pickup: tr.details?.pickup || leg.from || "",
                  drop: tr.details?.drop || leg.to || "",
                  vehicleType: tr.details?.vehicleType || leg.vehicleType || "",
                }),
          },
        });
      });

      (d.accommodations || []).forEach((acc: any) => {
        loadedRows.push({
          uid: acc._id,
          existingId: acc._id,
          serviceType: "hotel",
          serviceDate: (acc.serviceDate || acc.checkIn || op.travelDates?.start || "").toString().split("T")[0] || "",
          sellingPrice: String(acc.sellingPrice ?? 0),
          logoUrl: "",
          optionGroup: acc.optionGroup || "Primary Itinerary",
          details: {
            ...(acc.details || {}),
            hotelName: acc.details?.hotelName || acc.name || "",
            city: acc.details?.city || acc.area || "",
            roomCategories: acc.details?.roomCategories || acc.roomCategory || "",
            mealPlan: acc.details?.mealPlan || acc.mealPlan || "",
          },
        });
      });

      (d.activities || []).forEach((act: any) => {
        loadedRows.push({
          uid: act._id,
          existingId: act._id,
          serviceType: "activity",
          serviceDate: (act.serviceDate || act.date || op.travelDates?.start || "").toString().split("T")[0] || "",
          sellingPrice: String(act.sellingPrice ?? 0),
          logoUrl: "",
          optionGroup: act.optionGroup || "Primary Itinerary",
          details: {
            ...(act.details || {}),
            activityName: act.details?.activityName || act.title || "",
            inclusions: act.details?.inclusions || act.description || "",
          },
        });
      });

      if (loadedRows.length > 0) setServices(loadedRows);
    }).catch((err: any) => {
      setSubmitError(err?.message || "Failed to load micro booking details.");
    }).finally(() => setLoadingInitial(false));
  }, [operationId]);

  // Enquiry prefill (Create mode only)
  useEffect(() => {
    if (isEdit || typeof window === "undefined") return;
    const eqId = new URLSearchParams(window.location.search).get("enquiryId");
    if (!eqId) return;
    api.get(`/enquiries/${eqId}`).then((res) => {
      const match = res?.data || res;
      if (!match?._id) return;
      setSourceEnquiryId(match._id);
      setSourceEnquiryCode(match.enquiryId || match._id);
      const fullName = `${match.firstName || ""} ${match.lastName || ""}`.trim() || "Guest";
      setBookingTitle(match.packageName || match.destination || "");
      setGuestPhone(match.phone || "");
      setGuestEmail(match.email || "");
      if (match.assignedTo?._id) setSalespersonId(match.assignedTo._id);
      setNotes(match.message || "");
      const adults = Math.max(1, Number(match.adultCount || match.travellerCount || 1));
      const children = Math.max(0, Number(match.childCount || 0));
      const nextTravs: MicroTraveller[] = [
        { id: "T-1", name: fullName, type: "adult", age: 32, phone: match.phone },
        ...Array.from({ length: Math.max(0, adults - 1) }, (_, idx) => ({
          id: `T-A-${idx + 2}`,
          name: "",
          type: "adult" as const,
          age: 30,
        })),
        ...Array.from({ length: children }, (_, idx) => ({
          id: `T-C-${idx + 1}`,
          name: "",
          type: "child" as const,
          age: 9,
        })),
      ];
      setTravellers(nextTravs);
      const svcRaw = (Array.isArray(match.microServices) && match.microServices[0]) || "flight";
      const validSvc: MicroServiceType = (["flight", "hotel", "activity", "train", "cab"].includes(svcRaw) ? svcRaw : "flight") as MicroServiceType;
      const seed = makeEmptyService(validSvc);
      if (match.travelDate) {
        seed.serviceDate = String(match.travelDate).split("T")[0] || seed.serviceDate;
      }
      if (match.budget && Number(match.budget) > 0) seed.sellingPrice = String(match.budget);
      setServices([seed]);
    }).catch(() => {});
  }, [isEdit]);

  const totalSelling = services.reduce((s, r) => s + (Number(r.sellingPrice) || 0), 0);

  function addTraveller() {
    setTravellers((prev) => [
      ...prev,
      { id: `T-${Date.now()}`, name: "", type: "adult", age: 28, idNumber: "" },
    ]);
  }

  function updateTraveller(idx: number, patch: Partial<MicroTraveller>) {
    setTravellers((prev) => prev.map((t, i) => (i === idx ? { ...t, ...patch } : t)));
  }

  function removeTraveller(idx: number) {
    if (travellers.length <= 1) return;
    setTravellers((prev) => prev.filter((_, i) => i !== idx));
  }

  function addService(type: MicroServiceType) {
    setServices((prev) => [...prev, makeEmptyService(type)]);
    setActiveTab("services");
    if (serviceSubTab !== "all" && serviceSubTab !== type) {
      setServiceSubTab(type);
    }
  }

  function updateService(idx: number, patch: Partial<DraftServiceRow>) {
    setServices((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  }

  function updateServiceDetail(idx: number, key: string, val: string) {
    setServices((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, details: { ...s.details, [key]: val } } : s))
    );
  }

  function removeService(idx: number) {
    if (services.length <= 1) return;
    setServices((prev) => prev.filter((_, i) => i !== idx));
  }

  function buildServiceTitle(type: MicroServiceType, resolvedDetails: Record<string, string>): string {
    if (type === "flight") {
      return `${resolvedDetails.airline} ${resolvedDetails.flightNumber} · ${resolvedDetails.from} → ${resolvedDetails.to}`;
    }
    if (type === "hotel") {
      return `${resolvedDetails.hotelName}, ${resolvedDetails.city}`;
    }
    if (type === "activity") return resolvedDetails.activityName;
    if (type === "train") {
      return `${resolvedDetails.trainNameNo} · ${resolvedDetails.from} → ${resolvedDetails.to}`;
    }
    return `${resolvedDetails.transportMode ? resolvedDetails.transportMode + " · " : ""}${resolvedDetails.pickup} → ${resolvedDetails.drop}`;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitError("");
    setSaveSuccess("");

    const leadNameVal = travellers[0]?.name?.trim() || "";
    if (!leadNameVal) {
      setActiveTab("client");
      setSubmitError("Please enter the Lead Guest Name in Client & Guests.");
      return;
    }
    if (!guestPhone.trim()) {
      setActiveTab("client");
      setSubmitError("Please enter the Lead WhatsApp / Phone number in Client & Guests.");
      return;
    }
    for (let i = 0; i < services.length; i++) {
      const row = services[i];
      if (!row.serviceDate) {
        setActiveTab("services");
        setServiceSubTab("all");
        setSubmitError(`Service #${i + 1} (${SERVICE_CONFIG[row.serviceType].shortLabel}) needs a Travel / Service Date.`);
        return;
      }
    }

    setSubmitting(true);

    try {
      const cleanTravellers: MicroTraveller[] = travellers.map((t, idx) => ({
        id: t.id,
        name: t.name.trim() || (idx === 0 ? "Lead Guest" : `Guest ${idx + 1}`),
        type: t.type,
        age: t.age,
        idNumber: t.idNumber?.trim() || undefined,
        phone: idx === 0 ? guestPhone.trim() : t.phone,
      }));

      const builtServices = services.map((row) => {
        const resolvedDetails: Record<string, string> = {};
        QUOTE_SERVICE_FIELDS[row.serviceType].forEach((f) => {
          const raw = (row.details[f.key] || "").trim();
          if (raw) {
            resolvedDetails[f.key] = raw;
          } else if (f.options) {
            resolvedDetails[f.key] = f.options[0];
          } else if (f.required) {
            resolvedDetails[f.key] = f.placeholder.replace(/^e\.g\.\s*/i, "");
          }
        });
        if (row.serviceType === "flight") {
          const bag = [
            resolvedDetails.cabinBaggage ? `${resolvedDetails.cabinBaggage} Cabin` : "",
            resolvedDetails.checkinBaggage ? `${resolvedDetails.checkinBaggage} Check-in` : "",
          ]
            .filter(Boolean)
            .join(" + ");
          if (bag) resolvedDetails.baggage = bag;
        }
        const def = HSN_SAC_DEFAULTS[row.serviceType];
        return {
          existingId: row.existingId,
          serviceType: row.serviceType,
          title: buildServiceTitle(row.serviceType, resolvedDetails),
          serviceDate: row.serviceDate,
          sellingPrice: Number(row.sellingPrice) || 0,
          logoUrl: row.logoUrl.trim() || undefined,
          optionGroup: row.optionGroup || "Primary Itinerary",
          // Default HSN only for new items; existing Ops values preserved on PUT
          ...(row.existingId
            ? {}
            : {
                hsnSac: def.code,
                qty: row.serviceType === "cab" ? 1 : cleanTravellers.length,
                qtyUnit: def.unit,
                gstRate: def.defaultGstRate,
                taxMode: def.taxMode,
              }),
          details: resolvedDetails,
        };
      });

      const isCombo = builtServices.length > 1;
      const uniqueTypes = Array.from(new Set(builtServices.map((s) => SERVICE_CONFIG[s.serviceType].shortLabel)));
      const resolvedTitle =
        bookingTitle.trim() ||
        (isCombo
          ? `${uniqueTypes.join(" + ")} (${cleanTravellers.length} Guests)`
          : builtServices[0].title);

      const lead = cleanTravellers[0];

      if (isEdit && operationId) {
        await api.put(`/operations/micro/${operationId}`, {
          bookingMode,
          bookingTitle: resolvedTitle,
          guestName: lead.name,
          guestPhone: guestPhone.trim() || "+91 98000 00000",
          guestEmail: guestEmail.trim(),
          travellers: cleanTravellers,
          services: builtServices,
          salespersonId: salespersonId || undefined,
          notes: notes.trim() || undefined,
        });
        setSaveSuccess("Changes saved! Quote & Customer Link updated (existing Ops data preserved).");
        setSubmitting(false);
        return;
      }

      const res = await api.post("/operations/micro", {
        bookingMode,
        bookingTitle: resolvedTitle,
        guestName: lead.name,
        guestPhone: guestPhone.trim() || "+91 98000 00000",
        guestEmail: guestEmail.trim(),
        travellers: cleanTravellers,
        services: builtServices,
        salespersonId: salespersonId || undefined,
        initialPaid: 0,
        notes: notes.trim() || undefined,
        sourceEnquiryId: sourceEnquiryId || undefined,
      });

      const createdOpId = res?.data?.operation?._id;
      if (!createdOpId) {
        throw new Error("Micro booking created but no operation ID returned.");
      }
      router.push("/micro-bookings");
    } catch (err: any) {
      setSubmitError(err?.message || "Failed to save micro quote/booking. Please check inputs and try again.");
      setSubmitting(false);
    }
  }

  const formTabs: { id: MicroFormTab; label: string }[] = [
    { id: "client", label: `Client Info (${travellers.length})` },
    { id: "basic", label: "Basic Info & Price" },
    { id: "services", label: `Service Details (${services.length})` },
  ];

  const tabOrder: MicroFormTab[] = ["client", "basic", "services"];
  const currentTabIdx = tabOrder.indexOf(activeTab);

  const filteredServicesWithIndex = services
    .map((row, idx) => ({ row, idx }))
    .filter(({ row }) => serviceSubTab === "all" || row.serviceType === serviceSubTab);

  if (loadingInitial) {
    return (
      <div className="max-w-4xl mx-auto p-12 text-center text-sm text-slate-400">
        Loading micro booking details...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {sourceEnquiryId && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-2.5 text-xs text-indigo-900 flex items-center justify-between gap-2">
          <span>
            Creating Micro Proposal from Enquiry <strong className="font-mono">{sourceEnquiryCode || sourceEnquiryId}</strong> — guest roster &amp; dates pre-filled.
          </span>
          <Link href={`/enquiries/${sourceEnquiryId}`} className="font-bold text-indigo-700 hover:underline">
            Back to Enquiry
          </Link>
        </div>
      )}

      {/* Package / Custom Itinerary Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <Link
            href="/micro-bookings"
            className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600"
          >
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              {isEdit ? `Edit Micro ${operationCode || ""}` : "New Micro Booking"}
            </h1>
            <p className="text-sm text-slate-500">
              {isEdit
                ? "Edit customer-facing quote/services (vendors, costs, PNRs, payments & GST are managed in Ops)"
                : "Build a customer quote or booking — vendor costs, PNRs, payments & GST are managed post-sales in Ops"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {isEdit && operationId && (
            <Link
              href={`/operations/${operationId}`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              <ExternalLink size={13} /> Open Ops Options
            </Link>
          )}
          <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setBookingMode("quote")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                bookingMode === "quote"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Quotation Proposal
            </button>
            <button
              type="button"
              onClick={() => setBookingMode("booking")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                bookingMode === "booking"
                  ? "bg-cyan-600 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Confirmed Booking
            </button>
          </div>
        </div>
      </div>

      {/* Top Tabs (exact Package / Custom Itinerary style) */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl overflow-x-auto">
        {formTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === tab.id
                ? "bg-white text-slate-900 shadow-sm font-semibold"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} noValidate className="bg-white rounded-xl border border-slate-200 p-6 space-y-6">
        {submitError && (
          <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-xs font-semibold text-red-700 flex items-center justify-between gap-2">
            <span>{submitError}</span>
            <button type="button" onClick={() => setSubmitError("")} className="text-red-500 hover:text-red-700">
              <X size={14} />
            </button>
          </div>
        )}

        {saveSuccess && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-xs font-semibold text-emerald-800 flex flex-wrap items-center justify-between gap-2">
            <span>✓ {saveSuccess}</span>
            <div className="flex items-center gap-3">
              <Link href="/micro-bookings" className="underline font-bold">
                Back to Micro Bookings
              </Link>
              {operationId && (
                <Link href={`/operations/${operationId}`} className="underline font-bold">
                  Open Ops Options →
                </Link>
              )}
            </div>
          </div>
        )}

        {/* ── TAB 1: CLIENT INFO ── */}
        {activeTab === "client" && (
          <div className="space-y-5">
            <div className="p-4 bg-cyan-50 border border-cyan-200 rounded-xl">
              <p className="text-xs font-semibold text-cyan-800">
                Private proposal — visible to the client via your secure shareable quote &amp; payment link.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Lead WhatsApp / Phone *</label>
                <input
                  type="text"
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="+91 98114 55290"
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Client Email <span className="text-xs font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  type="email"
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="guest@email.com"
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                    <Users size={15} className="text-cyan-600" />
                    Travellers ({travellers.length} {travellers.length === 1 ? "Guest" : "Guests"})
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Add Adult, Child, or Infant guests
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addTraveller}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-50 text-cyan-700 border border-cyan-200 text-xs font-semibold hover:bg-cyan-100 cursor-pointer"
                >
                  <Plus size={14} /> Add Traveller
                </button>
              </div>

              <div className="space-y-2.5">
                {travellers.map((t, idx) => (
                  <div
                    key={t.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center p-3 rounded-xl bg-slate-50 border border-slate-200/80"
                  >
                    <div className="sm:col-span-4">
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                        {idx === 0 ? "Client / Lead Name *" : `Guest #${idx + 1} Name`}
                      </label>
                      <input
                        type="text"
                        value={t.name}
                        onChange={(e) => updateTraveller(idx, { name: e.target.value })}
                        placeholder={idx === 0 ? "e.g. Rajesh Sharma" : "Full Name"}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Type</label>
                      <select
                        value={t.type}
                        onChange={(e) => updateTraveller(idx, { type: e.target.value as any })}
                        className="w-full px-2.5 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                      >
                        <option value="adult">Adult</option>
                        <option value="child">Child</option>
                        <option value="infant">Infant</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Age</label>
                      <input
                        type="number"
                        min="0"
                        value={t.age ?? ""}
                        onChange={(e) =>
                          updateTraveller(idx, { age: e.target.value ? Number(e.target.value) : undefined })
                        }
                        placeholder="Age"
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                        Passport / ID (Optional)
                      </label>
                      <input
                        type="text"
                        value={t.idNumber || ""}
                        onChange={(e) => updateTraveller(idx, { idNumber: e.target.value })}
                        placeholder="Optional ID"
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end pt-4 sm:pt-5">
                      {travellers.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeTraveller(idx)}
                          className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          title="Remove Guest"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 2: BASIC INFO & PRICE ── */}
        {activeTab === "basic" && (
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Micro Quote / Booking Title <span className="text-xs font-normal text-slate-400">(optional — auto-generated from services if blank)</span>
              </label>
              <input
                type="text"
                value={bookingTitle}
                onChange={(e) => setBookingTitle(e.target.value)}
                placeholder="e.g. Dubai Return Flights + 3N Hotel + Sightseeing"
                className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Salesperson</label>
                <select
                  value={salespersonId}
                  onChange={(e) => setSalespersonId(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  <option value="">Select Salesperson (optional)...</option>
                  {salesStaff.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.firstName} {s.lastName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Quoted Customer Total</label>
                <div className="px-4 py-2.5 border border-slate-200 rounded-xl text-sm bg-slate-50 font-bold text-slate-800 flex items-center justify-between">
                  <span>{formatCurrency(totalSelling)}</span>
                  <span className="text-xs font-medium text-slate-500">
                    ₹{travellers.length > 0 ? Math.round(totalSelling / travellers.length).toLocaleString("en-IN") : totalSelling}/pax
                  </span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Notes / Inclusions Summary</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Customer-visible travel notes, fare validity, baggage rules, or special requests..."
                className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500 resize-none"
              />
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
              <span>
                Vendors, vendor costs, PNRs, confirmation numbers, payment collection &amp; GST tax invoices are handled post-sales in <strong>Ops</strong>.
              </span>
              <button
                type="button"
                onClick={() => setActiveTab("services")}
                className="px-3 py-1.5 rounded-lg bg-cyan-50 text-cyan-700 border border-cyan-200 font-semibold hover:bg-cyan-100 cursor-pointer"
              >
                Add / Edit Services →
              </button>
            </div>
          </div>
        )}

        {/* ── TAB 3: SERVICE DETAILS (PURE PACKAGE/QUOTE FIELDS) ── */}
        {activeTab === "services" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex gap-2 flex-wrap">
                {([
                  { id: "all", label: `All (${services.length})` },
                  { id: "flight", label: `Flights (${services.filter((s) => s.serviceType === "flight").length})` },
                  { id: "hotel", label: `Stay (${services.filter((s) => s.serviceType === "hotel").length})` },
                  { id: "train", label: `Trains (${services.filter((s) => s.serviceType === "train").length})` },
                  { id: "activity", label: `Activities (${services.filter((s) => s.serviceType === "activity").length})` },
                  { id: "cab", label: `Transfers (${services.filter((s) => s.serviceType === "cab").length})` },
                ] as { id: ServiceSubTab; label: string }[]).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setServiceSubTab(sub.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      serviceSubTab === sub.id
                        ? "bg-cyan-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:text-slate-800"
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(["flight", "hotel", "activity", "train", "cab"] as MicroServiceType[]).map((type) => {
                  const cfg = SERVICE_CONFIG[type];
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => addService(type)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-semibold hover:opacity-90 cursor-pointer ${cfg.badgeClass}`}
                    >
                      <Plus size={12} />
                      <ServiceIcon type={type} size={12} />
                      <span>Add {cfg.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredServicesWithIndex.length === 0 ? (
              <div className="border-2 border-dashed border-slate-200 rounded-xl p-8 text-center space-y-3">
                <p className="text-sm text-slate-500">
                  No {serviceSubTab !== "all" ? SERVICE_CONFIG[serviceSubTab].label : "services"} added in this tab yet.
                </p>
                {serviceSubTab !== "all" && (
                  <button
                    type="button"
                    onClick={() => addService(serviceSubTab)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-600 text-white text-xs font-semibold hover:bg-cyan-700 cursor-pointer"
                  >
                    <Plus size={14} /> Add {SERVICE_CONFIG[serviceSubTab].shortLabel}
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {filteredServicesWithIndex.map(({ row, idx }) => {
                  const cfg = SERVICE_CONFIG[row.serviceType];
                  const rowSell = Number(row.sellingPrice) || 0;

                  return (
                    <div
                      key={row.uid}
                      className="rounded-xl border border-slate-200 bg-slate-50/40 p-4 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200/70">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="w-6 h-6 rounded-full bg-cyan-600 text-white text-xs font-bold flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${cfg.iconBgClass}`}>
                            <ServiceIcon type={row.serviceType} size={14} />
                          </div>
                          <select
                            value={row.serviceType}
                            onChange={(e) =>
                              updateService(idx, {
                                serviceType: e.target.value as MicroServiceType,
                                details: {},
                              })
                            }
                            className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-bold text-slate-800 bg-white outline-none focus:ring-2 focus:ring-cyan-500"
                          >
                            {(["flight", "hotel", "activity", "train", "cab"] as MicroServiceType[]).map((t) => (
                              <option key={t} value={t}>
                                {SERVICE_CONFIG[t].label}
                              </option>
                            ))}
                          </select>
                          <select
                            value={row.optionGroup}
                            onChange={(e) => updateService(idx, { optionGroup: e.target.value })}
                            className="px-2.5 py-1.5 border border-indigo-200 rounded-lg text-xs font-semibold text-indigo-800 bg-indigo-50/70 outline-none"
                            title="Group segments into Quote Options / Alternatives"
                          >
                            <option value="Primary Itinerary">Primary Itinerary</option>
                            <option value="Option 1 (Recommended)">Option 1 (Recommended)</option>
                            <option value="Option 2 (Alternative)">Option 2 (Alternative)</option>
                            <option value="Option 3 (Alternative)">Option 3 (Alternative)</option>
                          </select>
                          <span className="text-[11px] font-semibold text-slate-600">
                            ₹{travellers.length > 0 ? Math.round(rowSell / travellers.length).toLocaleString("en-IN") : rowSell}/pax
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          {row.serviceType === "flight" && (
                            <button
                              type="button"
                              onClick={() => {
                                const optNext =
                                  row.optionGroup === "Primary Itinerary" || row.optionGroup === "Option 1 (Recommended)"
                                    ? "Option 2 (Alternative)"
                                    : "Option 3 (Alternative)";
                                setServices((prev) => [
                                  ...prev,
                                  {
                                    ...makeEmptyService("flight"),
                                    serviceDate: row.serviceDate,
                                    optionGroup: optNext,
                                    details: {
                                      ...row.details,
                                      airline: "",
                                      flightNumber: "",
                                    },
                                  },
                                ]);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold hover:bg-indigo-100 cursor-pointer"
                            >
                              <Plus size={12} /> Flight Option
                            </button>
                          )}
                          {services.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeService(idx)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 size={13} /> Remove
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Date & Customer Quoted Price */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">Travel / Service Date *</label>
                          <input
                            type="date"
                            value={row.serviceDate}
                            onChange={(e) => updateService(idx, { serviceDate: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">Customer Quoted Price (₹) *</label>
                          <input
                            type="number"
                            min="0"
                            value={row.sellingPrice}
                            onChange={(e) => updateService(idx, { sellingPrice: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                          />
                        </div>
                      </div>

                      {/* Airline Presets & Logo Picker (Flights) */}
                      {row.serviceType === "flight" && (
                        <div className="rounded-xl border border-cyan-100 bg-cyan-50/40 p-3 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <AirlineLogoBadge
                              airline={row.details.airline}
                              flightNumber={row.details.flightNumber}
                              logoUrl={row.logoUrl}
                              size="lg"
                              showName
                            />
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[11px] text-slate-500">
                                Pick airline or add custom carrier/logo
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  if (logoCreatorIdx === idx) {
                                    setLogoCreatorIdx(null);
                                  } else {
                                    setLogoCreatorIdx(idx);
                                    setNewAirlineName(row.details.airline || "");
                                    setNewAirlineCode("");
                                    setNewAirlineLogoUrl(row.logoUrl || "");
                                  }
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-cyan-300 text-cyan-800 text-[11px] font-bold hover:bg-cyan-50 cursor-pointer"
                              >
                                <ImagePlus size={13} /> {logoCreatorIdx === idx ? "Close Logo Form" : "+ Add New Airline / Logo"}
                              </button>
                            </div>
                          </div>

                          {logoCreatorIdx === idx && (
                            <div className="rounded-xl bg-white border border-cyan-200 p-3 space-y-2.5 text-xs">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-slate-800">Add Custom Airline &amp; Logo</span>
                                <button type="button" onClick={() => setLogoCreatorIdx(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                                  <X size={14} />
                                </button>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                                <input
                                  type="text"
                                  value={newAirlineName}
                                  onChange={(e) => setNewAirlineName(e.target.value)}
                                  placeholder="Airline Name (e.g. VietJet Air)"
                                  className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
                                />
                                <input
                                  type="text"
                                  maxLength={3}
                                  value={newAirlineCode}
                                  onChange={(e) => setNewAirlineCode(e.target.value.toUpperCase())}
                                  placeholder="Code (e.g. VJ)"
                                  className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-mono uppercase"
                                />
                                <input
                                  type="url"
                                  value={newAirlineLogoUrl}
                                  onChange={(e) => setNewAirlineLogoUrl(e.target.value)}
                                  placeholder="Logo Image URL (https://...)"
                                  className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs sm:col-span-2"
                                />
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer">
                                    <Upload size={12} /> Upload Logo File
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (!file) return;
                                        const reader = new FileReader();
                                        reader.onload = () => {
                                          if (typeof reader.result === "string") {
                                            setNewAirlineLogoUrl(reader.result);
                                          }
                                        };
                                        reader.readAsDataURL(file);
                                      }}
                                    />
                                  </label>
                                  <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
                                    Badge Color:
                                    <input
                                      type="color"
                                      value={newAirlineColor}
                                      onChange={(e) => setNewAirlineColor(e.target.value)}
                                      className="w-6 h-6 rounded border border-slate-200 cursor-pointer"
                                    />
                                  </label>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const cleanName = newAirlineName.trim();
                                    if (!cleanName) return;
                                    const cleanCode = (newAirlineCode.trim() || cleanName.slice(0, 2)).toUpperCase();
                                    const updated = saveCustomAirline({
                                      name: cleanName,
                                      code: cleanCode,
                                      primaryColor: newAirlineColor,
                                      accentColor: "#F5A623",
                                      localImage: newAirlineLogoUrl.trim() || undefined,
                                      aliases: [cleanName.toLowerCase(), cleanCode.toLowerCase()],
                                    });
                                    setCustomAirlines(updated);
                                    updateServiceDetail(idx, "airline", cleanName);
                                    updateService(idx, { logoUrl: newAirlineLogoUrl.trim() });
                                    if (!row.details.flightNumber) {
                                      updateServiceDetail(idx, "flightNumber", `${cleanCode} `);
                                    }
                                    setLogoCreatorIdx(null);
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-cyan-600 text-white font-bold hover:bg-cyan-700 cursor-pointer"
                                >
                                  Save &amp; Apply Airline
                                </button>
                              </div>
                            </div>
                          )}

                          <div className="flex flex-wrap gap-1.5">
                            {[...customAirlines, ...POPULAR_AIRLINE_PRESETS].map((preset) => {
                              const isSelected =
                                (row.details.airline || "").toLowerCase() === preset.name.toLowerCase();
                              return (
                                <button
                                  key={`${preset.code}-${preset.name}`}
                                  type="button"
                                  onClick={() => {
                                    updateServiceDetail(idx, "airline", preset.name);
                                    if (preset.localImage && preset.localImage.startsWith("data:")) {
                                      updateService(idx, { logoUrl: preset.localImage });
                                    } else {
                                      updateService(idx, { logoUrl: "" });
                                    }
                                    if (!row.details.flightNumber) {
                                      updateServiceDetail(idx, "flightNumber", `${preset.code} `);
                                    }
                                  }}
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                                    isSelected
                                      ? "bg-white border-cyan-500 text-cyan-800 shadow-2xs ring-1 ring-cyan-400"
                                      : "bg-white border-slate-200 text-slate-700 hover:border-cyan-300"
                                  }`}
                                >
                                  <AirlineLogoBadge airline={preset.name} logoUrl={preset.localImage} size="sm" />
                                  <span>{preset.name}</span>
                                </button>
                              );
                            })}
                          </div>
                          <datalist id="micro-airline-datalist">
                            {getAllAirlines().map((item) => (
                              <option key={`${item.code}-${item.name}`} value={item.name} />
                            ))}
                          </datalist>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-200/70">
                        {QUOTE_SERVICE_FIELDS[row.serviceType].map((field) => (
                          <div key={field.key}>
                            <label className="block text-xs font-medium text-slate-600 mb-1">
                              {field.label} {field.required ? "*" : ""}
                            </label>
                            {field.options ? (
                              <select
                                value={row.details[field.key] || field.options[0]}
                                onChange={(e) => updateServiceDetail(idx, field.key, e.target.value)}
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                              >
                                {field.options.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input
                                type="text"
                                list={row.serviceType === "flight" && field.key === "airline" ? "micro-airline-datalist" : undefined}
                                value={row.details[field.key] || ""}
                                onChange={(e) => updateServiceDetail(idx, field.key, e.target.value)}
                                placeholder={field.placeholder}
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                              />
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-600">
                Total Customer Quote across {services.length} service(s):
              </span>
              <span className="font-bold text-slate-900 text-sm">{formatCurrency(totalSelling)}</span>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
          <div className="flex items-center gap-2">
            {currentTabIdx > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab(tabOrder[currentTabIdx - 1])}
                className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <ChevronLeft size={14} /> Previous
              </button>
            )}
            {currentTabIdx < tabOrder.length - 1 && (
              <button
                type="button"
                onClick={() => setActiveTab(tabOrder[currentTabIdx + 1])}
                className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl border border-cyan-200 bg-cyan-50 text-xs font-semibold text-cyan-700 hover:bg-cyan-100 cursor-pointer"
              >
                Next: {formTabs[currentTabIdx + 1].label} <ChevronRight size={14} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <Link
              href={sourceEnquiryId ? `/enquiries/${sourceEnquiryId}` : "/micro-bookings"}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-cyan-600 text-white text-sm font-semibold hover:bg-cyan-700 transition-colors cursor-pointer disabled:opacity-50"
            >
              {submitting ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              {submitting
                ? isEdit ? "Saving..." : "Creating..."
                : isEdit
                ? "Save Changes"
                : bookingMode === "quote"
                ? "Create Micro Quote"
                : "Create Micro Booking"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
