"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  EyeOff,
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
import { buildMicroClientPayUrl, buildMicroWhatsAppUrl } from "@/lib/clientPayLink";
import ListInput from "@/components/ui/ListInput";
import DayActivitiesInput, { DayActivityItem } from "@/components/ui/DayActivitiesInput";
import ImageUpload, { MultiImageUpload } from "@/components/ui/ImageUpload";
import TimePicker from "@/components/ui/TimePicker";
import AirportSelect from "@/components/ui/AirportSelect";
import TemplateControls from "@/components/ui/TemplateControls";
import {
  AirlineBrandMeta,
  AirlineLogoBadge,
  POPULAR_AIRLINE_PRESETS,
  getAllAirlines,
  loadCustomAirlines,
  saveCustomAirlineGlobally,
  subscribeCustomAirlines,
  syncCustomAirlinesFromServer,
} from "@/components/micro-bookings/airlineLogos";
import {
  HSN_SAC_DEFAULTS,
  MicroServiceType,
  MicroTraveller,
  SERVICE_CONFIG,
} from "@/components/micro-bookings/mockData";

interface HotelOptionItem {
  optionId: string;
  isDefault?: boolean;
  name: string;
  rating?: string;
  roomType?: string;
  priceDifference: number;
  remark?: string;
}

interface RoomCategoryItem {
  roomType: string;
  rooms: number;
}

interface TransferLegItem {
  from: string;
  to: string;
  stops: string[];
  transferType: string;
  vehicleType: string;
}

interface FlightSegmentItem {
  date: string;
  airline: string;
  flightNumber: string;
  from: string;
  to: string;
  departure: string;
  arrival: string;
  layoverDuration?: string;
  duration?: string;
}

function parseHmMinutes(hm?: string): number | null {
  const m = String(hm || "").trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

function formatMinutesAsHm(totalMins: number | null): string {
  if (totalMins === null || totalMins < 0) return "";
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

function computeDurationMinutes(
  startDate?: string,
  startHm?: string,
  endDate?: string,
  endHm?: string
): number | null {
  const s = parseHmMinutes(startHm);
  const e = parseHmMinutes(endHm);
  if (s === null || e === null) return null;
  let dayOffsetMins = 0;
  if (startDate && endDate) {
    const sd = new Date(`${startDate}T00:00:00`);
    const ed = new Date(`${endDate}T00:00:00`);
    if (!isNaN(sd.getTime()) && !isNaN(ed.getTime())) {
      const days = Math.round((ed.getTime() - sd.getTime()) / 86400000);
      if (days > 0) dayOffsetMins = days * 1440;
    }
  }
  let diff = e - s + dayOffsetMins;
  if (diff < 0) diff += 1440;
  return diff;
}

function formatHmDiff(startHm?: string, endHm?: string, startDate?: string, endDate?: string): string {
  return formatMinutesAsHm(computeDurationMinutes(startDate, startHm, endDate, endHm));
}

function computeAutoFlightDuration(serviceDate: string | undefined, details: Record<string, any> | undefined): string {
  if (!details) return "";
  const leg1Mins = computeDurationMinutes(serviceDate, details.departure, serviceDate, details.arrival);
  const conn: FlightSegmentItem[] = Array.isArray(details.connectingSegments) ? details.connectingSegments : [];
  if (conn.length === 0) {
    return formatMinutesAsHm(leg1Mins);
  }

  let totalMins = leg1Mins ?? 0;
  let hasCompleteChain = leg1Mins !== null;
  let prevDate = serviceDate;
  let prevArr = details.arrival;

  for (const seg of conn) {
    const segDate = seg.date || prevDate;
    const layMins = computeDurationMinutes(prevDate, prevArr, segDate, seg.departure);
    const segMins = computeDurationMinutes(segDate, seg.departure, segDate, seg.arrival);
    if (layMins === null || segMins === null) {
      hasCompleteChain = false;
      break;
    }
    totalMins += layMins + segMins;
    prevDate = segDate;
    prevArr = seg.arrival;
  }

  if (hasCompleteChain && totalMins > 0) {
    return formatMinutesAsHm(totalMins);
  }
  return formatMinutesAsHm(leg1Mins);
}

function syncAutoFlightMetrics(
  prevRow: DraftServiceRow,
  nextRow: DraftServiceRow,
  manualDurationEdit = false
): DraftServiceRow {
  if (nextRow.serviceType !== "flight") return nextRow;
  const prevDetails = prevRow.details || {};
  const nextDetails = { ...(nextRow.details || {}) };
  const prevConn: FlightSegmentItem[] = Array.isArray(prevDetails.connectingSegments) ? prevDetails.connectingSegments : [];
  const nextConn: FlightSegmentItem[] = Array.isArray(nextDetails.connectingSegments) ? nextDetails.connectingSegments : [];

  if (!manualDurationEdit) {
    const prevAuto = computeAutoFlightDuration(prevRow.serviceDate, prevDetails);
    const nextAuto = computeAutoFlightDuration(nextRow.serviceDate, nextDetails);
    const currentDur = (nextDetails.duration || nextDetails.layover || "").trim();
    if (nextAuto && (!currentDur || currentDur === prevAuto)) {
      nextDetails.duration = nextAuto;
      nextDetails.layover = nextConn.length > 0 ? nextAuto : "";
    } else if (nextConn.length === 0 && nextDetails.layover && nextDetails.layover === prevAuto) {
      nextDetails.layover = "";
    }
  }

  if (nextConn.length > 0) {
    nextDetails.connectingSegments = nextConn.map((seg, sIdx) => {
      const prevSeg = prevConn[sIdx];
      const oldPrevArr = sIdx === 0 ? prevDetails.arrival : prevConn[sIdx - 1]?.arrival;
      const oldPrevDate = sIdx === 0 ? prevRow.serviceDate : (prevConn[sIdx - 1]?.date || prevRow.serviceDate);
      const oldPrevAirport = sIdx === 0 ? prevDetails.to : prevConn[sIdx - 1]?.to;
      const oldAutoLay = formatHmDiff(oldPrevArr, prevSeg?.departure, oldPrevDate, prevSeg?.date || oldPrevDate);
      const oldDefaultNote = oldAutoLay ? `${oldAutoLay} layover${oldPrevAirport ? ` · ${oldPrevAirport}` : ""}` : "";

      const newPrevArr = sIdx === 0 ? nextDetails.arrival : nextConn[sIdx - 1]?.arrival;
      const newPrevDate = sIdx === 0 ? nextRow.serviceDate : (nextConn[sIdx - 1]?.date || nextRow.serviceDate);
      const newPrevAirport = sIdx === 0 ? nextDetails.to : nextConn[sIdx - 1]?.to;
      const newAutoLay = formatHmDiff(newPrevArr, seg.departure, newPrevDate, seg.date || newPrevDate);
      const newDefaultNote = newAutoLay ? `${newAutoLay} layover${newPrevAirport ? ` · ${newPrevAirport}` : ""}` : "";

      const segFlightDur = formatHmDiff(seg.departure, seg.arrival, seg.date || newPrevDate, seg.date || newPrevDate);
      const curLayNote = (seg.layoverDuration || "").trim();
      const shouldSyncNote =
        Boolean(newDefaultNote) &&
        (!curLayNote || curLayNote === oldDefaultNote) &&
        seg.layoverDuration === prevSeg?.layoverDuration;

      return {
        ...seg,
        ...(segFlightDur ? { duration: segFlightDur } : {}),
        ...(shouldSyncNote ? { layoverDuration: newDefaultNote } : {}),
      };
    });
  }

  return { ...nextRow, details: nextDetails };
}

interface DraftServiceRow {
  uid: string;
  existingId?: string;
  serviceType: MicroServiceType;
  serviceDate: string;
  sellingPrice: string;
  logoUrl: string;
  optionGroup: string;
  details: Record<string, any>;
}

function calculateAgeFromDob(dobStr?: string): number | undefined {
  if (!dobStr) return undefined;
  const birthDate = new Date(dobStr);
  if (isNaN(birthDate.getTime())) return undefined;
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
  return age >= 0 ? age : undefined;
}

function splitNameParts(fullName?: string): { firstName: string; lastName: string } {
  const clean = String(fullName || "").trim();
  if (!clean) return { firstName: "", lastName: "" };
  const idx = clean.indexOf(" ");
  if (idx === -1) return { firstName: clean, lastName: "" };
  return {
    firstName: clean.slice(0, idx).trim(),
    lastName: clean.slice(idx + 1).trim(),
  };
}

function composeFullName(firstName?: string, lastName?: string, fallback = ""): string {
  const joined = [String(firstName || "").trim(), String(lastName || "").trim()].filter(Boolean).join(" ").trim();
  return joined || fallback;
}

type MicroPriceUnit = "person" | "group" | "couple" | "family";

function getPriceMultiplier(unit: MicroPriceUnit, pax: number): number {
  const safePax = Math.max(1, pax);
  if (unit === "person") return safePax;
  if (unit === "couple") return Math.max(1, Math.ceil(safePax / 2));
  return 1;
}

function addDaysYmd(ymd: string, days: number): string {
  if (!ymd || isNaN(days)) return ymd;
  const parts = ymd.split("-").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return ymd;
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + days));
  return dt.toISOString().split("T")[0];
}

function diffDaysYmd(startYmd: string, endYmd: string): number | null {
  const sParts = startYmd.split("-").map(Number);
  const eParts = endYmd.split("-").map(Number);
  if (sParts.length !== 3 || eParts.length !== 3 || sParts.some(isNaN) || eParts.some(isNaN)) return null;
  const sUtc = Date.UTC(sParts[0], sParts[1] - 1, sParts[2]);
  const eUtc = Date.UTC(eParts[0], eParts[1] - 1, eParts[2]);
  return Math.round((eUtc - sUtc) / (24 * 60 * 60 * 1000));
}

function makeEmptyService(type: MicroServiceType = "flight"): DraftServiceRow {
  const today = new Date().toISOString().split("T")[0];
  const initialDetails: Record<MicroServiceType, Record<string, any>> = {
    flight: {
      airline: "",
      flightNumber: "",
      from: "",
      to: "",
      departure: "",
      arrival: "",
      stops: "Non Stop",
      duration: "",
      layover: "",
      cabinBaggage: "7 Kgs",
      checkinBaggage: "15 Kgs",
      cabinClass: "Economy",
      fareRule: "",
      points: [] as string[],
    },
    train: {
      trainNameNo: "",
      from: "",
      to: "",
      departure: "",
      arrival: "",
      travelClass: "Executive Chair (EC)",
      points: [] as string[],
    },
    hotel: {
      hotelName: "",
      city: "",
      rating: "4-Star",
      nights: "3",
      checkIn: today,
      checkOut: addDaysYmd(today, 3),
      mealPlan: "CP (Breakfast)",
      roomCategories: [{ roomType: "Deluxe Room", rooms: 1 }] as RoomCategoryItem[],
      remark: "",
      showRemarkToCustomer: true,
      hasOptions: false,
      options: [] as HotelOptionItem[],
      images: [] as string[],
    },
    activity: {
      activityName: "",
      venue: "",
      timeSlot: "",
      activityItems: [] as DayActivityItem[],
      inclusionsList: [] as string[],
      images: [] as string[],
    },
    cab: {
      title: "",
      transportMode: "Private Transfer",
      vehicleType: "Innova Crysta",
      startDate: today,
      endDate: today,
      pickup: "",
      drop: "",
      legs: [{ from: "", to: "", stops: [], transferType: "Private Transfer", vehicleType: "SUV" }] as TransferLegItem[],
      detailPoints: [] as string[],
      images: [] as string[],
    },
    visa: {
      country: "",
      visaType: "Tourist E-Visa",
      entryType: "Single Entry",
      stayValidity: "30 Days Stay / 90 Days Validity",
      processingTime: "Standard (5–7 Working Days)",
      biometricsMode: "Online E-Visa — No Biometrics",
      vfsCity: "",
      checklist: [
        "Passport Front & Back Scan (min. 6 months validity)",
        "Recent Passport Photo (White Background, 80% face)",
        "Confirmed Return Flight & Hotel Reservation",
      ] as string[],
      disclaimer: "Visa approval & processing timelines remain at the sole discretion of the respective Embassy / Immigration authority.",
      images: [] as string[],
    },
    insurance: {
      insurer: "TATA AIG",
      planName: "Asia Travel Guard Plus",
      coverageAmount: "USD 50,000",
      region: "Worldwide (excl. USA & Canada)",
      startDate: today,
      endDate: today,
      deductible: "USD 100 Deductible",
      benefits: [
        "Emergency Medical & Hospitalization Expenses",
        "Medical Evacuation & Repatriation",
        "Trip Delay, Cancellation & Checked-In Baggage Loss",
        "Loss of Passport & Personal Documents Assistance",
      ] as string[],
      disclaimer: "Pre-existing disease coverage and claim limits apply as per insurer policy wordings.",
      images: [] as string[],
    },
    other: {
      serviceCategoryLabel: "International SIM / eSIM",
      serviceName: "",
      provider: "",
      validity: "",
      fulfilmentMode: "Digital QR / Email Delivery",
      deliverables: [] as string[],
      notes: "",
      images: [] as string[],
    },
  };
  return {
    uid: `ROW-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    serviceType: type,
    serviceDate: today,
    sellingPrice: "",
    logoUrl: "",
    optionGroup: "Primary Itinerary",
    details: initialDetails[type],
  };
}

function isUntouchedPlaceholderService(row: DraftServiceRow): boolean {
  if (row.existingId) return false;
  const d = row.details || {};
  switch (row.serviceType) {
    case "flight":
      return !String(d.airline || "").trim() && !String(d.flightNumber || "").trim() && !String(d.from || "").trim() && !String(d.to || "").trim();
    case "train":
      return !String(d.trainNameNo || "").trim() && !String(d.from || "").trim() && !String(d.to || "").trim();
    case "hotel":
      return !String(d.hotelName || "").trim() && !String(d.city || "").trim();
    case "activity":
      return !String(d.activityName || "").trim() && (!Array.isArray(d.activityItems) || d.activityItems.length === 0);
    case "cab": {
      const legs: TransferLegItem[] = Array.isArray(d.legs) ? d.legs : [];
      const hasLegData = legs.some((l) => String(l?.from || "").trim() || String(l?.to || "").trim());
      return !String(d.pickup || "").trim() && !String(d.drop || "").trim() && !hasLegData;
    }
    case "visa":
      return !String(d.country || "").trim();
    case "other":
      return !String(d.serviceName || "").trim();
    case "insurance":
      return false;
    default:
      return false;
  }
}

type MicroFormTab = "client" | "basic" | "media" | "services" | "content" | "payment";
type ServiceSubTab = "flights" | "stay" | "activity" | "transfers" | "visa" | "insurance" | "other";

function resolveSubTabForType(type: MicroServiceType): ServiceSubTab {
  if (type === "hotel") return "stay";
  if (type === "activity") return "activity";
  if (type === "cab") return "transfers";
  if (type === "visa") return "visa";
  if (type === "insurance") return "insurance";
  if (type === "other") return "other";
  return "flights";
}

export function MicroBookingForm({ operationId }: { operationId?: string }) {
  const router = useRouter();
  const isEdit = Boolean(operationId);

  const [loadingInitial, setLoadingInitial] = useState(isEdit);
  const [operationCode, setOperationCode] = useState("");
  const [activeTab, setActiveTab] = useState<MicroFormTab>("client");
  const [serviceSubTab, setServiceSubTab] = useState<ServiceSubTab>("flights");
  const [bookingMode, setBookingMode] = useState<"booking" | "quote">("quote");

  const [customAirlines, setCustomAirlines] = useState<AirlineBrandMeta[]>(() => loadCustomAirlines());

  useEffect(() => {
    syncCustomAirlinesFromServer().then(setCustomAirlines);
    return subscribeCustomAirlines(setCustomAirlines);
  }, []);
  const [logoCreatorIdx, setLogoCreatorIdx] = useState<number | null>(null);
  const [newAirlineName, setNewAirlineName] = useState("");
  const [newAirlineCode, setNewAirlineCode] = useState("");
  const [newAirlineColor, setNewAirlineColor] = useState("#D91B23");
  const [newAirlineLogoUrl, setNewAirlineLogoUrl] = useState("");

  // Client & Basic
  const [bookingTitle, setBookingTitle] = useState("");
  const [priceUnit, setPriceUnit] = useState<MicroPriceUnit>("person");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [isInternational, setIsInternational] = useState(false);
  const [leadPanCard, setLeadPanCard] = useState("");
  const [showOptionalDocs, setShowOptionalDocs] = useState<Record<string, boolean>>({});
  const [salespersonId, setSalespersonId] = useState("");
  const [salesStaff, setSalesStaff] = useState<{ _id: string; firstName: string; lastName: string }[]>([]);
  const [notes, setNotes] = useState("");

  // Media & Package Content Tabs
  const [heroImage, setHeroImage] = useState("");
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [highlights, setHighlights] = useState<string[]>([]);
  const [inclusions, setInclusions] = useState<string[]>([]);
  const [exclusions, setExclusions] = useState<string[]>([]);
  const [policies, setPolicies] = useState<string[]>([]);

  // Payment & Finance Approval state (required when creating a Confirmed Booking)
  const [collectionMethod, setCollectionMethod] = useState<"offline" | "online_link">("offline");
  const [initialPaid, setInitialPaid] = useState("");
  const [paymentMode, setPaymentMode] = useState("upi");
  const [transactionId, setTransactionId] = useState("");
  const [paymentRemarks, setPaymentRemarks] = useState("");
  const [onlinePaymentAmount, setOnlinePaymentAmount] = useState("");
  const [createdResult, setCreatedResult] = useState<{
    opId: string;
    operationCode: string;
    publicToken?: string;
    collectionMethod: "offline" | "online_link";
    paidSubmitted: number;
    requestedOnline: number;
    totalSelling: number;
  } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");

  const [travellers, setTravellers] = useState<MicroTraveller[]>([
    { id: "T-1", firstName: "", lastName: "", name: "", type: "adult" },
  ]);
  const [adultsCount, setAdultsCount] = useState<number>(1);
  const [childrenCount, setChildrenCount] = useState<number>(0);
  const [infantsCount, setInfantsCount] = useState<number>(0);

  const [services, setServices] = useState<DraftServiceRow[]>([makeEmptyService("flight")]);
  const [sourceEnquiryId, setSourceEnquiryId] = useState<string | null>(null);
  const [sourceEnquiryCode, setSourceEnquiryCode] = useState<string>("");

  useEffect(() => {
    api.get("/users/staff?department=sales").then((res) => {
      const list = res?.data || res || [];
      if (Array.isArray(list)) setSalesStaff(list);
    }).catch(() => { });
  }, []);

  // Load existing data in Edit Mode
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
      const loadedPriceUnit: MicroPriceUnit = ["person", "couple", "group", "family"].includes(
        String(meta.priceUnit || op.priceUnit || "")
      )
        ? ((meta.priceUnit || op.priceUnit) as MicroPriceUnit)
        : "group";
      setPriceUnit(loadedPriceUnit);
      const leadCust = op.customers?.[0] || op.customer || {};
      const loadedList = Array.isArray(meta.travellers) ? meta.travellers : [];
      const rosterAdultsCnt = loadedList.filter((t: any) => t.type !== "child" && t.type !== "infant").length;
      const rosterChildrenCnt = loadedList.filter((t: any) => t.type === "child").length;
      const rosterInfantsCnt = loadedList.filter((t: any) => t.type === "infant").length;
      const resolvedLoadedAdults = Math.max(1, Number(meta.adultsCount ?? leadCust.adults) || 0, rosterAdultsCnt);
      const resolvedLoadedChildren = Math.max(0, Number(meta.childrenCount ?? leadCust.children) || 0, rosterChildrenCnt);
      const resolvedLoadedInfants = Math.max(0, Number(meta.infantsCount ?? leadCust.infants) || 0, rosterInfantsCnt);
      setAdultsCount(resolvedLoadedAdults);
      setChildrenCount(resolvedLoadedChildren);
      setInfantsCount(resolvedLoadedInfants);
      const loadedPax = Math.max(
        1,
        Number(meta.paxCount ?? leadCust.pax) || 0,
        resolvedLoadedAdults + resolvedLoadedChildren + resolvedLoadedInfants,
        loadedList.length
      );
      const loadedMult = getPriceMultiplier(loadedPriceUnit, loadedPax);
      const toEditablePrice = (totalVal: any, det: any) => {
        if (det?.unitSellingPrice !== undefined && det?.unitSellingPrice !== null && det?.unitSellingPrice !== "") {
          return String(det.unitSellingPrice);
        }
        const rawNum = Number(totalVal) || 0;
        return String(loadedMult > 1 ? Math.round(rawNum / loadedMult) : rawNum);
      };
      setBookingMode(meta.bookingMode === "booking" ? "booking" : "quote");
      setBookingTitle(meta.title || op.destination || "");
      const lead = op.customers?.[0] || op.customer || {};
      setGuestPhone(lead.phone || "");
      setGuestEmail(lead.email || "");
      setIsInternational(Boolean(meta.isInternational));
      setLeadPanCard(meta.panCard || meta.travellers?.[0]?.panCard || "");
      if (op.salesperson?._id) setSalespersonId(op.salesperson._id);
      setNotes(op.notes || meta.notes || "");

      setHeroImage(meta.heroImage || "");
      setGalleryImages(Array.isArray(meta.galleryImages) ? meta.galleryImages : []);
      setHighlights(Array.isArray(meta.highlights) ? meta.highlights : []);
      setInclusions(Array.isArray(meta.inclusions) ? meta.inclusions : []);
      setExclusions(Array.isArray(meta.exclusions) ? meta.exclusions : []);
      setPolicies(Array.isArray(meta.policies) ? meta.policies : []);

      if (Array.isArray(meta.travellers) && meta.travellers.length > 0) {
        setTravellers(
          meta.travellers.map((t: any, idx: number) => {
            const parts = splitNameParts(t.name);
            const fn = String(t.firstName ?? parts.firstName).trim();
            const ln = String(t.lastName ?? parts.lastName).trim();
            return {
              id: t.id || `T-${idx + 1}`,
              firstName: fn,
              lastName: ln,
              name: composeFullName(fn, ln, t.name || ""),
              type: t.type === "child" || t.type === "infant" ? t.type : "adult",
              gender: t.gender === "male" || t.gender === "female" || t.gender === "other" ? t.gender : "",
              dob: t.dob ? String(t.dob).split("T")[0] : "",
              age: t.age,
              phone: t.phone || "",
              email: t.email || "",
              panCard: t.panCard || "",
              passportNumber: t.passportNumber || t.idNumber || "",
              passportExpiry: t.passportExpiry ? String(t.passportExpiry).split("T")[0] : "",
              issuingCountry: t.issuingCountry || "",
              idNumber: t.idNumber || t.passportNumber || "",
            };
          })
        );
      } else if (lead.name) {
        const parts = splitNameParts(lead.name);
        setTravellers([{ id: "T-1", firstName: parts.firstName, lastName: parts.lastName, name: lead.name, type: "adult", gender: "", dob: "", phone: lead.phone || "", email: lead.email || "" }]);
      }

      const loadedRows: DraftServiceRow[] = [];
      (d.transports || []).forEach((tr: any) => {
        const sType: MicroServiceType = tr.type === "train" ? "train" : tr.type === "flight" ? "flight" : "cab";
        const leg = tr.legs?.[0] || {};
        const det = tr.details || {};
        if (sType === "cab") {
          const defaultTransportMode =
            tr.type === "ferry"
              ? "Ferry / Speed Boat"
              : tr.type === "bus"
                ? "AC Bus / Volvo Coach"
                : "Private Transfer";
          const resolvedTransportMode = det.transportMode || defaultTransportMode;
          const legs: TransferLegItem[] = Array.isArray(det.legs) && det.legs.length > 0
            ? det.legs
            : [{
              from: det.pickup || leg.from || "",
              to: det.drop || leg.to || "",
              stops: [],
              transferType: resolvedTransportMode,
              vehicleType: det.vehicleType || leg.vehicleType || "",
            }];
          const cabStartDate = (det.startDate || tr.serviceDate || leg.date || op.travelDates?.start || "").toString().split("T")[0] || "";
          const cabEndDate = (det.endDate || cabStartDate || "").toString().split("T")[0] || cabStartDate;
          loadedRows.push({
            uid: tr._id,
            existingId: tr._id,
            serviceType: "cab",
            serviceDate: cabStartDate,
            sellingPrice: toEditablePrice(tr.sellingPrice, det),
            logoUrl: tr.logoUrl || "",
            optionGroup: tr.optionGroup || "Primary Itinerary",
            details: {
              ...det,
              title: det.title || tr.title || "",
              transportMode: resolvedTransportMode,
              vehicleType: det.vehicleType || leg.vehicleType || "",
              startDate: cabStartDate,
              endDate: cabEndDate,
              legs,
              detailPoints: Array.isArray(det.detailPoints) ? det.detailPoints : [],
              images: Array.isArray(det.images) ? det.images : [],
            },
          });
        } else {
          const rawLegs: any[] = Array.isArray(tr.legs) && tr.legs.length > 1
            ? tr.legs
            : (Array.isArray(det.legs) && det.legs.length > 1 ? det.legs : []);
          const connectingSegments: FlightSegmentItem[] = Array.isArray(det.connectingSegments) && det.connectingSegments.length > 0
            ? det.connectingSegments
            : (rawLegs.length > 1
                ? rawLegs.slice(1).map((cl: any) => ({
                    date: (cl.date || tr.serviceDate || "").toString().split("T")[0] || "",
                    airline: cl.airline || det.airline || tr.airline || "",
                    flightNumber: cl.flightNumber || "",
                    from: cl.from || "",
                    to: cl.to || "",
                    departure: cl.departureTime || cl.departure || "",
                    arrival: cl.arrivalTime || cl.arrival || "",
                    layoverDuration: cl.layoverNote || cl.notes || "",
                    duration: cl.duration || "",
                  }))
                : []);
          const firstSeg = rawLegs[0] || leg;
          const [dep, arr] = String(det.schedule || "").split("→").map((x) => x.trim());
          loadedRows.push({
            uid: tr._id,
            existingId: tr._id,
            serviceType: sType,
            serviceDate: (tr.serviceDate || firstSeg.date || op.travelDates?.start || "").toString().split("T")[0] || "",
            sellingPrice: toEditablePrice(tr.sellingPrice, det),
            logoUrl: tr.logoUrl || "",
            optionGroup: tr.optionGroup || "Primary Itinerary",
            details: {
              ...det,
              airline: det.airline || tr.airline || firstSeg.airline || "",
              trainNameNo: det.trainNameNo || tr.airline || tr.title || "",
              flightNumber: firstSeg.flightNumber || det.flightNumber || tr.flightNumber || "",
              from: firstSeg.from || det.from || "",
              to: firstSeg.to || det.to || "",
              departure: firstSeg.departureTime || det.departure || dep || "",
              arrival: firstSeg.arrivalTime || det.arrival || arr || "",
              connectingSegments,
              stops: connectingSegments.length > 0 ? `${connectingSegments.length} Stop${connectingSegments.length > 1 ? "s" : ""}` : (det.stops || "Non Stop"),
              points: Array.isArray(det.points) ? det.points : [],
            },
          });
        }
      });

      (d.accommodations || []).forEach((acc: any) => {
        const det = acc.details || {};
        loadedRows.push({
          uid: acc._id,
          existingId: acc._id,
          serviceType: "hotel",
          serviceDate: (acc.serviceDate || acc.checkIn || op.travelDates?.start || "").toString().split("T")[0] || "",
          sellingPrice: toEditablePrice(acc.sellingPrice, det),
          logoUrl: "",
          optionGroup: acc.optionGroup || "Primary Itinerary",
          details: {
            ...det,
            hotelName: det.hotelName || acc.name || "",
            city: det.city || acc.area || "",
            rating: det.rating || "4-Star",
            nights: det.nights || String(acc.nights || 1),
            checkIn: det.checkIn || (acc.checkIn ? String(acc.checkIn).split("T")[0] : ""),
            checkOut: det.checkOut || (acc.checkOut ? String(acc.checkOut).split("T")[0] : ""),
            mealPlan: det.mealPlan || acc.mealPlan || "CP",
            roomCategories: Array.isArray(det.roomCategories) && det.roomCategories.length > 0
              ? det.roomCategories
              : [{ roomType: acc.roomCategory || det.roomCategory || "Deluxe Room", rooms: acc.rooms || 1 }],
            options: Array.isArray(det.options) ? det.options : [],
            images: Array.isArray(det.images) ? det.images : [],
          },
        });
      });

      (d.activities || []).forEach((act: any) => {
        const det = act.details || {};
        const rawActCat = String(act.serviceCategory || det.microServiceType || "activity").toLowerCase();
        const actSvcType: MicroServiceType =
          rawActCat === "visa" ? "visa" : rawActCat === "insurance" ? "insurance" : rawActCat === "other" ? "other" : "activity";
        loadedRows.push({
          uid: act._id,
          existingId: act._id,
          serviceType: actSvcType,
          serviceDate: (act.serviceDate || act.date || op.travelDates?.start || "").toString().split("T")[0] || "",
          sellingPrice: toEditablePrice(act.sellingPrice, det),
          logoUrl: "",
          optionGroup: act.optionGroup || "Primary Itinerary",
          details:
            actSvcType === "visa"
              ? {
                  ...det,
                  country: det.country || "",
                  visaType: det.visaType || "Tourist E-Visa",
                  entryType: det.entryType || "Single Entry",
                  stayValidity: det.stayValidity || "",
                  processingTime: det.processingTime || act.duration || "Standard (5–7 Working Days)",
                  biometricsMode: det.biometricsMode || "Online E-Visa — No Biometrics",
                  vfsCity: det.vfsCity || "",
                  checklist: Array.isArray(det.checklist)
                    ? det.checklist
                    : (act.description ? act.description.split(" · ").filter(Boolean) : []),
                  disclaimer: det.disclaimer || "",
                  images: Array.isArray(det.images) ? det.images : [],
                }
              : actSvcType === "insurance"
                ? {
                    ...det,
                    insurer: det.insurer || "",
                    planName: det.planName || act.title || "",
                    coverageAmount: det.coverageAmount || "USD 50,000",
                    region: det.region || "Worldwide (excl. USA & Canada)",
                    startDate: det.startDate || (act.date ? String(act.date).split("T")[0] : ""),
                    endDate: det.endDate || "",
                    deductible: det.deductible || "",
                    benefits: Array.isArray(det.benefits)
                      ? det.benefits
                      : (act.description ? act.description.split(" · ").filter(Boolean) : []),
                    disclaimer: det.disclaimer || "",
                    images: Array.isArray(det.images) ? det.images : [],
                  }
                : actSvcType === "other"
                  ? {
                      ...det,
                      serviceCategoryLabel: det.serviceCategoryLabel || "International SIM / eSIM",
                      serviceName: det.serviceName || act.title || "",
                      provider: det.provider || "",
                      validity: det.validity || act.duration || "",
                      fulfilmentMode: det.fulfilmentMode || "Digital QR / Email Delivery",
                      deliverables: Array.isArray(det.deliverables)
                        ? det.deliverables
                        : (act.description ? act.description.split(" · ").filter(Boolean) : []),
                      notes: det.notes || "",
                      images: Array.isArray(det.images) ? det.images : [],
                    }
                  : {
                      ...det,
                      activityName: det.activityName || act.title || "",
                      timeSlot: det.timeSlot || act.duration || "",
                      activityItems: Array.isArray(det.activityItems) ? det.activityItems : [],
                      inclusionsList: Array.isArray(det.inclusionsList)
                        ? det.inclusionsList
                        : (act.description ? [act.description] : []),
                      images: Array.isArray(det.images) ? det.images : [],
                    },
        });
      });

      if (loadedRows.length > 0) {
        setServices(loadedRows);
        setServiceSubTab(resolveSubTabForType(loadedRows[0].serviceType));
      }
    }).catch((err: any) => {
      setSubmitError(err?.message || "Failed to load micro booking details.");
    }).finally(() => setLoadingInitial(false));
  }, [operationId]);

  // Enquiry prefill in Create mode
  useEffect(() => {
    if (isEdit || typeof window === "undefined") return;
    const eqId = new URLSearchParams(window.location.search).get("enquiryId");
    if (!eqId) return;
    api.get(`/enquiries/${eqId}`).then((res) => {
      const match = res?.data || res;
      if (!match?._id) return;
      setSourceEnquiryId(match._id);
      setSourceEnquiryCode(match.enquiryId || match._id);
      const leadFirstName = String(match.firstName || "").trim();
      const leadLastName = String(match.lastName || "").trim();
      const fullName = composeFullName(leadFirstName, leadLastName, "Guest");
      setGuestPhone(match.phone || "");
      setGuestEmail(match.email || "");
      if (match.assignedTo?._id) setSalespersonId(match.assignedTo._id);
      setNotes(match.message || "");
      if (match.package?.isInternational) setIsInternational(true);
      const adults = Math.max(1, Number(match.adultCount || match.travellerCount || 1));
      const children = Math.max(0, Number(match.childCount || 0));
      setAdultsCount(adults);
      setChildrenCount(children);
      setInfantsCount(0);
      setTravellers([
        { id: "T-1", firstName: leadFirstName, lastName: leadLastName, name: fullName, type: "adult", gender: "", dob: "", phone: match.phone || "", email: match.email || "" },
      ]);
      const svcRaw = (Array.isArray(match.microServices) && match.microServices[0]) || "flight";
      const validSvc: MicroServiceType = (
        ["flight", "hotel", "activity", "train", "cab", "visa", "insurance", "other"].includes(svcRaw)
          ? svcRaw
          : "flight"
      ) as MicroServiceType;
      const seed = makeEmptyService(validSvc);
      if (match.travelDate) seed.serviceDate = String(match.travelDate).split("T")[0] || seed.serviceDate;
      if (match.budget && Number(match.budget) > 0) seed.sellingPrice = String(match.budget);
      setServices([seed]);
      setServiceSubTab(resolveSubTabForType(validSvc));
    }).catch(() => { });
  }, [isEdit]);

  const rosterAdults = travellers.filter((t) => t.type === "adult").length;
  const rosterChildren = travellers.filter((t) => t.type === "child").length;
  const rosterInfants = travellers.filter((t) => t.type === "infant").length;
  const totalAdults = Math.max(1, adultsCount, rosterAdults);
  const totalChildren = Math.max(0, childrenCount, rosterChildren);
  const totalInfants = Math.max(0, infantsCount, rosterInfants);
  const totalPaxCount = Math.max(1, totalAdults + totalChildren + totalInfants);

  const priceMultiplier = getPriceMultiplier(priceUnit, totalPaxCount);
  const priceFieldLabel =
    priceUnit === "person"
      ? "Price / Person (₹)"
      : priceUnit === "couple"
        ? "Price / Couple (₹)"
        : priceUnit === "family"
          ? "Price / Family (₹)"
          : "Total Group Price (₹)";
  const renderPriceBreakdown = (rawPrice: string) => {
    const val = Number(rawPrice) || 0;
    const total = Math.round(val * priceMultiplier);
    if (priceMultiplier > 1) {
      return `× ${priceMultiplier} ${priceUnit === "couple" ? "couple(s)" : "guests"} = ${formatCurrency(total)}`;
    }
    return `Group total (${totalPaxCount} ${totalPaxCount === 1 ? "guest" : "guests"})`;
  };
  const totalSelling = services.reduce(
    (s, r) => s + Math.round((Number(r.sellingPrice) || 0) * priceMultiplier),
    0
  );

  function addTraveller(type: "adult" | "child" | "infant" = "adult") {
    const nextTypeCount = travellers.filter((t) => t.type === type).length + 1;
    if (type === "adult") setAdultsCount((prev) => Math.max(prev, nextTypeCount));
    if (type === "child") setChildrenCount((prev) => Math.max(prev, nextTypeCount));
    if (type === "infant") setInfantsCount((prev) => Math.max(prev, nextTypeCount));
    setTravellers((prev) => [
      ...prev,
      {
        id: `T-${Date.now()}`,
        firstName: "",
        lastName: "",
        name: "",
        type,
        gender: "",
        dob: "",
      },
    ]);
  }

  function updateTraveller(idx: number, patch: Partial<MicroTraveller>) {
    setTravellers((prev) => prev.map((t, i) => (i === idx ? { ...t, ...patch } : t)));
  }

  function removeTraveller(idx: number) {
    if (travellers.length <= 1) return;
    const removed = travellers[idx];
    if (removed) {
      const prevOfType = travellers.filter((t) => t.type === removed.type).length;
      if (removed.type === "adult" && adultsCount === prevOfType) setAdultsCount(Math.max(1, prevOfType - 1));
      if (removed.type === "child" && childrenCount === prevOfType) setChildrenCount(Math.max(0, prevOfType - 1));
      if (removed.type === "infant" && infantsCount === prevOfType) setInfantsCount(Math.max(0, prevOfType - 1));
    }
    setTravellers((prev) => prev.filter((_, i) => i !== idx));
  }

  function addService(type: MicroServiceType) {
    setServices((prev) => {
      if (prev.length === 1 && prev[0].serviceType !== type && isUntouchedPlaceholderService(prev[0])) {
        return [makeEmptyService(type)];
      }
      return [...prev, makeEmptyService(type)];
    });
    setActiveTab("services");
    setServiceSubTab(resolveSubTabForType(type));
  }

  function updateService(idx: number, patch: Partial<DraftServiceRow>) {
    setServices((prev) =>
      prev.map((s, i) => {
        if (i !== idx) return s;
        const next = { ...s, ...patch };
        return syncAutoFlightMetrics(s, next, false);
      })
    );
  }

  function updateServiceDetail(idx: number, key: string, val: any) {
    setServices((prev) =>
      prev.map((s, i) => {
        if (i !== idx) return s;
        const next = { ...s, details: { ...s.details, [key]: val } };
        return syncAutoFlightMetrics(s, next, key === "duration" || key === "layover");
      })
    );
  }

  function updateServiceDetails(idx: number, detailPatch: Record<string, any>, rowPatch?: Partial<DraftServiceRow>) {
    const manualDuration = "duration" in detailPatch || "layover" in detailPatch;
    setServices((prev) =>
      prev.map((s, i) => {
        if (i !== idx) return s;
        const next = { ...s, ...(rowPatch || {}), details: { ...s.details, ...detailPatch } };
        return syncAutoFlightMetrics(s, next, manualDuration);
      })
    );
  }

  function removeService(idx: number) {
    if (services.length <= 1) return;
    setServices((prev) => prev.filter((_, i) => i !== idx));
  }

  function buildServiceTitle(type: MicroServiceType, d: Record<string, any>): string {
    if (type === "flight") {
      const conn: FlightSegmentItem[] = Array.isArray(d.connectingSegments) ? d.connectingSegments : [];
      const finalTo = conn.length > 0 ? (conn[conn.length - 1]?.to || d.to || "Dest") : (d.to || "Dest");
      const flightNums = [d.flightNumber, ...conn.map((c) => c.flightNumber)].filter(Boolean).join(" / ");
      return `${d.airline || "Flight"} ${flightNums} · ${d.from || "Origin"} → ${finalTo}`.trim();
    }
    if (type === "hotel") {
      return `${d.hotelName || "Hotel"}${d.city ? `, ${d.city}` : ""}`;
    }
    if (type === "activity") {
      return d.activityName || d.activityItems?.[0]?.title || "Activity / Sightseeing";
    }
    if (type === "train") {
      return `${d.trainNameNo || "Train"} · ${d.from || "Origin"} → ${d.to || "Dest"}`.trim();
    }
    if (type === "visa") {
      return `${d.country || "International"} · ${d.visaType || "Visa Assistance"}`.trim();
    }
    if (type === "insurance") {
      return `${d.insurer || "Travel"} Insurance${d.coverageAmount ? ` (${d.coverageAmount})` : ""}`.trim();
    }
    if (type === "other") {
      return d.serviceName || d.serviceCategoryLabel || "Agency Concierge Service";
    }
    const leg = d.legs?.[0];
    return d.title || (leg?.from && leg?.to ? `${d.transportMode || "Transfer"}: ${leg.from} → ${leg.to}` : `${d.transportMode || "Transfer"}`);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitError("");
    setSaveSuccess("");

    const leadFirstVal = (travellers[0]?.firstName ?? splitNameParts(travellers[0]?.name).firstName).trim();
    const leadLastVal = (travellers[0]?.lastName ?? splitNameParts(travellers[0]?.name).lastName).trim();
    if (!leadFirstVal) {
      setActiveTab("client");
      setSubmitError("Please enter the Client / Lead First Name in Client Info.");
      return;
    }
    if (!leadLastVal) {
      setActiveTab("client");
      setSubmitError("Please enter the Client / Lead Last Name in Client Info.");
      return;
    }
    if (!guestPhone.trim()) {
      setActiveTab("client");
      setSubmitError("Please enter the Lead WhatsApp / Phone number in Client Info.");
      return;
    }

    setSubmitting(true);

    try {
      const cleanTravellers: MicroTraveller[] = travellers.map((t, idx) => {
        const passportNum = (t.passportNumber || t.idNumber || "").trim().toUpperCase() || undefined;
        const panVal = (t.panCard || (idx === 0 ? leadPanCard : "")).trim().toUpperCase() || undefined;
        const fallbackParts = splitNameParts(t.name);
        const fn = (t.firstName ?? fallbackParts.firstName).trim();
        const ln = (t.lastName ?? fallbackParts.lastName).trim();
        const fullNameVal = composeFullName(fn, ln, t.name.trim()) || (idx === 0 ? "Lead Guest" : `Guest ${idx + 1}`);
        return {
          id: t.id,
          firstName: fn || undefined,
          lastName: ln || undefined,
          name: fullNameVal,
          type: t.type,
          gender: t.gender || undefined,
          dob: t.dob || undefined,
          age: t.age,
          phone: idx === 0 ? guestPhone.trim() : (t.phone?.trim() || undefined),
          email: idx === 0 ? (guestEmail.trim() || undefined) : (t.email?.trim() || undefined),
          panCard: panVal,
          passportNumber: passportNum,
          passportExpiry: t.passportExpiry || undefined,
          issuingCountry: t.issuingCountry?.trim() || undefined,
          idNumber: passportNum,
        };
      });

      const builtServices = services.map((row) => {
        const d = { ...(row.details || {}) };
        if (row.serviceType === "flight" || row.serviceType === "train") {
          const conn: FlightSegmentItem[] = Array.isArray(d.connectingSegments) ? d.connectingSegments : [];
          if (row.serviceType === "flight" && conn.length > 0) {
            const firstSeg = {
              date: row.serviceDate,
              airline: d.airline || "",
              flightNumber: d.flightNumber || "",
              from: d.from || "",
              to: d.to || "",
              departureTime: d.departure || "",
              arrivalTime: d.arrival || "",
              duration: formatHmDiff(d.departure, d.arrival, row.serviceDate, row.serviceDate),
            };
            const restSegs = conn.map((seg, sIdx) => {
              const prevArr = sIdx === 0 ? d.arrival : conn[sIdx - 1]?.arrival;
              const prevDate = sIdx === 0 ? row.serviceDate : (conn[sIdx - 1]?.date || row.serviceDate);
              const segDate = seg.date || prevDate;
              const prevAirport = sIdx === 0 ? d.to : conn[sIdx - 1]?.to;
              const autoLayover = formatHmDiff(prevArr, seg.departure, prevDate, segDate);
              const defaultLayover = autoLayover ? `${autoLayover} layover${prevAirport ? ` · ${prevAirport}` : ""}` : "";
              return {
                date: segDate,
                airline: seg.airline || d.airline || "",
                flightNumber: seg.flightNumber || "",
                from: seg.from || prevAirport || "",
                to: seg.to || "",
                departureTime: seg.departure || "",
                arrivalTime: seg.arrival || "",
                duration: seg.duration || formatHmDiff(seg.departure, seg.arrival, segDate, segDate),
                layoverNote: seg.layoverDuration || defaultLayover,
              };
            });
            d.legs = [firstSeg, ...restSegs];
            const lastSeg = restSegs[restSegs.length - 1];
            const overallSched = [d.departure, lastSeg?.arrivalTime].filter(Boolean).join(" → ");
            if (overallSched) d.schedule = overallSched;
            d.stops = `${conn.length} Stop${conn.length > 1 ? "s" : ""}`;
            if (!d.duration) {
              d.duration = d.layover || computeAutoFlightDuration(row.serviceDate, d);
            }
          } else {
            const sched = [d.departure, d.arrival].filter(Boolean).join(" → ");
            if (sched) d.schedule = sched;
            delete d.legs;
            const autoDirectDur = formatHmDiff(d.departure, d.arrival, row.serviceDate, row.serviceDate);
            if (!d.duration) {
              d.duration = (d.layover && d.layover.trim()) || autoDirectDur;
            }
            if (!d.stops || /non[\s-]*stop|direct/i.test(String(d.stops))) {
              delete d.layover;
            } else if (d.layover && d.layover.trim() === autoDirectDur) {
              delete d.layover;
            }
          }
          if (row.serviceType === "flight") {
            const bag = [
              d.cabinBaggage ? `${d.cabinBaggage} Cabin` : "",
              d.checkinBaggage ? `${d.checkinBaggage} Check-in` : "",
            ]
              .filter(Boolean)
              .join(" + ");
            if (bag) d.baggage = bag;
          }
        }
        if (row.serviceType === "hotel") {
          const cats: RoomCategoryItem[] = Array.isArray(d.roomCategories) ? d.roomCategories : [];
          d.roomCategory = cats.map((c) => `${c.rooms}x ${c.roomType}`).join(", ") || "Deluxe Room";
          d.rooms = cats.reduce((s, c) => s + (Number(c.rooms) || 0), 0) || 1;
          d.roomCategories = cats;
        }
        if (row.serviceType === "activity") {
          const listStr = (Array.isArray(d.inclusionsList) ? d.inclusionsList : []).join(" · ");
          if (listStr) d.inclusions = listStr;
        }
        if (row.serviceType === "cab") {
          const leg = (Array.isArray(d.legs) && d.legs[0]) || {};
          if (leg.from) d.pickup = leg.from;
          if (leg.to) d.drop = leg.to;
          if (leg.vehicleType) d.vehicleType = leg.vehicleType;
          if (leg.transferType) d.transportMode = leg.transferType;
          const sDate = d.startDate || row.serviceDate;
          const eDate = d.endDate && d.endDate >= sDate ? d.endDate : sDate;
          d.startDate = sDate;
          d.endDate = eDate;
        }

        const def = HSN_SAC_DEFAULTS[row.serviceType];
        const unitPrice = Number(row.sellingPrice) || 0;
        const serviceTotalSelling = Math.round(unitPrice * priceMultiplier);
        d.unitSellingPrice = unitPrice;
        d.priceUnit = priceUnit;
        return {
          existingId: row.existingId,
          serviceType: row.serviceType,
          title: buildServiceTitle(row.serviceType, d),
          serviceDate: row.serviceDate,
          sellingPrice: serviceTotalSelling,
          logoUrl: row.logoUrl.trim() || undefined,
          optionGroup: row.optionGroup || "Primary Itinerary",
          ...(row.existingId
            ? {}
            : {
              hsnSac: def.code,
              qty: row.serviceType === "cab" ? 1 : totalPaxCount,
              qtyUnit: def.unit,
              gstRate: def.defaultGstRate,
              taxMode: def.taxMode,
            }),
          details: d,
        };
      });

      const isCombo = builtServices.length > 1;
      const uniqueTypes = Array.from(new Set(builtServices.map((s) => SERVICE_CONFIG[s.serviceType].shortLabel)));
      const resolvedTitle =
        bookingTitle.trim() ||
        (isCombo
          ? `${uniqueTypes.join(" + ")} (${totalPaxCount} Guests)`
          : builtServices[0].title);

      const lead = cleanTravellers[0];
      const payload = {
        bookingMode,
        bookingTitle: resolvedTitle,
        priceUnit,
        guestName: lead.name,
        guestPhone: guestPhone.trim() || "+91 98000 00000",
        guestEmail: guestEmail.trim(),
        isInternational,
        panCard: leadPanCard.trim().toUpperCase() || undefined,
        adults: totalAdults,
        children: totalChildren,
        infants: totalInfants,
        pax: totalPaxCount,
        travellers: cleanTravellers,
        services: builtServices,
        salespersonId: salespersonId || undefined,
        notes: notes.trim() || undefined,
        heroImage: heroImage || "",
        galleryImages,
        highlights,
        inclusions,
        exclusions,
        policies,
      };

      if (isEdit && operationId) {
        await api.put(`/operations/micro/${operationId}`, payload);
        setSaveSuccess("Changes saved! Quote, Media, Policies & Client Link updated.");
        setSubmitting(false);
        return;
      }

      if (bookingMode === "booking") {
        if (collectionMethod === "offline") {
          const paidVal = Number(initialPaid) || 0;
          if (paidVal <= 0) {
            setActiveTab("payment");
            setSubmitError("Confirmed Micro Bookings require payment details. Enter the amount collected from the client (> ₹0) to send for Finance Approval, or switch to 'Send Client Pay Link'.");
            setSubmitting(false);
            return;
          }
          if (paidVal > totalSelling && totalSelling > 0) {
            setActiveTab("payment");
            setSubmitError("Paid amount cannot exceed total Micro Booking value.");
            setSubmitting(false);
            return;
          }
          if (paymentMode !== "cash" && !transactionId.trim()) {
            setActiveTab("payment");
            setSubmitError("Please enter the Transaction / UTR reference for Finance verification.");
            setSubmitting(false);
            return;
          }
        } else {
          const reqAmt = onlinePaymentAmount ? Number(onlinePaymentAmount) : totalSelling;
          if (reqAmt <= 0) {
            setActiveTab("payment");
            setSubmitError("Please enter a valid online payment amount (> ₹0).");
            setSubmitting(false);
            return;
          }
          if (reqAmt > totalSelling && totalSelling > 0) {
            setActiveTab("payment");
            setSubmitError("Requested online payment amount cannot exceed total Micro Booking value.");
            setSubmitting(false);
            return;
          }
        }
      }

      const paidValToSubmit = bookingMode === "booking" && collectionMethod === "offline" ? (Number(initialPaid) || 0) : 0;
      const reqOnlineToSubmit = bookingMode === "booking" && collectionMethod === "online_link"
        ? (onlinePaymentAmount ? Number(onlinePaymentAmount) : totalSelling)
        : 0;

      const res = await api.post("/operations/micro", {
        ...payload,
        initialPaid: paidValToSubmit,
        collectionMethod: bookingMode === "booking" ? collectionMethod : undefined,
        paymentMode: bookingMode === "booking" && collectionMethod === "offline" ? paymentMode : "Razorpay Link",
        transactionId: bookingMode === "booking" && collectionMethod === "offline" ? transactionId.trim() : undefined,
        paymentRemarks: bookingMode === "booking" && collectionMethod === "offline" ? paymentRemarks.trim() : undefined,
        onlinePaymentAmount: bookingMode === "booking" && collectionMethod === "online_link" ? reqOnlineToSubmit : undefined,
        sourceEnquiryId: sourceEnquiryId || undefined,
      });

      const createdOp = res?.data?.operation;
      const createdOpId = createdOp?._id;
      if (!createdOpId) {
        throw new Error("Micro booking created but no operation ID returned.");
      }

      if (bookingMode === "booking") {
        setCreatedResult({
          opId: createdOpId,
          operationCode: createdOp.operationId || "",
          publicToken: createdOp.publicToken,
          collectionMethod,
          paidSubmitted: paidValToSubmit,
          requestedOnline: reqOnlineToSubmit,
          totalSelling,
        });
        setSubmitting(false);
        return;
      }

      router.push("/micro-bookings");
    } catch (err: any) {
      setSubmitError(err?.message || "Failed to save micro quote/booking.");
      setSubmitting(false);
    }
  }

  const formTabs: { id: MicroFormTab; label: string }[] = [
    { id: "client", label: "Client Info" },
    { id: "basic", label: "Basic Info" },
    { id: "media", label: "Media" },
    { id: "services", label: "Service Details" },
    { id: "content", label: "Inclusions & Policies" },
    ...(!isEdit && bookingMode === "booking" ? [{ id: "payment" as MicroFormTab, label: "Payment & Finance" }] : []),
  ];
  const tabOrder: MicroFormTab[] = !isEdit && bookingMode === "booking"
    ? ["client", "basic", "media", "services", "content", "payment"]
    : ["client", "basic", "media", "services", "content"];
  const currentTabIdx = tabOrder.indexOf(activeTab);

  const flightsList = services.map((row, idx) => ({ row, idx })).filter(({ row }) => row.serviceType === "flight" || row.serviceType === "train");
  const stayList = services.map((row, idx) => ({ row, idx })).filter(({ row }) => row.serviceType === "hotel");
  const activityList = services.map((row, idx) => ({ row, idx })).filter(({ row }) => row.serviceType === "activity");
  const transferList = services.map((row, idx) => ({ row, idx })).filter(({ row }) => row.serviceType === "cab");
  const visaList = services.map((row, idx) => ({ row, idx })).filter(({ row }) => row.serviceType === "visa");
  const insuranceList = services.map((row, idx) => ({ row, idx })).filter(({ row }) => row.serviceType === "insurance");
  const otherServicesList = services.map((row, idx) => ({ row, idx })).filter(({ row }) => row.serviceType === "other");

  const sumRows = (rows: { row: DraftServiceRow }[]) =>
    rows.reduce((s, { row }) => s + Math.round((Number(row.sellingPrice) || 0) * priceMultiplier), 0);

  const subTabTotals: Record<ServiceSubTab, number> = {
    flights: sumRows(flightsList),
    stay: sumRows(stayList),
    activity: sumRows(activityList),
    transfers: sumRows(transferList),
    visa: sumRows(visaList),
    insurance: sumRows(insuranceList),
    other: sumRows(otherServicesList),
  };

  const activeTotalEntries = ([
    { id: "flights" as ServiceSubTab, name: "Flights & Trains", rows: flightsList, total: subTabTotals.flights },
    { id: "stay" as ServiceSubTab, name: "Stay", rows: stayList, total: subTabTotals.stay },
    { id: "activity" as ServiceSubTab, name: "Activities", rows: activityList, total: subTabTotals.activity },
    { id: "transfers" as ServiceSubTab, name: "Transfers", rows: transferList, total: subTabTotals.transfers },
    { id: "visa" as ServiceSubTab, name: "Visa", rows: visaList, total: subTabTotals.visa },
    { id: "insurance" as ServiceSubTab, name: "Insurance", rows: insuranceList, total: subTabTotals.insurance },
    { id: "other" as ServiceSubTab, name: "Other Services", rows: otherServicesList, total: subTabTotals.other },
  ]).filter((e) => e.total > 0);

  const untouchedOtherTabRows = services
    .map((row, idx) => ({ row, idx, tabId: resolveSubTabForType(row.serviceType) }))
    .filter(({ row, tabId }) => tabId !== serviceSubTab && isUntouchedPlaceholderService(row) && (Number(row.sellingPrice) || 0) > 0);

  if (loadingInitial) {
    return (
      <div className="max-w-4xl mx-auto p-12 text-center text-sm text-slate-400">
        Loading micro booking...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {sourceEnquiryId && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-2.5 text-xs text-indigo-900 flex items-center justify-between gap-2">
          <span>
            Converting Sales Enquiry <strong className="font-mono">{sourceEnquiryCode || sourceEnquiryId}</strong> — guest &amp; dates pre-filled.
          </span>
          <Link href={`/enquiries/${sourceEnquiryId}`} className="font-bold text-indigo-700 hover:underline">
            Back to Enquiry
          </Link>
        </div>
      )}

      {/* Package / Custom Itinerary Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <Link href="/micro-bookings" className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              {isEdit ? `Edit Micro ${operationCode || ""}` : "New Micro Booking"}
            </h1>
            <p className="text-sm text-slate-500">
              Interactive package-style builder — vendors, costs, confirmations &amp; payments are handled post-sales in Ops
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
              onClick={() => {
                setBookingMode("quote");
                if (activeTab === "payment") setActiveTab("content");
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${bookingMode === "quote" ? "bg-indigo-600 text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
            >
              Quotation Proposal
            </button>
            <button
              type="button"
              onClick={() => setBookingMode("booking")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${bookingMode === "booking" ? "bg-cyan-600 text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
            >
              Confirmed Booking
            </button>
          </div>
        </div>
      </div>

      {/* Top Tabs (matches Custom Itineraries) */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl overflow-x-auto">
        {formTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${activeTab === tab.id ? "bg-white text-slate-900 shadow-sm font-semibold" : "text-slate-500 hover:text-slate-700"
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
              <Link href="/micro-bookings" className="underline font-bold">Back to Micro Bookings</Link>
              {operationId && <Link href={`/operations/${operationId}`} className="underline font-bold">Open Ops →</Link>}
            </div>
          </div>
        )}

        {/* ── TAB 1: CLIENT INFO ── */}
        {activeTab === "client" && (
          <div className="space-y-5">
            <div className="p-4 bg-cyan-50 border border-cyan-200 rounded-xl flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-semibold text-cyan-800">
                Enter customer &amp; guest details (matches Domestic &amp; International booking fields).
              </p>
              <div className="inline-flex rounded-lg border border-cyan-200 bg-white p-0.5 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setIsInternational(false)}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                    !isInternational ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  Domestic
                </button>
                <button
                  type="button"
                  onClick={() => setIsInternational(true)}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                    isInternational ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  International (Passport &amp; PAN)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Primary PAN Card{" "}
                  <span className="text-xs font-normal text-slate-400">
                    {isInternational ? "(TCS / Intl)" : "(optional)"}
                  </span>
                </label>
                <input
                  type="text"
                  value={leadPanCard}
                  onChange={(e) => setLeadPanCard(e.target.value.toUpperCase())}
                  placeholder="ABCDE1234F"
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm uppercase font-mono focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Number of Travellers (Pax Count)
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Reflected across per-person pricing, Quotation, Voucher PDF &amp; Client Page even before adding individual guest names.
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-cyan-100 text-cyan-800 text-xs font-bold">
                  Total: {totalPaxCount} {totalPaxCount === 1 ? "Guest" : "Guests"}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-white border border-slate-200 rounded-xl p-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">Adults (12+ yrs) *</p>
                    <p className="text-[10px] text-slate-400">Minimum 1 adult</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAdultsCount((c) => Math.max(1, rosterAdults, c - 1))}
                      className="w-7 h-7 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-sm font-bold text-slate-700 cursor-pointer"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min={Math.max(1, rosterAdults)}
                      value={totalAdults}
                      onChange={(e) => setAdultsCount(Math.max(1, rosterAdults, Number(e.target.value) || 1))}
                      className="w-12 text-center py-1 border border-slate-200 rounded-lg text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    />
                    <button
                      type="button"
                      onClick={() => setAdultsCount((c) => Math.max(1, rosterAdults, c) + 1)}
                      className="w-7 h-7 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-sm font-bold text-slate-700 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">Children (2–11 yrs)</p>
                    <p className="text-[10px] text-slate-400">Optional</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setChildrenCount((c) => Math.max(0, rosterChildren, c - 1))}
                      className="w-7 h-7 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-sm font-bold text-slate-700 cursor-pointer"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min={rosterChildren}
                      value={totalChildren}
                      onChange={(e) => setChildrenCount(Math.max(0, rosterChildren, Number(e.target.value) || 0))}
                      className="w-12 text-center py-1 border border-slate-200 rounded-lg text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    />
                    <button
                      type="button"
                      onClick={() => setChildrenCount((c) => Math.max(0, rosterChildren, c) + 1)}
                      className="w-7 h-7 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-sm font-bold text-slate-700 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">Infants (0–2 yrs)</p>
                    <p className="text-[10px] text-slate-400">Optional</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setInfantsCount((c) => Math.max(0, rosterInfants, c - 1))}
                      className="w-7 h-7 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-sm font-bold text-slate-700 cursor-pointer"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min={rosterInfants}
                      value={totalInfants}
                      onChange={(e) => setInfantsCount(Math.max(0, rosterInfants, Number(e.target.value) || 0))}
                      className="w-12 text-center py-1 border border-slate-200 rounded-lg text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    />
                    <button
                      type="button"
                      onClick={() => setInfantsCount((c) => Math.max(0, rosterInfants, c) + 1)}
                      className="w-7 h-7 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-sm font-bold text-slate-700 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                  <Users size={15} className="text-cyan-600" />
                  Traveller Roster ({travellers.length} Listed{totalPaxCount > travellers.length ? ` of ${totalPaxCount} Guests` : ""})
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => addTraveller("adult")}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold hover:bg-emerald-100 cursor-pointer"
                  >
                    <Plus size={13} /> Adult
                  </button>
                  <button
                    type="button"
                    onClick={() => addTraveller("child")}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold hover:bg-amber-100 cursor-pointer"
                  >
                    <Plus size={13} /> Child (2-11)
                  </button>
                  <button
                    type="button"
                    onClick={() => addTraveller("infant")}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-50 text-cyan-700 border border-cyan-200 text-xs font-semibold hover:bg-cyan-100 cursor-pointer"
                  >
                    <Plus size={13} /> Infant (0-2)
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {travellers.map((t, idx) => {
                  const showDocs = isInternational || Boolean(showOptionalDocs[t.id] || t.passportNumber || t.passportExpiry || t.issuingCountry);
                  const todayMax = new Date().toISOString().split("T")[0];
                  return (
                  <div
                    key={t.id}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                          {idx === 0 ? "Client / Lead Guest" : `Guest #${idx + 1}`}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          t.type === "child"
                            ? "bg-amber-100 text-amber-700"
                            : t.type === "infant"
                              ? "bg-cyan-100 text-cyan-700"
                              : "bg-emerald-100 text-emerald-700"
                        }`}>
                          {t.type}
                        </span>
                        {t.gender && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-white text-slate-700 border border-slate-200 capitalize">
                            {t.gender}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {!isInternational && (
                          <button
                            type="button"
                            onClick={() =>
                              setShowOptionalDocs((prev) => ({ ...prev, [t.id]: !showDocs }))
                            }
                            className="text-[11px] font-semibold text-cyan-700 hover:underline cursor-pointer"
                          >
                            {showDocs ? "Hide Passport / ID" : "+ Passport / ID"}
                          </button>
                        )}
                        {travellers.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeTraveller(idx)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Remove Guest"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                          {idx === 0 ? "First Name *" : "First Name"}
                        </label>
                        <input
                          type="text"
                          value={t.firstName ?? splitNameParts(t.name).firstName}
                          onChange={(e) => {
                            const fn = e.target.value;
                            const ln = t.lastName ?? splitNameParts(t.name).lastName;
                            updateTraveller(idx, { firstName: fn, name: composeFullName(fn, ln) });
                          }}
                          placeholder={idx === 0 ? "e.g. Rajesh" : "First Name"}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                          {idx === 0 ? "Last Name *" : "Last Name"}
                        </label>
                        <input
                          type="text"
                          value={t.lastName ?? splitNameParts(t.name).lastName}
                          onChange={(e) => {
                            const ln = e.target.value;
                            const fn = t.firstName ?? splitNameParts(t.name).firstName;
                            updateTraveller(idx, { lastName: ln, name: composeFullName(fn, ln) });
                          }}
                          placeholder={idx === 0 ? "e.g. Sharma" : "Last Name"}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                        />
                      </div>
                      <div>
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
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Gender</label>
                        <select
                          value={t.gender || ""}
                          onChange={(e) => updateTraveller(idx, { gender: e.target.value as any })}
                          className="w-full px-2.5 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                        >
                          <option value="">-- Select --</option>
                          <option value="male">Male</option>
                          <option value="female">Female</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Date of Birth</label>
                        <input
                          type="date"
                          max={todayMax}
                          value={t.dob || ""}
                          onChange={(e) => {
                            const val = e.target.value;
                            const calc = calculateAgeFromDob(val);
                            let autoType = t.type;
                            if (calc !== undefined) {
                              if (calc < 2) autoType = "infant";
                              else if (calc < 12) autoType = "child";
                              else autoType = "adult";
                            }
                            updateTraveller(idx, {
                              dob: val,
                              age: calc !== undefined ? calc : (val ? t.age : undefined),
                              type: autoType,
                            });
                          }}
                          className="w-full px-2.5 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Age (Yrs)</label>
                        <input
                          type="number"
                          min="0"
                          max="120"
                          value={t.age ?? ""}
                          onChange={(e) => updateTraveller(idx, { age: e.target.value !== "" ? Number(e.target.value) : undefined })}
                          placeholder="Age"
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                        />
                      </div>
                    </div>

                    {idx > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Phone (optional)</label>
                          <input
                            type="text"
                            value={t.phone || ""}
                            onChange={(e) => updateTraveller(idx, { phone: e.target.value })}
                            placeholder="+91 98..."
                            className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Email (optional)</label>
                          <input
                            type="email"
                            value={t.email || ""}
                            onChange={(e) => updateTraveller(idx, { email: e.target.value })}
                            placeholder="guest@email.com"
                            className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                          />
                        </div>
                      </div>
                    )}

                    {showDocs && (
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2 border-t border-slate-200/70">
                        <div className="sm:col-span-4">
                          <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                            Passport Number {isInternational ? "(Intl)" : ""}
                          </label>
                          <input
                            type="text"
                            value={t.passportNumber || ""}
                            onChange={(e) => updateTraveller(idx, { passportNumber: e.target.value.toUpperCase(), idNumber: e.target.value.toUpperCase() })}
                            placeholder="Z1234567"
                            className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs uppercase font-mono bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                          />
                        </div>
                        <div className="sm:col-span-4">
                          <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Passport Expiry</label>
                          <input
                            type="date"
                            value={t.passportExpiry || ""}
                            onChange={(e) => updateTraveller(idx, { passportExpiry: e.target.value })}
                            className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                          />
                        </div>
                        <div className="sm:col-span-4">
                          <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Issuing Country</label>
                          <input
                            type="text"
                            value={t.issuingCountry || ""}
                            onChange={(e) => updateTraveller(idx, { issuingCountry: e.target.value })}
                            placeholder="e.g. India"
                            className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 2: BASIC INFO ── */}
        {activeTab === "basic" && (
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Micro Title <span className="text-xs font-normal text-slate-400">(optional — auto-generated from services if blank)</span>
              </label>
              <input
                type="text"
                value={bookingTitle}
                onChange={(e) => setBookingTitle(e.target.value)}
                placeholder="e.g. Dubai Return Flights + 3N Hotel + Desert Safari"
                className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Price Unit</label>
                <select
                  value={priceUnit}
                  onChange={(e) => setPriceUnit(e.target.value as MicroPriceUnit)}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500 font-semibold text-slate-800"
                >
                  <option value="person">Per Person</option>
                  <option value="group">Total Group</option>
                  <option value="couple">Per Couple</option>
                  <option value="family">Per Family</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Total Customer Price ({totalPaxCount} {totalPaxCount === 1 ? "Guest" : "Guests"})</label>
                <div className="px-4 py-2.5 border border-slate-200 rounded-xl text-sm bg-slate-50 font-bold text-slate-800 flex items-center justify-between gap-2">
                  <span>{formatCurrency(totalSelling)}</span>
                  <span className="text-xs font-medium text-slate-500">
                    ₹{totalPaxCount > 0 ? Math.round(totalSelling / totalPaxCount).toLocaleString("en-IN") : totalSelling}/pax
                  </span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Description / Overview Notes</label>
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Write a brief overview for the customer (validity, baggage, check-in highlights)..."
                className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500 resize-none"
              />
            </div>
          </div>
        )}

        {/* ── TAB 3: MEDIA (Package-style Hero & Gallery Uploader) ── */}
        {activeTab === "media" && (
          <div className="space-y-6">
            <ImageUpload
              value={heroImage}
              onChange={setHeroImage}
              folder="micro-bookings"
              label="Cover / Hero Image (shown on customer quote page)"
            />
            <MultiImageUpload
              images={galleryImages}
              onChange={setGalleryImages}
              folder="micro-bookings/gallery"
              label="Proposal Gallery Images (hotels, destinations, experiences)"
            />
          </div>
        )}

        {/* ── TAB 4: SERVICE DETAILS (Interactive Package Sub-Tabs!) ── */}
        {activeTab === "services" && (
          <div className="space-y-5">
            {/* Sub-tab Strip (exact Custom Itinerary style) */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex gap-2 flex-wrap">
                {([
                  { id: "flights", label: `Flights & Trains (${flightsList.length})` },
                  { id: "stay", label: `Stay (${stayList.length})` },
                  { id: "activity", label: `Activities (${activityList.length})` },
                  { id: "transfers", label: `Transfers (${transferList.length})` },
                  { id: "visa", label: `Visa (${visaList.length})` },
                  { id: "insurance", label: `Insurance (${insuranceList.length})` },
                  { id: "other", label: `Other Services (${otherServicesList.length})` },
                ] as { id: ServiceSubTab; label: string }[]).map((sub) => {
                  const subAmt = subTabTotals[sub.id];
                  return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setServiceSubTab(sub.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${serviceSubTab === sub.id ? "bg-cyan-600 text-white" : "bg-slate-100 text-slate-500 hover:text-slate-700"
                      }`}
                  >
                    {sub.label}{subAmt > 0 ? ` · ${formatCurrency(subAmt)}` : ""}
                  </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setPriceUnit("person")}
                    className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                      priceUnit === "person" ? "bg-cyan-600 text-white shadow-2xs" : "text-slate-600 hover:text-slate-800"
                    }`}
                  >
                    Per Person
                  </button>
                  <button
                    type="button"
                    onClick={() => setPriceUnit("group")}
                    className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                      priceUnit === "group" ? "bg-cyan-600 text-white shadow-2xs" : "text-slate-600 hover:text-slate-800"
                    }`}
                  >
                    Total Group
                  </button>
                </div>
                <span className="text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-full">
                  {activeTotalEntries.length > 1
                    ? `Grand Total (${totalPaxCount} pax): ${formatCurrency(totalSelling)}`
                    : `Total (${totalPaxCount} pax): ${formatCurrency(totalSelling)}`}
                </span>
              </div>
            </div>

            {(activeTotalEntries.length > 1 || untouchedOtherTabRows.length > 0) && (
              <div className={`px-3.5 py-2.5 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
                untouchedOtherTabRows.length > 0
                  ? "bg-amber-50 border-amber-200 text-amber-900"
                  : "bg-slate-50 border-slate-200 text-slate-700"
              }`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold">Combined Total Breakdown:</span>
                  {activeTotalEntries.map((e, ei) => (
                    <span key={e.id}>
                      {ei > 0 ? " + " : ""}
                      <button
                        type="button"
                        onClick={() => setServiceSubTab(e.id)}
                        className="font-semibold underline decoration-dotted hover:text-cyan-700 cursor-pointer"
                      >
                        {e.name}: {formatCurrency(e.total)}
                      </button>
                    </span>
                  ))}
                  <span className="font-bold">= {formatCurrency(totalSelling)}</span>
                </div>
                {untouchedOtherTabRows.length > 0 && services.length > 1 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {untouchedOtherTabRows.map((item) => (
                      <button
                        key={item.row.uid}
                        type="button"
                        onClick={() => removeService(item.idx)}
                        className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-800 hover:bg-amber-100 font-bold text-[11px] cursor-pointer"
                      >
                        × Remove unused {SERVICE_CONFIG[item.row.serviceType].shortLabel} ({formatCurrency(Math.round((Number(item.row.sellingPrice) || 0) * priceMultiplier))})
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── SUB-TAB 1: FLIGHTS / TRAINS (Interactive toggle + TimePicker + Logo + Points) ── */}
            {serviceSubTab === "flights" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-700">Flights &amp; Trains</p>
                    <p className="text-xs text-slate-400">Add flight/train segments or alternative quote options</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => addService("flight")}
                      className="flex items-center gap-1 px-3 py-1.5 bg-cyan-50 text-cyan-700 rounded-lg text-xs font-semibold hover:bg-cyan-100 cursor-pointer"
                    >
                      <Plus size={14} /> Add Flight
                    </button>
                    <button
                      type="button"
                      onClick={() => addService("train")}
                      className="flex items-center gap-1 px-3 py-1.5 bg-orange-50 text-orange-700 rounded-lg text-xs font-semibold hover:bg-orange-100 cursor-pointer"
                    >
                      <Plus size={14} /> Add Train
                    </button>
                  </div>
                </div>

                {flightsList.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-6 border-2 border-dashed border-slate-200 rounded-xl">
                    No flights or trains added yet.
                  </p>
                ) : (
                  flightsList.map(({ row, idx }, fIdx) => {
                    const isTrain = row.serviceType === "train";
                    const d = row.details;
                    return (
                      <div
                        key={row.uid}
                        className={`border rounded-xl p-4 space-y-3 ${isTrain ? "border-orange-200 bg-orange-50/25" : "border-slate-200"}`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`text-sm font-bold ${isTrain ? "text-orange-600" : "text-cyan-700"}`}>
                              {isTrain ? "🚆 Train" : "✈ Flight"} {fIdx + 1}
                            </span>
                            <select
                              value={row.optionGroup}
                              onChange={(e) => updateService(idx, { optionGroup: e.target.value })}
                              className="px-2.5 py-1 border border-indigo-200 rounded-lg text-xs font-semibold text-indigo-800 bg-indigo-50/70"
                            >
                              <option value="Primary Itinerary">Primary Itinerary</option>
                              <option value="Option 1 (Recommended)">Option 1 (Recommended)</option>
                              <option value="Option 2 (Alternative)">Option 2 (Alternative)</option>
                              <option value="Option 3 (Alternative)">Option 3 (Alternative)</option>
                            </select>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex items-center bg-slate-100 rounded-lg p-0.5 text-xs font-semibold">
                              <button
                                type="button"
                                onClick={() => updateService(idx, { serviceType: "flight" })}
                                className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${!isTrain ? "bg-white text-cyan-700 shadow-sm" : "text-slate-500"}`}
                              >
                                ✈ Flight
                              </button>
                              <button
                                type="button"
                                onClick={() => updateService(idx, { serviceType: "train" })}
                                className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${isTrain ? "bg-white text-orange-600 shadow-sm" : "text-slate-500"}`}
                              >
                                🚆 Train
                              </button>
                            </div>
                            {services.length > 1 && (
                              <button type="button" onClick={() => removeService(idx)} className="p-1 text-red-400 hover:text-red-600 cursor-pointer">
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        </div>

                        {!isTrain && (
                          <div className="rounded-xl border border-cyan-100 bg-cyan-50/40 p-3 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <AirlineLogoBadge airline={d.airline} flightNumber={d.flightNumber} logoUrl={row.logoUrl} size="md" showName />
                              <button
                                type="button"
                                onClick={() => {
                                  if (logoCreatorIdx === idx) setLogoCreatorIdx(null);
                                  else {
                                    setLogoCreatorIdx(idx);
                                    setNewAirlineName(d.airline || "");
                                    setNewAirlineCode("");
                                    setNewAirlineLogoUrl(row.logoUrl || "");
                                  }
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-cyan-300 text-cyan-800 text-[11px] font-bold hover:bg-cyan-50 cursor-pointer"
                              >
                                <ImagePlus size={12} /> {logoCreatorIdx === idx ? "Close Logo Form" : "+ Custom Airline / Logo"}
                              </button>
                            </div>
                            {logoCreatorIdx === idx && (
                              <div className="rounded-xl bg-white border border-cyan-200 p-3 space-y-2 text-xs">
                                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                                  <input type="text" value={newAirlineName} onChange={(e) => setNewAirlineName(e.target.value)} placeholder="Airline Name" className="px-2.5 py-1.5 border border-slate-200 rounded-lg" />
                                  <input type="text" maxLength={3} value={newAirlineCode} onChange={(e) => setNewAirlineCode(e.target.value.toUpperCase())} placeholder="Code (VJ)" className="px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono uppercase" />
                                  <input type="url" value={newAirlineLogoUrl} onChange={(e) => setNewAirlineLogoUrl(e.target.value)} placeholder="Logo URL" className="px-2.5 py-1.5 border border-slate-200 rounded-lg sm:col-span-2" />
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer">
                                    <Upload size={12} /> Upload Logo
                                    <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
                                      const file = e.target.files?.[0];
                                      if (!file) return;
                                      try {
                                        const formData = new FormData();
                                        formData.append("image", file);
                                        const uploadRes = await api.post("/upload", formData, {
                                          headers: { "Content-Type": "multipart/form-data" },
                                        });
                                        const hostedUrl = uploadRes?.data?.url || uploadRes?.data?.imageUrl || uploadRes?.url;
                                        if (hostedUrl) {
                                          setNewAirlineLogoUrl(hostedUrl);
                                          return;
                                        }
                                      } catch {}
                                      const r = new FileReader();
                                      r.onload = () => typeof r.result === "string" && setNewAirlineLogoUrl(r.result);
                                      r.readAsDataURL(file);
                                    }} />
                                  </label>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const cleanName = newAirlineName.trim();
                                      if (!cleanName) return;
                                      const cleanCode = (newAirlineCode.trim() || cleanName.slice(0, 2)).toUpperCase();
                                      const cleanUrl = newAirlineLogoUrl.trim();
                                      setCustomAirlines(await saveCustomAirlineGlobally({ name: cleanName, code: cleanCode, primaryColor: newAirlineColor, accentColor: "#F5A623", localImage: cleanUrl || undefined, aliases: [cleanName.toLowerCase(), cleanCode.toLowerCase()] }));
                                      updateServiceDetail(idx, "airline", cleanName);
                                      updateService(idx, { logoUrl: cleanUrl });
                                      setLogoCreatorIdx(null);
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-cyan-600 text-white font-bold cursor-pointer"
                                  >
                                    Save &amp; Apply
                                  </button>
                                </div>
                              </div>
                            )}
                            <div className="flex flex-wrap gap-1.5">
                              {[...customAirlines, ...POPULAR_AIRLINE_PRESETS].map((preset) => (
                                <button
                                  key={`${preset.code}-${preset.name}`}
                                  type="button"
                                  onClick={() => {
                                    updateServiceDetail(idx, "airline", preset.name);
                                    updateService(idx, { logoUrl: preset.localImage || "" });
                                    if (!d.flightNumber) updateServiceDetail(idx, "flightNumber", `${preset.code} `);
                                  }}
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${(d.airline || "").toLowerCase() === preset.name.toLowerCase()
                                      ? "bg-white border-cyan-500 text-cyan-800 ring-1 ring-cyan-400"
                                      : "bg-white border-slate-200 text-slate-700"
                                    }`}
                                >
                                  <AirlineLogoBadge airline={preset.name} logoUrl={preset.localImage} size="sm" />
                                  <span>{preset.name}</span>
                                </button>
                              ))}
                            </div>
                            <datalist id="micro-airline-datalist">
                              {getAllAirlines().map((item) => <option key={`${item.code}-${item.name}`} value={item.name} />)}
                            </datalist>
                          </div>
                        )}

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Date</label>
                            <input type="date" value={row.serviceDate} onChange={(e) => updateService(idx, { serviceDate: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">{isTrain ? "Train Name & No." : "Airline"}</label>
                            <input
                              type="text"
                              list={!isTrain ? "micro-airline-datalist" : undefined}
                              value={isTrain ? (d.trainNameNo || "") : (d.airline || "")}
                              onChange={(e) => updateServiceDetail(idx, isTrain ? "trainNameNo" : "airline", e.target.value)}
                              placeholder={isTrain ? "20643 Vande Bharat" : "IndiGo"}
                              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                            />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">{isTrain ? "Class" : "Flight No."}</label>
                            <input
                              type="text"
                              value={isTrain ? (d.travelClass || "") : (d.flightNumber || "")}
                              onChange={(e) => updateServiceDetail(idx, isTrain ? "travelClass" : "flightNumber", e.target.value)}
                              placeholder={isTrain ? "Executive Chair (EC)" : "6E 2142"}
                              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                            />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">{priceFieldLabel}</label>
                            <input type="number" min="0" value={row.sellingPrice} onChange={(e) => updateService(idx, { sellingPrice: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-semibold" />
                            <p className="text-[10px] text-slate-500 mt-1">
                              {renderPriceBreakdown(row.sellingPrice)}
                              {!isTrain && Array.isArray(d.connectingSegments) && d.connectingSegments.length > 0 && (
                                <span className="block text-cyan-700 font-semibold">Single price covers all {d.connectingSegments.length + 1} segments</span>
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">From</label>
                            {isTrain ? (
                              <input type="text" value={d.from || ""} onChange={(e) => updateServiceDetail(idx, "from", e.target.value)} placeholder="New Delhi (NDLS)" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                            ) : (
                              <AirportSelect value={d.from || ""} onChange={(v) => updateServiceDetail(idx, "from", v)} placeholder="Mumbai (BOM)" />
                            )}
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">
                              {!isTrain && Array.isArray(d.connectingSegments) && d.connectingSegments.length > 0 ? "Layover / Stop Airport" : "To"}
                            </label>
                            {isTrain ? (
                              <input type="text" value={d.to || ""} onChange={(e) => updateServiceDetail(idx, "to", e.target.value)} placeholder="Goa (MAO)" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                            ) : (
                              <AirportSelect
                                value={d.to || ""}
                                onChange={(v) => {
                                  const conn: FlightSegmentItem[] = Array.isArray(d.connectingSegments) ? [...d.connectingSegments] : [];
                                  if (conn.length > 0 && (!conn[0].from || conn[0].from === d.to)) {
                                    conn[0] = { ...conn[0], from: v };
                                    updateServiceDetails(idx, { to: v, connectingSegments: conn });
                                  } else {
                                    updateServiceDetail(idx, "to", v);
                                  }
                                }}
                                placeholder="Dubai (DXB)"
                              />
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Departure (Hrs)</label>
                            <TimePicker value={d.departure || ""} onChange={(v) => updateServiceDetail(idx, "departure", v)} placeholder="06:30" className="px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Arrival (Hrs)</label>
                            <TimePicker value={d.arrival || ""} onChange={(v) => updateServiceDetail(idx, "arrival", v)} placeholder="21:15" className="px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                          </div>
                        </div>

                        {!isTrain && (
                          <>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                              <div>
                                <label className="text-xs font-medium text-slate-500 mb-1 block">Stops</label>
                                <select
                                  value={d.stops || "Non Stop"}
                                  onChange={(e) => {
                                    const nextStops = e.target.value;
                                    const curConn: FlightSegmentItem[] = Array.isArray(d.connectingSegments) ? [...d.connectingSegments] : [];
                                    if (nextStops === "Non Stop") {
                                      updateServiceDetails(idx, { stops: nextStops, connectingSegments: [] });
                                      return;
                                    }
                                    const targetConn = nextStops === "2 Stops" ? 2 : 1;
                                    while (curConn.length < targetConn) {
                                      const prevFromStop = curConn.length === 0 ? (d.to || "") : (curConn[curConn.length - 1]?.to || "");
                                      curConn.push({
                                        date: row.serviceDate || "",
                                        airline: d.airline || "",
                                        flightNumber: "",
                                        from: prevFromStop,
                                        to: "",
                                        departure: "",
                                        arrival: "",
                                        layoverDuration: "",
                                      });
                                    }
                                    if (curConn.length > targetConn) curConn.length = targetConn;
                                    updateServiceDetails(idx, { stops: nextStops, connectingSegments: curConn });
                                  }}
                                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                                >
                                  <option value="Non Stop">Non Stop</option>
                                  <option value="1 Stop">1 Stop</option>
                                  <option value="2 Stops">2 Stops</option>
                                </select>
                              </div>
                              {(() => {
                                const connList: FlightSegmentItem[] = Array.isArray(d.connectingSegments) ? d.connectingSegments : [];
                                const autoDur = computeAutoFlightDuration(row.serviceDate, d);
                                const curDur = d.duration || d.layover || "";
                                const isAutoSynced = Boolean(autoDur && curDur === autoDur);
                                return (
                                  <div>
                                    <div className="flex items-center justify-between gap-1 mb-1">
                                      <label className="text-xs font-medium text-slate-500">
                                        {connList.length > 0 ? "Total Duration" : "Duration"}
                                      </label>
                                      {autoDur && (
                                        isAutoSynced ? (
                                          <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded">
                                            Auto
                                          </span>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              updateServiceDetails(idx, {
                                                duration: autoDur,
                                                layover: connList.length > 0 ? autoDur : "",
                                              })
                                            }
                                            className="text-[10px] font-semibold text-cyan-700 hover:underline cursor-pointer"
                                            title={`Use auto-calculated duration (${autoDur})`}
                                          >
                                            Auto: {autoDur}
                                          </button>
                                        )
                                      )}
                                    </div>
                                    <input
                                      type="text"
                                      value={curDur}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        updateServiceDetails(idx, {
                                          duration: val,
                                          layover: connList.length > 0 ? val : "",
                                        });
                                      }}
                                      placeholder={autoDur || (connList.length > 0 ? "e.g. 6h 55m" : "e.g. 1h 25m")}
                                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                                    />
                                  </div>
                                );
                              })()}
                              <div>
                                <label className="text-xs font-medium text-slate-500 mb-1 block">Cabin Baggage</label>
                                <input type="text" value={d.cabinBaggage || ""} onChange={(e) => updateServiceDetail(idx, "cabinBaggage", e.target.value)} placeholder="7 Kgs" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                              </div>
                              <div>
                                <label className="text-xs font-medium text-slate-500 mb-1 block">Check-in Baggage</label>
                                <input type="text" value={d.checkinBaggage || ""} onChange={(e) => updateServiceDetail(idx, "checkinBaggage", e.target.value)} placeholder="15 / 30 Kgs" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                              </div>
                            </div>

                            {Array.isArray(d.connectingSegments) && d.connectingSegments.length > 0 && (
                              <div className="space-y-3 pt-2 border-t border-cyan-100">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-bold text-cyan-800 uppercase tracking-wide">
                                    Connecting Flight Segment(s) — Included in Single Ticket Price
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const cur: FlightSegmentItem[] = [...(d.connectingSegments || [])];
                                      const prevStop = cur.length > 0 ? (cur[cur.length - 1]?.to || "") : (d.to || "");
                                      const nextList = [
                                        ...cur,
                                        {
                                          date: row.serviceDate || "",
                                          airline: d.airline || "",
                                          flightNumber: "",
                                          from: prevStop,
                                          to: "",
                                          departure: "",
                                          arrival: "",
                                          layoverDuration: "",
                                        },
                                      ];
                                      updateServiceDetails(idx, {
                                        connectingSegments: nextList,
                                        stops: nextList.length === 1 ? "1 Stop" : "2 Stops",
                                      });
                                    }}
                                    className="text-[11px] font-semibold text-cyan-700 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 px-2.5 py-1 rounded-md inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Plus size={12} /> Add Stop Segment
                                  </button>
                                </div>

                                {(d.connectingSegments as FlightSegmentItem[]).map((seg, sIdx) => {
                                  const prevArr = sIdx === 0 ? d.arrival : d.connectingSegments[sIdx - 1]?.arrival;
                                  const prevDate = sIdx === 0 ? row.serviceDate : (d.connectingSegments[sIdx - 1]?.date || row.serviceDate);
                                  const segDate = seg.date || prevDate;
                                  const prevStopAirport = sIdx === 0 ? d.to : d.connectingSegments[sIdx - 1]?.to;
                                  const autoLayover = formatHmDiff(prevArr, seg.departure, prevDate, segDate);
                                  const segFlightDur = formatHmDiff(seg.departure, seg.arrival, segDate, segDate);
                                  const updateSeg = (patch: Partial<FlightSegmentItem>) => {
                                    const next = [...d.connectingSegments];
                                    next[sIdx] = { ...next[sIdx], ...patch };
                                    updateServiceDetail(idx, "connectingSegments", next);
                                  };
                                  return (
                                    <div key={sIdx} className="rounded-xl border border-amber-200/80 bg-amber-50/30 p-3 space-y-2.5">
                                      <div className="space-y-2">
                                        <div className="flex items-center justify-between gap-2">
                                          <div className="flex items-center gap-2 flex-wrap">
                                            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[11px] font-bold">
                                              Connecting Flight #{sIdx + 2}
                                            </span>
                                            {segFlightDur && (
                                              <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600 text-[10px] font-semibold">
                                                Flight: {segFlightDur}
                                              </span>
                                            )}
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const next = d.connectingSegments.filter((_: any, i: number) => i !== sIdx);
                                              updateServiceDetails(idx, {
                                                connectingSegments: next,
                                                stops: next.length === 0 ? "Non Stop" : next.length === 1 ? "1 Stop" : "2 Stops",
                                              });
                                            }}
                                            className="text-red-400 hover:text-red-600 p-1 cursor-pointer"
                                            title="Remove connecting segment"
                                          >
                                            <Trash2 size={13} />
                                          </button>
                                        </div>
                                        <div>
                                          <input
                                            type="text"
                                            value={seg.layoverDuration || ""}
                                            onChange={(e) => updateSeg({ layoverDuration: e.target.value })}
                                            placeholder={
                                              autoLayover
                                                ? `${autoLayover} layover${prevStopAirport ? ` · ${prevStopAirport}` : ""} (auto)`
                                                : `Layover note (e.g. 1h 30m layover · ${prevStopAirport || "Transit"} · Change of planes)`
                                            }
                                            className="w-full px-2.5 py-1.5 border border-amber-200 bg-white rounded-lg text-xs"
                                          />
                                        </div>
                                      </div>

                                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                                        <div>
                                          <label className="text-[11px] font-medium text-slate-500 mb-0.5 block">Date</label>
                                          <input
                                            type="date"
                                            value={seg.date || row.serviceDate}
                                            onChange={(e) => updateSeg({ date: e.target.value })}
                                            className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-lg text-xs"
                                          />
                                        </div>
                                        <div>
                                          <label className="text-[11px] font-medium text-slate-500 mb-0.5 block">Airline</label>
                                          <input
                                            type="text"
                                            list="micro-airline-datalist"
                                            value={seg.airline || ""}
                                            onChange={(e) => updateSeg({ airline: e.target.value })}
                                            placeholder={d.airline || "IndiGo"}
                                            className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-lg text-xs"
                                          />
                                        </div>
                                        <div>
                                          <label className="text-[11px] font-medium text-slate-500 mb-0.5 block">Flight No.</label>
                                          <input
                                            type="text"
                                            value={seg.flightNumber || ""}
                                            onChange={(e) => updateSeg({ flightNumber: e.target.value })}
                                            placeholder="6E 5095"
                                            className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-lg text-xs"
                                          />
                                        </div>
                                      </div>

                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                        <div>
                                          <label className="text-[11px] font-medium text-slate-500 mb-0.5 block">From</label>
                                          <AirportSelect
                                            value={seg.from || ""}
                                            onChange={(v) => updateSeg({ from: v })}
                                            placeholder={prevStopAirport || "Navi Mumbai (NMI)"}
                                            compact
                                          />
                                        </div>
                                        <div>
                                          <label className="text-[11px] font-medium text-slate-500 mb-0.5 block">To</label>
                                          <AirportSelect
                                            value={seg.to || ""}
                                            onChange={(v) => {
                                              const next = [...d.connectingSegments];
                                              next[sIdx] = { ...next[sIdx], to: v };
                                              if (next[sIdx + 1] && (!next[sIdx + 1].from || next[sIdx + 1].from === seg.to)) {
                                                next[sIdx + 1] = { ...next[sIdx + 1], from: v };
                                              }
                                              updateServiceDetail(idx, "connectingSegments", next);
                                            }}
                                            placeholder="Varanasi (VNS)"
                                            compact
                                          />
                                        </div>
                                      </div>

                                      <div className="grid grid-cols-2 gap-2.5">
                                        <div>
                                          <label className="text-[11px] font-medium text-slate-500 mb-0.5 block">Departure (Hrs)</label>
                                          <TimePicker
                                            value={seg.departure || ""}
                                            onChange={(v) => updateSeg({ departure: v })}
                                            placeholder="10:50"
                                            className="px-2.5 py-1.5 border border-slate-200 bg-white rounded-lg text-xs"
                                          />
                                        </div>
                                        <div>
                                          <label className="text-[11px] font-medium text-slate-500 mb-0.5 block">Arrival (Hrs)</label>
                                          <TimePicker
                                            value={seg.arrival || ""}
                                            onChange={(v) => updateSeg({ arrival: v })}
                                            placeholder="12:50"
                                            className="px-2.5 py-1.5 border border-slate-200 bg-white rounded-lg text-xs"
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </>
                        )}

                        <ListInput
                          label="Flight / Fare Notes (bullet points shown to customer)"
                          items={Array.isArray(d.points) ? d.points : []}
                          onChange={(pts) => updateServiceDetail(idx, "points", pts)}
                          placeholder="e.g. Complimentary meal included | Free seat selection"
                        />
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* ── SUB-TAB 2: STAY / HOTELS (Exact Package Stay UI + Options + Room Categories + Images!) ── */}
            {serviceSubTab === "stay" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-700">Hotels / Stays</p>
                  <button type="button" onClick={() => addService("hotel")} className="flex items-center gap-1 px-3 py-1.5 bg-cyan-50 text-cyan-700 rounded-lg text-xs font-semibold hover:bg-cyan-100 cursor-pointer">
                    <Plus size={14} /> Add Stay
                  </button>
                </div>

                {stayList.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-6 border-2 border-dashed border-slate-200 rounded-xl">
                    No hotels added yet. Click &quot;Add Stay&quot; to add one.
                  </p>
                ) : (
                  stayList.map(({ row, idx }, sIdx) => {
                    const d = row.details;
                    const roomCategories: RoomCategoryItem[] = Array.isArray(d.roomCategories) && d.roomCategories.length > 0
                      ? d.roomCategories
                      : [{ roomType: typeof d.roomCategories === "string" ? d.roomCategories : (d.roomCategory || "Deluxe Room"), rooms: 1 }];
                    const stayOptions: HotelOptionItem[] = Array.isArray(d.options) ? d.options : [];
                    return (
                      <div key={row.uid} className="border border-slate-200 rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-cyan-700">Stay {sIdx + 1}</span>
                          {services.length > 1 && (
                            <button type="button" onClick={() => removeService(idx)} className="p-1 text-red-400 hover:text-red-600 cursor-pointer">
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>

                        <input type="text" value={d.hotelName || ""} onChange={(e) => updateServiceDetail(idx, "hotelName", e.target.value)} placeholder="Hotel/Resort name (e.g. JW Marriott Marquis)" className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                        <input type="text" value={d.city || ""} onChange={(e) => updateServiceDetail(idx, "city", e.target.value)} placeholder="Location / City / Address (e.g. Business Bay, Dubai)" className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          <input type="text" value={d.rating || ""} onChange={(e) => updateServiceDetail(idx, "rating", e.target.value)} placeholder="Rating (5-Star)" className="px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                          <input
                            type="number"
                            min="1"
                            value={d.nights || ""}
                            onChange={(e) => {
                              const rawNights = e.target.value;
                              const nightsNum = parseInt(rawNights, 10);
                              const baseIn = d.checkIn || row.serviceDate;
                              if (baseIn && !isNaN(nightsNum) && nightsNum >= 1) {
                                updateServiceDetails(idx, {
                                  nights: rawNights,
                                  checkIn: baseIn,
                                  checkOut: addDaysYmd(baseIn, nightsNum),
                                });
                              } else {
                                updateServiceDetail(idx, "nights", rawNights);
                              }
                            }}
                            placeholder="Nights"
                            className="px-3 py-2 border border-slate-200 rounded-lg text-sm"
                          />
                          <input type="text" value={d.mealPlan || ""} onChange={(e) => updateServiceDetail(idx, "mealPlan", e.target.value)} placeholder="Meal Plan (CP)" className="px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                          <div>
                            <input type="number" min="0" value={row.sellingPrice} onChange={(e) => updateService(idx, { sellingPrice: e.target.value })} placeholder={priceFieldLabel} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-semibold" />
                            <p className="text-[10px] text-slate-500 mt-0.5">{renderPriceBreakdown(row.sellingPrice)}</p>
                          </div>
                        </div>

                        {/* Interactive Room Categories */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Room Categories</span>
                            <button
                              type="button"
                              onClick={() => updateServiceDetail(idx, "roomCategories", [...roomCategories, { roomType: "", rooms: 1 }])}
                              className="text-[11px] font-semibold text-cyan-600 hover:text-cyan-800 bg-cyan-50 px-2 py-1 rounded-md border border-cyan-100 flex items-center gap-1 cursor-pointer"
                            >
                              <Plus size={11} /> Add Room Type
                            </button>
                          </div>
                          {roomCategories.map((cat, ci) => (
                            <div key={ci} className="flex items-center gap-2">
                              <input
                                type="text"
                                value={cat.roomType}
                                onChange={(e) => updateServiceDetail(idx, "roomCategories", roomCategories.map((c, i) => i === ci ? { ...c, roomType: e.target.value } : c))}
                                placeholder="Room type (e.g. Deluxe Room)"
                                className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm"
                              />
                              <input
                                type="number"
                                min={1}
                                value={cat.rooms || 1}
                                onChange={(e) => updateServiceDetail(idx, "roomCategories", roomCategories.map((c, i) => i === ci ? { ...c, rooms: Math.max(1, Number(e.target.value) || 1) } : c))}
                                className="w-16 px-3 py-2 border border-slate-200 rounded-lg text-sm"
                              />
                              <span className="text-xs text-slate-400">rm</span>
                              {roomCategories.length > 1 && (
                                <button type="button" onClick={() => updateServiceDetail(idx, "roomCategories", roomCategories.filter((_, i) => i !== ci))} className="p-1 text-red-400 hover:text-red-600 cursor-pointer">
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Check-in</label>
                            <input
                              type="date"
                              value={d.checkIn || row.serviceDate}
                              onChange={(e) => {
                                const nextIn = e.target.value;
                                const nightsNum = Math.max(1, parseInt(String(d.nights || ""), 10) || 1);
                                updateServiceDetails(
                                  idx,
                                  {
                                    checkIn: nextIn,
                                    ...(nextIn ? { checkOut: addDaysYmd(nextIn, nightsNum) } : {}),
                                  },
                                  { serviceDate: nextIn }
                                );
                              }}
                              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                            />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Check-out</label>
                            <input
                              type="date"
                              value={d.checkOut || row.serviceDate}
                              onChange={(e) => {
                                const nextOut = e.target.value;
                                const baseIn = d.checkIn || row.serviceDate;
                                const diff = baseIn && nextOut ? diffDaysYmd(baseIn, nextOut) : null;
                                if (diff !== null && diff >= 1) {
                                  updateServiceDetails(idx, { checkOut: nextOut, nights: String(diff) });
                                } else {
                                  updateServiceDetail(idx, "checkOut", nextOut);
                                }
                              }}
                              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                            />
                          </div>
                        </div>

                        {/* Stay Remark & Show to Customer Toggle */}
                        <div className="space-y-2 pt-1 border-t border-slate-100">
                          <textarea
                            rows={2}
                            value={d.remark || ""}
                            onChange={(e) => updateServiceDetail(idx, "remark", e.target.value)}
                            placeholder="Stay remark / notes (e.g. Complimentary breakfast, honeymoon decor...)"
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm resize-none"
                          />
                          <div className="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-lg border border-slate-200/80">
                            <label className="flex items-center gap-2 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={!!d.showRemarkToCustomer}
                                onChange={(e) => updateServiceDetail(idx, "showRemarkToCustomer", e.target.checked)}
                                className="w-4 h-4 rounded text-cyan-600 cursor-pointer"
                              />
                              <span className="text-xs font-semibold text-slate-700">Show remark to customer</span>
                            </label>
                            <span className={`text-[11px] flex items-center gap-1 ${d.showRemarkToCustomer ? "text-emerald-600 font-semibold" : "text-slate-400"}`}>
                              {d.showRemarkToCustomer ? <><Eye size={12} /> Visible on client quote</> : <><EyeOff size={12} /> Internal note</>}
                            </span>
                          </div>
                        </div>

                        {/* Hotel Options (Dynamic Pricing like Packages!) */}
                        <div className="pt-2 border-t border-slate-100">
                          <div className="flex items-center justify-between mb-2">
                            <label className="flex items-center gap-2 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={!!d.hasOptions}
                                onChange={() => {
                                  const next = !d.hasOptions;
                                  updateServiceDetail(idx, "hasOptions", next);
                                  if (next && stayOptions.length === 0) {
                                    updateServiceDetail(idx, "options", [{ optionId: `opt-${Date.now()}`, isDefault: true, name: d.hotelName || "", rating: d.rating || "4-Star", roomType: roomCategories[0]?.roomType || "Deluxe Room", priceDifference: 0, remark: "" }]);
                                  }
                                }}
                                className="w-4 h-4 rounded text-cyan-600 cursor-pointer"
                              />
                              <span className="text-xs font-bold text-slate-800">Enable Hotel Options for Client Selection</span>
                              <span className="text-[10px] bg-cyan-100 text-cyan-800 font-semibold px-2 py-0.5 rounded-full">Dynamic Pricing</span>
                            </label>
                            {d.hasOptions && (
                              <button
                                type="button"
                                onClick={() => updateServiceDetail(idx, "options", [...stayOptions, { optionId: `opt-${Date.now()}`, isDefault: false, name: "", rating: "", roomType: "", priceDifference: 0, remark: "" }])}
                                className="flex items-center gap-1 text-xs text-cyan-700 font-semibold bg-cyan-50 px-2.5 py-1 rounded-md cursor-pointer"
                              >
                                <Plus size={12} /> Add Hotel Option
                              </button>
                            )}
                          </div>

                          {d.hasOptions && (
                            <div className="space-y-2.5 bg-slate-50/80 p-3 rounded-xl border border-slate-200">
                              {stayOptions.map((opt, oIdx) => (
                                <div key={opt.optionId || oIdx} className="bg-white p-3 rounded-lg border border-slate-200 space-y-2">
                                  <div className="flex items-center justify-between">
                                    <label className="flex items-center gap-1.5 cursor-pointer text-xs font-semibold">
                                      <input
                                        type="radio"
                                        name={`stay_def_${row.uid}`}
                                        checked={!!opt.isDefault}
                                        onChange={() => updateServiceDetail(idx, "options", stayOptions.map((o, i) => ({ ...o, isDefault: i === oIdx, priceDifference: i === oIdx ? 0 : o.priceDifference })))}
                                        className="w-3.5 h-3.5 text-cyan-600"
                                      />
                                      <span className={opt.isDefault ? "text-emerald-700 font-bold" : "text-slate-500"}>
                                        {opt.isDefault ? "Base Hotel (Included ₹0)" : "Set as Base Hotel"}
                                      </span>
                                    </label>
                                    {stayOptions.length > 1 && (
                                      <button type="button" onClick={() => updateServiceDetail(idx, "options", stayOptions.filter((_, i) => i !== oIdx))} className="text-slate-400 hover:text-red-500 cursor-pointer">
                                        <Trash2 size={13} />
                                      </button>
                                    )}
                                  </div>
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                                    <input type="text" value={opt.name} onChange={(e) => updateServiceDetail(idx, "options", stayOptions.map((o, i) => i === oIdx ? { ...o, name: e.target.value } : o))} placeholder="Hotel name" className="px-2.5 py-1.5 border border-slate-200 rounded text-xs" />
                                    <input type="text" value={opt.roomType || ""} onChange={(e) => updateServiceDetail(idx, "options", stayOptions.map((o, i) => i === oIdx ? { ...o, roomType: e.target.value } : o))} placeholder="Room category" className="px-2.5 py-1.5 border border-slate-200 rounded text-xs" />
                                    <div className="flex items-center gap-2">
                                      <input type="text" value={opt.rating || ""} onChange={(e) => updateServiceDetail(idx, "options", stayOptions.map((o, i) => i === oIdx ? { ...o, rating: e.target.value } : o))} placeholder="5-Star" className="w-1/2 px-2.5 py-1.5 border border-slate-200 rounded text-xs" />
                                      <input type="number" disabled={opt.isDefault} value={opt.isDefault ? 0 : (opt.priceDifference ?? 0)} onChange={(e) => updateServiceDetail(idx, "options", stayOptions.map((o, i) => i === oIdx ? { ...o, priceDifference: Number(e.target.value) || 0 } : o))} placeholder="+₹ Delta" className="w-1/2 px-2 py-1.5 border border-slate-200 rounded text-xs disabled:bg-slate-100" />
                                    </div>
                                  </div>
                                  <input type="text" value={opt.remark || ""} onChange={(e) => updateServiceDetail(idx, "options", stayOptions.map((o, i) => i === oIdx ? { ...o, remark: e.target.value } : o))} placeholder="Amenities / remark" className="w-full px-2.5 py-1.5 border border-slate-200 rounded text-xs" />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <MultiImageUpload
                          images={Array.isArray(d.images) ? d.images : []}
                          onChange={(imgs) => updateServiceDetail(idx, "images", imgs)}
                          folder="micro-bookings/stays"
                          label="Hotel / Room Images"
                        />
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* ── SUB-TAB 3: ACTIVITIES (DayActivitiesInput with Photos + Points + Images!) ── */}
            {serviceSubTab === "activity" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-700">Activities &amp; Sightseeing</p>
                    <p className="text-xs text-slate-400">Add experiences with photos, highlight points &amp; time slots</p>
                  </div>
                  <button type="button" onClick={() => addService("activity")} className="flex items-center gap-1 px-3 py-1.5 bg-cyan-50 text-cyan-700 rounded-lg text-xs font-semibold hover:bg-cyan-100 cursor-pointer">
                    <Plus size={14} /> Add Activity Group
                  </button>
                </div>

                {activityList.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-6 border-2 border-dashed border-slate-200 rounded-xl">
                    No activities added yet. Click &quot;Add Activity Group&quot; to add one.
                  </p>
                ) : (
                  activityList.map(({ row, idx }, aIdx) => {
                    const d = row.details;
                    return (
                      <div key={row.uid} className="border border-slate-200 rounded-xl p-4 space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-cyan-700">Activity / Experience #{aIdx + 1}</span>
                          {services.length > 1 && (
                            <button type="button" onClick={() => removeService(idx)} className="p-1 text-red-400 hover:text-red-600 cursor-pointer">
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                          <div className="sm:col-span-2">
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Title / Experience Name</label>
                            <input type="text" value={d.activityName || ""} onChange={(e) => updateServiceDetail(idx, "activityName", e.target.value)} placeholder="e.g. Burj Khalifa At The Top + Desert Safari" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Activity Date</label>
                            <input type="date" value={row.serviceDate} onChange={(e) => updateService(idx, { serviceDate: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">{priceFieldLabel}</label>
                            <input type="number" min="0" value={row.sellingPrice} onChange={(e) => updateService(idx, { sellingPrice: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-semibold" />
                            <p className="text-[10px] text-slate-500 mt-1">{renderPriceBreakdown(row.sellingPrice)}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Venue / Pickup Point</label>
                            <input type="text" value={d.venue || ""} onChange={(e) => updateServiceDetail(idx, "venue", e.target.value)} placeholder="e.g. Dubai Mall / Hotel Lobby Pickup" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Time Slot / Duration</label>
                            <input type="text" value={d.timeSlot || ""} onChange={(e) => updateServiceDetail(idx, "timeSlot", e.target.value)} placeholder="e.g. 05:30 PM – 09:00 PM" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                          </div>
                        </div>

                        {/* Interactive Activity List with Photos (exact Package Itinerary UI!) */}
                        <div>
                          <label className="text-xs font-medium text-slate-500 mb-1 block">Activities &amp; Photos (Drag to reorder · Double-click to edit · Attach Photo)</label>
                          <DayActivitiesInput
                            activities={Array.isArray(d.activityItems) ? d.activityItems : []}
                            onChange={(items) => updateServiceDetail(idx, "activityItems", items)}
                            placeholder="Add activity or sightseeing point (e.g. Dune Bashing + BBQ Dinner)"
                          />
                        </div>

                        {/* Interactive Points / Inclusions */}
                        <ListInput
                          label="Key Points / Inclusions"
                          items={Array.isArray(d.inclusionsList) ? d.inclusionsList : []}
                          onChange={(pts) => updateServiceDetail(idx, "inclusionsList", pts)}
                          placeholder="e.g. Fast-track entry | Private AC 4x4 | Buffet dinner"
                        />

                        <MultiImageUpload
                          images={Array.isArray(d.images) ? d.images : []}
                          onChange={(imgs) => updateServiceDetail(idx, "images", imgs)}
                          folder="micro-bookings/activities"
                          label="Additional Gallery Photos"
                        />
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* ── SUB-TAB 4: TRANSFERS (Exact Package Transfers UI: Route Legs + Stops + ListInput + Images!) ── */}
            {serviceSubTab === "transfers" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-700">Transfers, Cabs, Bus &amp; Ferries</p>
                    <p className="text-xs text-slate-400">Interactive route legs, stop chips, details &amp; vehicle photos</p>
                  </div>
                  <button type="button" onClick={() => addService("cab")} className="flex items-center gap-1 px-3 py-1.5 bg-cyan-50 text-cyan-700 rounded-lg text-xs font-semibold hover:bg-cyan-100 cursor-pointer">
                    <Plus size={14} /> Add Transfer
                  </button>
                </div>

                {transferList.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-6 border-2 border-dashed border-slate-200 rounded-xl">
                    No transfers added yet. Click &quot;Add Transfer&quot; to add one.
                  </p>
                ) : (
                  transferList.map(({ row, idx }, tIdx) => {
                    const d = row.details;
                    const legs: TransferLegItem[] = Array.isArray(d.legs) && d.legs.length > 0
                      ? d.legs
                      : [{ from: d.pickup || "", to: d.drop || "", stops: [], transferType: d.transportMode || "Private Transfer", vehicleType: d.vehicleType || "" }];
                    return (
                      <div key={row.uid} className="border border-slate-200 rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-cyan-700">Transfer {tIdx + 1}</span>
                          {services.length > 1 && (
                            <button type="button" onClick={() => removeService(idx)} className="p-1 text-red-400 hover:text-red-600 cursor-pointer">
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>

                        {(() => {
                          const fromD = d.startDate || row.serviceDate;
                          const toD = d.endDate && d.endDate >= fromD ? d.endDate : fromD;
                          const msDiff = new Date(toD).getTime() - new Date(fromD).getTime();
                          const totalDays = !isNaN(msDiff) && msDiff >= 0 ? Math.round(msDiff / 86400000) + 1 : 1;
                          return (
                            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                              <div className="sm:col-span-2">
                                <label className="text-xs font-medium text-slate-500 mb-1 block">Transfer Title</label>
                                <input type="text" value={d.title || ""} onChange={(e) => updateServiceDetail(idx, "title", e.target.value)} placeholder="e.g. 5-Day Innova Disposal / Airport Transfer" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                              </div>
                              <div>
                                <label className="text-xs font-medium text-slate-500 mb-1 block">From Date</label>
                                <input
                                  type="date"
                                  value={fromD}
                                  onChange={(e) => {
                                    const nextFrom = e.target.value;
                                    updateService(idx, {
                                      serviceDate: nextFrom,
                                      details: {
                                        ...d,
                                        startDate: nextFrom,
                                        endDate: d.endDate && d.endDate < nextFrom ? nextFrom : (d.endDate || nextFrom),
                                      },
                                    });
                                  }}
                                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                                />
                              </div>
                              <div>
                                <label className="text-xs font-medium text-slate-500 mb-1 flex items-center justify-between">
                                  <span>To Date</span>
                                  {totalDays > 1 && (
                                    <span className="text-[10px] font-bold text-cyan-700 bg-cyan-50 px-1.5 py-0.2 rounded">
                                      {totalDays} Days
                                    </span>
                                  )}
                                </label>
                                <input
                                  type="date"
                                  min={fromD}
                                  value={toD}
                                  onChange={(e) => updateServiceDetail(idx, "endDate", e.target.value)}
                                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                                />
                              </div>
                              <div>
                                <label className="text-xs font-medium text-slate-500 mb-1 block">{priceFieldLabel}</label>
                                <input type="number" min="0" value={row.sellingPrice} onChange={(e) => updateService(idx, { sellingPrice: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-semibold" />
                                <p className="text-[10px] text-slate-500 mt-1">{renderPriceBreakdown(row.sellingPrice)}</p>
                              </div>
                            </div>
                          );
                        })()}

                        {/* Interactive Route Legs + Stop Pills */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-semibold text-slate-600">Route Legs</label>
                            <button
                              type="button"
                              onClick={() => updateServiceDetail(idx, "legs", [...legs, { from: "", to: "", stops: [], transferType: "Private Transfer", vehicleType: "SUV" }])}
                              className="flex items-center gap-1 px-2 py-1 bg-slate-100 text-slate-600 rounded text-[11px] font-semibold hover:bg-slate-200 cursor-pointer"
                            >
                              <Plus size={11} /> Add Leg
                            </button>
                          </div>
                          {legs.map((leg, li) => (
                            <div key={li} className="border border-slate-100 rounded-lg p-2.5 space-y-2 bg-slate-50/40">
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] font-bold text-slate-400 w-4">{li + 1}.</span>
                                <input type="text" value={leg.from} onChange={(e) => updateServiceDetail(idx, "legs", legs.map((l, i) => i === li ? { ...l, from: e.target.value } : l))} placeholder="From" className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white" />
                                <span className="text-slate-300 text-xs">→</span>
                                <input type="text" value={leg.to} onChange={(e) => updateServiceDetail(idx, "legs", legs.map((l, i) => i === li ? { ...l, to: e.target.value } : l))} placeholder="To" className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white" />
                                {legs.length > 1 && (
                                  <button type="button" onClick={() => updateServiceDetail(idx, "legs", legs.filter((_, i) => i !== li))} className="p-1 text-red-400 hover:text-red-600 cursor-pointer">
                                    <Trash2 size={12} />
                                  </button>
                                )}
                              </div>
                              <div className="pl-6 flex gap-2">
                                <select
                                  value={leg.transferType}
                                  onChange={(e) => updateServiceDetail(idx, "legs", legs.map((l, i) => i === li ? { ...l, transferType: e.target.value } : l))}
                                  className="px-2 py-1.5 border border-slate-200 rounded text-[11px] bg-white"
                                >
                                  <option value="Private Transfer">Private Cab</option>
                                  <option value="Shared Transfer">Shared SIC</option>
                                  <option value="AC Bus / Volvo">AC Bus / Volvo</option>
                                  <option value="Ferry / Cruise">Ferry / Speed Boat</option>
                                  <option value="Self Drive">Self Drive</option>
                                </select>
                                <input
                                  list="micro-vehicle-types"
                                  type="text"
                                  value={leg.vehicleType}
                                  onChange={(e) => updateServiceDetail(idx, "legs", legs.map((l, i) => i === li ? { ...l, vehicleType: e.target.value } : l))}
                                  placeholder="Vehicle / Vessel (e.g. Innova Crysta / Makruzz Ferry)"
                                  className="flex-1 px-2.5 py-1.5 border border-slate-200 rounded text-[11px] bg-white"
                                />
                                <datalist id="micro-vehicle-types">
                                  <option value="Sedan" />
                                  <option value="SUV" />
                                  <option value="Innova Crysta" />
                                  <option value="Tempo Traveller" />
                                  <option value="Volvo AC Bus" />
                                  <option value="Makruzz / Nautika Ferry" />
                                </datalist>
                              </div>
                              <div className="pl-6 flex items-center gap-2 flex-wrap">
                                {(leg.stops || []).map((stop, si) => (
                                  <span key={si} className="inline-flex items-center gap-1 px-2 py-0.5 bg-white border border-slate-200 rounded text-[11px] text-slate-600">
                                    {stop}
                                    <button type="button" onClick={() => updateServiceDetail(idx, "legs", legs.map((l, i) => i === li ? { ...l, stops: l.stops.filter((_, idx2) => idx2 !== si) } : l))} className="text-slate-400 hover:text-red-500">×</button>
                                  </span>
                                ))}
                                <input
                                  type="text"
                                  placeholder="+ stop (Enter)"
                                  className="w-28 px-2 py-1 border border-dashed border-slate-200 rounded text-[11px] bg-white"
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      const val = (e.target as HTMLInputElement).value.trim();
                                      if (!val) return;
                                      updateServiceDetail(idx, "legs", legs.map((l, i) => i === li ? { ...l, stops: [...(l.stops || []), val] } : l));
                                      (e.target as HTMLInputElement).value = "";
                                    }
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>

                        <ListInput
                          label="Transfer Details / Bullet Points"
                          items={Array.isArray(d.detailPoints) ? d.detailPoints : []}
                          onChange={(pts) => updateServiceDetail(idx, "detailPoints", pts)}
                          placeholder="e.g. Meet & greet at arrival gate | Fuel, tolls & parking included"
                        />
                        <MultiImageUpload
                          images={Array.isArray(d.images) ? d.images : []}
                          onChange={(imgs) => updateServiceDetail(idx, "images", imgs)}
                          folder="micro-bookings/transfers"
                          label="Vehicle / Ferry Photos"
                        />
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* ── SUB-TAB 5: VISA ASSISTANCE ── */}
            {serviceSubTab === "visa" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-700">Visa Processing &amp; Assistance</p>
                    <p className="text-xs text-slate-400">E-Visas, sticker visas, embassy appointments &amp; required document checklist (application ref &amp; vendor cost handled in Ops)</p>
                  </div>
                  <button type="button" onClick={() => addService("visa")} className="flex items-center gap-1 px-3 py-1.5 bg-purple-50 text-purple-700 rounded-lg text-xs font-semibold hover:bg-purple-100 cursor-pointer">
                    <Plus size={14} /> Add Visa Service
                  </button>
                </div>

                {visaList.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-6 border-2 border-dashed border-slate-200 rounded-xl">
                    No visa services added yet. Click &quot;Add Visa Service&quot; to add one.
                  </p>
                ) : (
                  visaList.map(({ row, idx }, vIdx) => {
                    const d = row.details;
                    return (
                      <div key={row.uid} className="border border-purple-200 bg-purple-50/20 rounded-xl p-4 space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-purple-700">🛂 Visa Application #{vIdx + 1}</span>
                          {services.length > 1 && (
                            <button type="button" onClick={() => removeService(idx)} className="p-1 text-red-400 hover:text-red-600 cursor-pointer">
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                          <div className="sm:col-span-2">
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Destination Country / Embassy</label>
                            <input
                              list="visa-countries-list"
                              type="text"
                              value={d.country || ""}
                              onChange={(e) => updateServiceDetail(idx, "country", e.target.value)}
                              placeholder="e.g. Dubai / UAE, Schengen (France), Vietnam, Singapore"
                              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                            />
                            <datalist id="visa-countries-list">
                              <option value="Dubai / UAE" />
                              <option value="Vietnam" />
                              <option value="Singapore" />
                              <option value="Schengen (Europe)" />
                              <option value="United Kingdom (UK)" />
                              <option value="United States (USA)" />
                              <option value="Thailand / TDAC" />
                              <option value="Malaysia / MDAC" />
                              <option value="Indonesia / Bali e-VOA" />
                              <option value="Japan" />
                              <option value="Australia" />
                            </datalist>
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Target Submission / Travel Date</label>
                            <input type="date" value={row.serviceDate} onChange={(e) => updateService(idx, { serviceDate: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white" />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">{priceFieldLabel}</label>
                            <input type="number" min="0" value={row.sellingPrice} onChange={(e) => updateService(idx, { sellingPrice: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-semibold bg-white" />
                            <p className="text-[10px] text-slate-500 mt-1">{renderPriceBreakdown(row.sellingPrice)}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Visa Category</label>
                            <select value={d.visaType || "Tourist E-Visa"} onChange={(e) => updateServiceDetail(idx, "visaType", e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
                              <option value="Tourist E-Visa">Tourist E-Visa</option>
                              <option value="Sticker / Embassy Visa">Sticker / Embassy Visa</option>
                              <option value="Visa on Arrival Assistance">Visa on Arrival Assistance</option>
                              <option value="Business Visa">Business Visa</option>
                              <option value="Transit / Seaman Visa">Transit Visa</option>
                              <option value="Multiple-Entry Long Stay Visa">Multiple-Entry Long Stay</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Entry Type</label>
                            <select value={d.entryType || "Single Entry"} onChange={(e) => updateServiceDetail(idx, "entryType", e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
                              <option value="Single Entry">Single Entry</option>
                              <option value="Double Entry">Double Entry</option>
                              <option value="Multiple Entry">Multiple Entry</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Stay &amp; Validity</label>
                            <input type="text" value={d.stayValidity || ""} onChange={(e) => updateServiceDetail(idx, "stayValidity", e.target.value)} placeholder="e.g. 30 Days Stay / 90 Days Validity" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white" />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Processing Speed</label>
                            <select value={d.processingTime || "Standard (5–7 Working Days)"} onChange={(e) => updateServiceDetail(idx, "processingTime", e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
                              <option value="Standard (5–7 Working Days)">Standard (5–7 Working Days)</option>
                              <option value="Express (48–72 Hours)">Express (48–72 Hours)</option>
                              <option value="Super Express / Priority (24 Hours)">Super Express / Priority (24h)</option>
                              <option value="Embassy Timeline (10–15 Working Days)">Embassy Timeline (10–15 Working Days)</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Biometrics / Filing Mode</label>
                            <select value={d.biometricsMode || "Online E-Visa — No Biometrics"} onChange={(e) => updateServiceDetail(idx, "biometricsMode", e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
                              <option value="Online E-Visa — No Biometrics">Online E-Visa — No Biometrics</option>
                              <option value="VFS / Embassy Appointment Required">VFS / Embassy Appointment Required</option>
                              <option value="Personal Interview at Consulate">Personal Interview at Consulate</option>
                              <option value="Passport Courier Submission">Passport Courier Submission</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">VFS / Consulate City (Optional)</label>
                            <input type="text" value={d.vfsCity || ""} onChange={(e) => updateServiceDetail(idx, "vfsCity", e.target.value)} placeholder="e.g. Mumbai BKC / Pune / Online" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white" />
                          </div>
                        </div>

                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                            <span className="text-xs font-medium text-slate-500">Quick-Add Common Visa Documents:</span>
                            <div className="flex flex-wrap gap-1">
                              {[
                                "6 Months Bank Statement (Stamped)",
                                "ITR Last 3 Years",
                                "Employment NOC / Leave Letter",
                                "Original Passport + Old Passports",
                                "PAN Card & Aadhaar Copy",
                              ].map((docLabel) => (
                                <button
                                  key={docLabel}
                                  type="button"
                                  onClick={() => {
                                    const curr = Array.isArray(d.checklist) ? d.checklist : [];
                                    if (!curr.includes(docLabel)) {
                                      updateServiceDetail(idx, "checklist", [...curr, docLabel]);
                                    }
                                  }}
                                  className="px-2 py-0.5 rounded-full bg-white border border-purple-200 text-[10px] font-semibold text-purple-700 hover:bg-purple-50 cursor-pointer"
                                >
                                  + {docLabel}
                                </button>
                              ))}
                            </div>
                          </div>
                          <ListInput
                            label="Required Document Checklist"
                            items={Array.isArray(d.checklist) ? d.checklist : []}
                            onChange={(pts) => updateServiceDetail(idx, "checklist", pts)}
                            placeholder="Add required document..."
                          />
                        </div>

                        <div>
                          <label className="text-xs font-medium text-slate-500 mb-1 block">Embassy / Fee Disclaimer Note</label>
                          <input type="text" value={d.disclaimer || ""} onChange={(e) => updateServiceDetail(idx, "disclaimer", e.target.value)} placeholder="e.g. Visa approval is at embassy discretion; VFS fees non-refundable" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white" />
                        </div>

                        <MultiImageUpload
                          images={Array.isArray(d.images) ? d.images : []}
                          onChange={(imgs) => updateServiceDetail(idx, "images", imgs)}
                          folder="micro-bookings/visa"
                          label="Sample Visa / Reference Images (Optional)"
                        />
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* ── SUB-TAB 6: TRAVEL & MEDICAL INSURANCE ── */}
            {serviceSubTab === "insurance" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-700">Travel &amp; Medical Insurance</p>
                    <p className="text-xs text-slate-400">Overseas medical, Schengen-compliant, senior citizen &amp; multi-trip policies (policy number &amp; vendor cost handled in Ops)</p>
                  </div>
                  <button type="button" onClick={() => addService("insurance")} className="flex items-center gap-1 px-3 py-1.5 bg-teal-50 text-teal-700 rounded-lg text-xs font-semibold hover:bg-teal-100 cursor-pointer">
                    <Plus size={14} /> Add Insurance Policy
                  </button>
                </div>

                {insuranceList.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-6 border-2 border-dashed border-slate-200 rounded-xl">
                    No travel insurance added yet. Click &quot;Add Insurance Policy&quot; to add one.
                  </p>
                ) : (
                  insuranceList.map(({ row, idx }, iIdx) => {
                    const d = row.details;
                    return (
                      <div key={row.uid} className="border border-teal-200 bg-teal-50/20 rounded-xl p-4 space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-teal-700">🛡️ Travel Insurance #{iIdx + 1}</span>
                          {services.length > 1 && (
                            <button type="button" onClick={() => removeService(idx)} className="p-1 text-red-400 hover:text-red-600 cursor-pointer">
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                          <div className="sm:col-span-2">
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Insurance Provider</label>
                            <input
                              list="insurance-providers-list"
                              type="text"
                              value={d.insurer || ""}
                              onChange={(e) => updateServiceDetail(idx, "insurer", e.target.value)}
                              placeholder="e.g. TATA AIG, ICICI Lombard, Bajaj Allianz"
                              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                            />
                            <datalist id="insurance-providers-list">
                              <option value="TATA AIG" />
                              <option value="ICICI Lombard" />
                              <option value="Bajaj Allianz" />
                              <option value="Care Health Insurance" />
                              <option value="Reliance General Insurance" />
                              <option value="Digit Insurance" />
                              <option value="HDFC ERGO" />
                            </datalist>
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Policy Start Date</label>
                            <input
                              type="date"
                              value={d.startDate || row.serviceDate}
                              onChange={(e) => {
                                updateService(idx, { serviceDate: e.target.value });
                                updateServiceDetail(idx, "startDate", e.target.value);
                              }}
                              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                            />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">{priceFieldLabel}</label>
                            <input type="number" min="0" value={row.sellingPrice} onChange={(e) => updateService(idx, { sellingPrice: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-semibold bg-white" />
                            <p className="text-[10px] text-slate-500 mt-1">{renderPriceBreakdown(row.sellingPrice)}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Plan Name / Tier</label>
                            <input type="text" value={d.planName || ""} onChange={(e) => updateServiceDetail(idx, "planName", e.target.value)} placeholder="e.g. Asia Guard Gold / Schengen Care" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white" />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Sum Insured (Coverage)</label>
                            <select value={d.coverageAmount || "USD 50,000"} onChange={(e) => updateServiceDetail(idx, "coverageAmount", e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
                              <option value="USD 50,000">USD 50,000</option>
                              <option value="USD 100,000">USD 100,000</option>
                              <option value="USD 250,000">USD 250,000</option>
                              <option value="USD 500,000">USD 500,000</option>
                              <option value="EUR 30,000 (Schengen Compliant)">EUR 30,000 (Schengen)</option>
                              <option value="INR 5,00,000 (Domestic)">INR 5,00,000 (Domestic)</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Policy End Date</label>
                            <input type="date" value={d.endDate || row.serviceDate} onChange={(e) => updateServiceDetail(idx, "endDate", e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white" />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Geographical Region Covered</label>
                            <select value={d.region || "Worldwide (excl. USA & Canada)"} onChange={(e) => updateServiceDetail(idx, "region", e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
                              <option value="Worldwide (excl. USA & Canada)">Worldwide (excl. USA &amp; Canada)</option>
                              <option value="Worldwide (incl. USA & Canada)">Worldwide (incl. USA &amp; Canada)</option>
                              <option value="Asia Only (excl. Japan)">Asia Only</option>
                              <option value="Schengen Countries">Schengen Countries</option>
                              <option value="Domestic India">Domestic India</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Deductible / Age Note</label>
                            <input type="text" value={d.deductible || ""} onChange={(e) => updateServiceDetail(idx, "deductible", e.target.value)} placeholder="e.g. USD 100 Deductible / Covers up to 70 yrs" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white" />
                          </div>
                        </div>

                        <ListInput
                          label="Key Policy Benefits Covered"
                          items={Array.isArray(d.benefits) ? d.benefits : []}
                          onChange={(pts) => updateServiceDetail(idx, "benefits", pts)}
                          placeholder="e.g. Emergency medical evacuation | Flight delay | Baggage loss"
                        />

                        <div>
                          <label className="text-xs font-medium text-slate-500 mb-1 block">Policy Note / Terms</label>
                          <input type="text" value={d.disclaimer || ""} onChange={(e) => updateServiceDetail(idx, "disclaimer", e.target.value)} placeholder="e.g. Pre-existing conditions & adventure sports sub-limits per policy schedule" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white" />
                        </div>

                        <MultiImageUpload
                          images={Array.isArray(d.images) ? d.images : []}
                          onChange={(imgs) => updateServiceDetail(idx, "images", imgs)}
                          folder="micro-bookings/insurance"
                          label="Coverage Summary / Brochure Images (Optional)"
                        />
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* ── SUB-TAB 7: OTHER TRAVEL AGENCY SERVICES (Forex, eSIM, Passport, Meet & Greet, Attestation) ── */}
            {serviceSubTab === "other" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-700">Other Agency &amp; Concierge Services</p>
                    <p className="text-xs text-slate-400">International SIM/eSIM, Forex Cards, Passport Assistance, Airport Meet &amp; Greet, Lounge Passes, Attestation &amp; Custom Facilitation</p>
                  </div>
                  <button type="button" onClick={() => addService("other")} className="flex items-center gap-1 px-3 py-1.5 bg-rose-50 text-rose-700 rounded-lg text-xs font-semibold hover:bg-rose-100 cursor-pointer">
                    <Plus size={14} /> Add Agency Service
                  </button>
                </div>

                {otherServicesList.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-6 border-2 border-dashed border-slate-200 rounded-xl">
                    No concierge / third-party services added yet. Click &quot;Add Agency Service&quot; to add one.
                  </p>
                ) : (
                  otherServicesList.map(({ row, idx }, oIdx) => {
                    const d = row.details;
                    return (
                      <div key={row.uid} className="border border-rose-200 bg-rose-50/15 rounded-xl p-4 space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-rose-700">✨ Agency Service #{oIdx + 1}</span>
                          {services.length > 1 && (
                            <button type="button" onClick={() => removeService(idx)} className="p-1 text-red-400 hover:text-red-600 cursor-pointer">
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Service Category</label>
                            <select
                              value={d.serviceCategoryLabel || "International SIM / eSIM"}
                              onChange={(e) => updateServiceDetail(idx, "serviceCategoryLabel", e.target.value)}
                              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                            >
                              <option value="International SIM / eSIM">International SIM / eSIM</option>
                              <option value="Forex Card & Currency">Forex Card &amp; Currency</option>
                              <option value="Passport Assistance (Fresh/Tatkal)">Passport Assistance (Fresh/Tatkal)</option>
                              <option value="Airport Meet & Greet / Lounge">Airport Meet &amp; Greet / Lounge</option>
                              <option value="MEA Attestation / Apostille">MEA Attestation / Apostille</option>
                              <option value="Cruise / Eurail / JR Pass">Cruise / Eurail / JR Pass</option>
                              <option value="Custom Concierge Service">Custom Concierge Service</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Service Title / Plan</label>
                            <input type="text" value={d.serviceName || ""} onChange={(e) => updateServiceDetail(idx, "serviceName", e.target.value)} placeholder="e.g. Airalo 10GB Vietnam eSIM / Marhaba Gold" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white" />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Service Date</label>
                            <input type="date" value={row.serviceDate} onChange={(e) => updateService(idx, { serviceDate: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white" />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">{priceFieldLabel}</label>
                            <input type="number" min="0" value={row.sellingPrice} onChange={(e) => updateService(idx, { sellingPrice: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-semibold bg-white" />
                            <p className="text-[10px] text-slate-500 mt-1">{renderPriceBreakdown(row.sellingPrice)}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Provider / Partner</label>
                            <input type="text" value={d.provider || ""} onChange={(e) => updateServiceDetail(idx, "provider", e.target.value)} placeholder="e.g. Airalo, Matrix, Thomas Cook, Encalm" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white" />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Validity / Quota / Terminal</label>
                            <input type="text" value={d.validity || ""} onChange={(e) => updateServiceDetail(idx, "validity", e.target.value)} placeholder="e.g. 15 Days · 10GB / Load USD 1,500" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white" />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Fulfilment / Delivery Mode</label>
                            <select value={d.fulfilmentMode || "Digital QR / Email Delivery"} onChange={(e) => updateServiceDetail(idx, "fulfilmentMode", e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
                              <option value="Digital QR / Email Delivery">Digital QR / Email Delivery</option>
                              <option value="Doorstep Physical Delivery">Doorstep Physical Delivery</option>
                              <option value="Airport Counter Pickup">Airport Counter Pickup</option>
                              <option value="In-Person PSK / VFS Assistance">In-Person Assistance</option>
                            </select>
                          </div>
                        </div>

                        <ListInput
                          label="Deliverables & Service Inclusions"
                          items={Array.isArray(d.deliverables) ? d.deliverables : []}
                          onChange={(pts) => updateServiceDetail(idx, "deliverables", pts)}
                          placeholder="e.g. Zero forex markup | Instant QR activation | Priority immigration escort"
                        />

                        <div>
                          <label className="text-xs font-medium text-slate-500 mb-1 block">Instructions / Notes</label>
                          <input type="text" value={d.notes || ""} onChange={(e) => updateServiceDetail(idx, "notes", e.target.value)} placeholder="e.g. KYC PAN + Passport required prior to Forex card dispatch" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white" />
                        </div>

                        <MultiImageUpload
                          images={Array.isArray(d.images) ? d.images : []}
                          onChange={(imgs) => updateServiceDetail(idx, "images", imgs)}
                          folder="micro-bookings/services"
                          label="Service Photos / Lounge / Card Visuals (Optional)"
                        />
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 5: INCLUSIONS & POLICIES (Exact Package TemplateControls + ListInput!) ── */}
        {activeTab === "content" && (
          <div className="space-y-6">
            <div className="space-y-2">
              <TemplateControls label="Highlights" category="highlights" items={highlights} onChange={setHighlights} />
              <ListInput label="Key Highlights" items={highlights} onChange={setHighlights} placeholder="e.g. Non-stop Emirates flight | 5-Star Creek View room" />
            </div>
            <div className="space-y-2">
              <TemplateControls label="Inclusions" category="inclusions" items={inclusions} onChange={setInclusions} />
              <ListInput label="Inclusions" items={inclusions} onChange={setInclusions} placeholder="e.g. Daily buffet breakfast | Airport return transfers" />
            </div>
            <div className="space-y-2">
              <TemplateControls label="Exclusions" category="exclusions" items={exclusions} onChange={setExclusions} />
              <ListInput label="Exclusions" items={exclusions} onChange={setExclusions} placeholder="e.g. City tourism dirham | Personal expenses" />
            </div>
            <div className="space-y-2">
              <TemplateControls label="Cancellation & Payment Policy" category="cancellationPolicy" items={policies} onChange={setPolicies} />
              <ListInput label="Fare & Cancellation Terms" items={policies} onChange={setPolicies} placeholder="e.g. Non-refundable airfare after ticketing" />
            </div>
          </div>
        )}

        {/* ── TAB 6: PAYMENT & FINANCE APPROVAL (Required for Confirmed Micro Bookings) ── */}
        {!isEdit && bookingMode === "booking" && activeTab === "payment" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 p-4 bg-amber-50 border border-amber-200 rounded-xl">
              <div>
                <p className="text-xs font-bold text-amber-900">
                  Finance &amp; Payment Verification Required
                </p>
                <p className="text-[11px] text-amber-800 mt-0.5">
                  Confirmed Micro Bookings stay in <strong>Planning</strong> until Finance approves offline payment or the client completes online Razorpay payment.
                </p>
              </div>
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white border border-amber-300 text-amber-800">
                Total: {formatCurrency(totalSelling)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setCollectionMethod("offline")}
                className={`px-4 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  collectionMethod === "offline"
                    ? "bg-white text-emerald-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-800"
                }`}
              >
                Offline Payment Received (Finance Approval)
              </button>
              <button
                type="button"
                onClick={() => setCollectionMethod("online_link")}
                className={`px-4 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  collectionMethod === "online_link"
                    ? "bg-white text-cyan-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-800"
                }`}
              >
                Send Client Pay Link (Online Payment)
              </button>
            </div>

            {collectionMethod === "offline" ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Amount Paid by Client (₹) *
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={totalSelling || undefined}
                      value={initialPaid}
                      onChange={(e) => setInitialPaid(e.target.value)}
                      placeholder={`e.g. ${totalSelling}`}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Payment Mode *
                    </label>
                    <select
                      value={paymentMode}
                      onChange={(e) => setPaymentMode(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    >
                      <option value="upi">UPI</option>
                      <option value="bank_transfer">Bank Transfer / IMPS</option>
                      <option value="neft">NEFT</option>
                      <option value="rtgs">RTGS</option>
                      <option value="card">Card / POS</option>
                      <option value="cash">Cash</option>
                      <option value="cheque">Cheque</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Transaction / UTR Reference {paymentMode === "cash" ? "(optional)" : "*"}
                    </label>
                    <input
                      type="text"
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value)}
                      placeholder={paymentMode === "cash" ? "Receipt # (optional)" : "e.g. UTR / UPI Ref No."}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Remarks (optional)</label>
                    <input
                      type="text"
                      value={paymentRemarks}
                      onChange={(e) => setPaymentRemarks(e.target.value)}
                      placeholder="e.g. Advance received via SBI UPI"
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    />
                  </div>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Total Micro Booking Value:</span>
                    <span className="font-bold text-slate-800">{formatCurrency(totalSelling)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Submitted for Finance Approval:</span>
                    <span className="font-bold text-emerald-700">{formatCurrency(Number(initialPaid) || 0)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-200">
                    <span className="font-medium text-slate-600">Remaining Balance (Ops Pay Link):</span>
                    <span className="font-bold text-slate-900">
                      {formatCurrency(Math.max(0, totalSelling - (Number(initialPaid) || 0)))}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-3.5 bg-cyan-50 border border-cyan-200 rounded-xl text-xs text-cyan-900">
                  Client receives the branded micro-booking checkout link to pay online via Razorpay. Once paid, the Micro Booking confirms and converts the Enquiry automatically.
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Amount to Request Online Now (₹)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={totalSelling || undefined}
                    value={onlinePaymentAmount}
                    onChange={(e) => setOnlinePaymentAmount(e.target.value)}
                    placeholder={`Leave blank to request full ${formatCurrency(totalSelling)}`}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Total Micro Booking Value:</span>
                    <span className="font-bold text-slate-800">{formatCurrency(totalSelling)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Payable via Link Now:</span>
                    <span className="font-bold text-cyan-700">
                      {formatCurrency(onlinePaymentAmount ? Number(onlinePaymentAmount) : totalSelling)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {createdResult && (
          <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-emerald-900">
                  {createdResult.collectionMethod === "offline"
                    ? `Micro Booking #${createdResult.operationCode} Sent to Finance Approval`
                    : `Micro Booking #${createdResult.operationCode} Created — Pay Link Ready`}
                </p>
                <p className="text-xs text-emerald-800 mt-0.5">
                  {createdResult.collectionMethod === "offline"
                    ? `Payment of ${formatCurrency(createdResult.paidSubmitted)} submitted for Finance verification. Booking will confirm once approved.`
                    : `Client pay link generated for ${formatCurrency(createdResult.requestedOnline)} (Total ${formatCurrency(createdResult.totalSelling)}).`}
                </p>
              </div>
            </div>
            {(() => {
              const payUrl = buildMicroClientPayUrl(createdResult.opId, createdResult.publicToken);
              const waUrl = buildMicroWhatsAppUrl({
                customerName: travellers[0]?.name || "Guest",
                phone: guestPhone,
                title: bookingTitle || "Micro Booking",
                operationCode: createdResult.operationCode,
                amount: createdResult.collectionMethod === "online_link" ? createdResult.requestedOnline : createdResult.totalSelling,
                url: payUrl,
                isQuote: false,
              });
              return (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(payUrl).catch(() => {});
                      alert("Client payment link copied!");
                    }}
                    className="px-3 py-2 rounded-xl bg-white border border-emerald-300 text-emerald-800 text-xs font-bold hover:bg-emerald-100"
                  >
                    Copy Client Link
                  </button>
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 rounded-xl bg-green-600 text-white text-xs font-bold hover:bg-green-700"
                  >
                    Send on WhatsApp
                  </a>
                  {createdResult.collectionMethod === "offline" && (
                    <Link
                      href="/finance-approvals"
                      className="px-3 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700"
                    >
                      Open Finance Approvals →
                    </Link>
                  )}
                  <Link
                    href={`/operations/${createdResult.opId}`}
                    className="px-3 py-2 rounded-xl bg-cyan-600 text-white text-xs font-bold hover:bg-cyan-700"
                  >
                    Open in Ops →
                  </Link>
                  <Link
                    href={sourceEnquiryId ? `/enquiries/${sourceEnquiryId}` : "/micro-bookings"}
                    className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                  >
                    Done
                  </Link>
                </div>
              );
            })()}
          </div>
        )}

        {/* Footer Actions */}
        {!createdResult && (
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
        )}
      </form>
    </div>
  );
}
