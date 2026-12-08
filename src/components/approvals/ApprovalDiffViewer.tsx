"use client";

import { useMemo } from "react";
import { Star, ExternalLink, ArrowRight, Plus, Minus, Edit3 } from "lucide-react";
import { formatDate } from "@/lib/utils";

export interface ApprovalRequestItem {
  _id: string;
  entityType: string;
  action: "create" | "update" | "delete" | string;
  entityId?: any;
  payload: any;
  status: string;
  reviewNotes?: string;
  requestedBy: { firstName: string; lastName: string; role: string };
  createdAt: string;
}

const IGNORED_META_KEYS = new Set([
  "_id",
  "__v",
  "id",
  "createdAt",
  "updatedAt",
  "createdBy",
  "approvalStatus",
]);

const FIELD_LABELS: Record<string, string> = {
  name: "Name",
  slug: "URL Slug",
  destination: "Destination",
  customDestinationText: "Custom Destination Label",
  shortDescription: "Short Summary",
  description: "Full Description",
  heroImage: "Hero Cover Image",
  images: "Gallery Images",
  destinationImages: "Destination Photos",
  stayImages: "Stay Photos",
  activityImages: "Activity Photos",
  photoGallery: "Photo Gallery",
  duration: "Trip Duration",
  travelDates: "Travel Dates",
  hotelRating: "Hotel Rating",
  category: "Category",
  badge: "Badge",
  originalPrice: "Original (MRP) Price",
  price: "Selling Price",
  flightPrice: "Flight Price",
  landCost: "Land Cost",
  hotelPrice: "Hotel Price",
  activityPrice: "Activity Price",
  transferPrice: "Transfer Price",
  activityAndTransportPrice: "Activity & Transfer Price",
  extraMealsIncluded: "Extra Meals Included",
  extraMealsCount: "Extra Meals Count",
  extraMealsPrice: "Extra Meals Price",
  visaPrice: "Visa Price",
  trainPrice: "Train Price",
  cruiseIncluded: "Cruise Included",
  cruisePrice: "Cruise Price",
  priceUnit: "Price Unit",
  discount: "Discount",
  discountType: "Discount Type",
  gstIncluded: "GST Included",
  gstRate: "GST Rate (%)",
  gstAmount: "GST Amount",
  tcsIncluded: "TCS Included",
  tcsRate: "TCS Rate (%)",
  tcsAmount: "TCS Amount",
  highlights: "Highlights",
  itinerary: "Day-by-Day Itinerary",
  inclusions: "Inclusions",
  exclusions: "Exclusions",
  paymentPolicy: "Payment Policy",
  cancellationPolicy: "Cancellation Policy",
  flightCancellationPolicy: "Flight Cancellation Policy",
  stays: "Hotels & Stays",
  transfers: "Transfers",
  activities: "Activities",
  flights: "Flights & Trains",
  knowBeforeYouGo: "Know Before You Go",
  thingsToCarry: "Things to Carry",
  keyPoints: "Key Points",
  isActive: "Published / Active",
  isFeatured: "Featured",
  flightsIncluded: "Flights Included",
  trainsIncluded: "Trains Included",
  hideTrainInfo: "Hide Train Info",
  mergeHotelAndActivity: "Merge Hotel & Activity Pricing",
  travellerCount: "Traveller Label",
  adultCount: "Adults",
  childCount: "Children",
  extraPersonPrice: "Extra Person Price",
  isCustom: "Custom Quote Itinerary",
  showOnDestination: "Show on Destination Page",
  isInternational: "International Trip",
  visaIncluded: "Visa Included",
  clientName: "Client Name",
  clientEmail: "Client Email",
  clientPhone: "Client Phone",
  isGroupTour: "Group Tour",
  departures: "Group Departures",
  transferSummary: "Transfer Summary",
  paymentConfig: "Payment & Deposit Settings",
  imageMap: "Custom Image Mapping",
  preparedBy: "Prepared By",
  // Destination fields
  country: "Country",
  region: "Region",
  tags: "Tags",
  startingPrice: "Starting Price",
  bestSeason: "Best Season",
  visaType: "Visa Type",
  visaInfo: "Visa Information",
  travelTips: "Travel Tips / FAQs",
  whyVisit: "Why Visit",
  partners: "Partners",
  whyTravelersLoveUs: "Traveller Quote Block",
  groupDeal: "Group Deal Banner",
};

const PRICE_KEYS = new Set([
  "price",
  "originalPrice",
  "flightPrice",
  "landCost",
  "hotelPrice",
  "activityPrice",
  "transferPrice",
  "activityAndTransportPrice",
  "extraMealsPrice",
  "visaPrice",
  "trainPrice",
  "cruisePrice",
  "gstAmount",
  "tcsAmount",
  "extraPersonPrice",
  "startingPrice",
  "priceDifference",
  "depositValue",
]);

const IMAGE_KEYS = new Set([
  "heroImage",
  "images",
  "destinationImages",
  "stayImages",
  "activityImages",
  "image",
  "authorImage",
]);

const LONG_TEXT_KEYS = new Set([
  "description",
  "shortDescription",
  "visaInfo",
  "transferSummary",
]);

function humanizeKey(key: string): string {
  if (FIELD_LABELS[key]) return FIELD_LABELS[key];
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/_/g, " ")
    .replace(/^./, (s) => s.toUpperCase())
    .trim();
}

function isIsoDateString(val: unknown): val is string {
  return typeof val === "string" && /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d+)?Z?)?$/.test(val.trim());
}

function toDayKey(val: string): string {
  return val.trim().slice(0, 10);
}

function isImageUrl(val: unknown): val is string {
  if (typeof val !== "string") return false;
  const s = val.trim();
  return /^https?:\/\/.+\.(png|jpe?g|webp|gif|avif|svg)(\?.*)?$/i.test(s) || s.includes("res.cloudinary.com/");
}

function normalizeValue(val: any, key?: string): any {
  if (val === undefined || val === null || val === "") return null;
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (!trimmed) return null;
    if (isIsoDateString(trimmed)) return toDayKey(trimmed);
    return trimmed;
  }
  if (typeof val === "number" || typeof val === "boolean") return val;

  if (Array.isArray(val)) {
    return val.map((item) => normalizeValue(item));
  }

  if (typeof val === "object") {
    // Populated reference object (like destination: { _id, name })
    if (key === "destination" && val._id) {
      return String(val._id);
    }
    const cleaned: Record<string, any> = {};
    const keys = Object.keys(val).sort();
    for (const k of keys) {
      if (IGNORED_META_KEYS.has(k)) continue;
      const normalized = normalizeValue(val[k], k);
      if (normalized !== null && !(Array.isArray(normalized) && normalized.length === 0)) {
        cleaned[k] = normalized;
      }
    }
    return cleaned;
  }
  return val;
}

function isNormalizedEqual(a: any, b: any, key?: string): boolean {
  const na = normalizeValue(a, key);
  const nb = normalizeValue(b, key);
  if (Array.isArray(na) && Array.isArray(nb) && na.length === 0 && nb.length === 0) return true;
  if (na === null && Array.isArray(nb) && nb.length === 0) return true;
  if (nb === null && Array.isArray(na) && na.length === 0) return true;
  return JSON.stringify(na) === JSON.stringify(nb);
}

function resolveDestinationName(val: any, destinationMap: Record<string, string>): string {
  if (!val) return "—";
  if (typeof val === "object") {
    if (val.name) return val.country ? `${val.name} (${val.country})` : val.name;
    if (val._id && destinationMap[String(val._id)]) return destinationMap[String(val._id)];
    if (val._id) return String(val._id);
  }
  const str = String(val).trim();
  return destinationMap[str] || str;
}

function formatScalar(val: any, key: string, destinationMap: Record<string, string>): string {
  if (val === undefined || val === null || val === "") return "—";
  if (key === "destination") return resolveDestinationName(val, destinationMap);
  if (typeof val === "boolean") return val ? "Yes" : "No";
  if (typeof val === "number") {
    if (PRICE_KEYS.has(key)) return `₹${val.toLocaleString("en-IN")}`;
    if (key === "gstRate" || key === "tcsRate") return `${val}%`;
    return val.toLocaleString("en-IN");
  }
  if (isIsoDateString(val)) {
    return formatDate(val);
  }
  return String(val);
}

// Word-level diff for readable paragraph changes
function WordDiffView({ oldText, newText }: { oldText: string; newText: string }) {
  const tokens = useMemo(() => {
    const a = (oldText || "").split(/(\s+)/);
    const b = (newText || "").split(/(\s+)/);

    // Guard for huge paragraphs (> 350 words) — fall back to clean side-by-side blocks
    if (a.length > 700 || b.length > 700) return null;

    const m = a.length;
    const n = b.length;
    const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        if (a[i] === b[j]) dp[i][j] = 1 + dp[i + 1][j + 1];
        else dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }

    const out: { type: "same" | "del" | "add"; text: string }[] = [];
    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (a[i] === b[j]) {
        out.push({ type: "same", text: a[i] });
        i++;
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        out.push({ type: "del", text: a[i] });
        i++;
      } else {
        out.push({ type: "add", text: b[j] });
        j++;
      }
    }
    while (i < m) out.push({ type: "del", text: a[i++] });
    while (j < n) out.push({ type: "add", text: b[j++] });
    return out;
  }, [oldText, newText]);

  if (!tokens) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="p-3 rounded-lg bg-red-50/70 border border-red-200 text-red-900 whitespace-pre-wrap leading-relaxed">
          <span className="block text-[10px] font-bold uppercase text-red-600 mb-1">Previous</span>
          {oldText || "—"}
        </div>
        <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200 text-emerald-900 whitespace-pre-wrap leading-relaxed">
          <span className="block text-[10px] font-bold uppercase text-emerald-700 mb-1">Updated</span>
          {newText || "—"}
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
      {tokens.map((tok, idx) => {
        if (tok.type === "del") {
          return (
            <span key={idx} className="bg-red-100 text-red-800 line-through px-0.5 rounded">
              {tok.text}
            </span>
          );
        }
        if (tok.type === "add") {
          return (
            <span key={idx} className="bg-emerald-100 text-emerald-900 font-semibold px-0.5 rounded">
              {tok.text}
            </span>
          );
        }
        return <span key={idx}>{tok.text}</span>;
      })}
    </div>
  );
}

function ImageThumb({ src, badge, tone = "neutral" }: { src: string; badge?: string; tone?: "added" | "removed" | "neutral" }) {
  const borderClass =
    tone === "added"
      ? "border-emerald-400 ring-2 ring-emerald-100"
      : tone === "removed"
      ? "border-red-400 ring-2 ring-red-100 opacity-75"
      : "border-slate-200";
  return (
    <a
      href={src}
      target="_blank"
      rel="noreferrer"
      className={`group relative inline-flex flex-col w-20 rounded-lg overflow-hidden border bg-white ${borderClass}`}
      title={src}
    >
      <img src={src} alt="" className="w-20 h-14 object-cover bg-slate-100" />
      {badge && (
        <span
          className={`text-[9px] font-bold px-1 py-0.5 text-center uppercase ${
            tone === "added"
              ? "bg-emerald-600 text-white"
              : tone === "removed"
              ? "bg-red-600 text-white"
              : "bg-slate-700 text-white"
          }`}
        >
          {badge}
        </span>
      )}
    </a>
  );
}

function renderReadableScalarValue(val: any, key: string, destinationMap: Record<string, string>) {
  if (val === undefined || val === null || val === "") {
    return <span className="text-slate-400 italic">Empty</span>;
  }
  if (typeof val === "boolean") {
    return (
      <span
        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold ${
          val ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"
        }`}
      >
        {val ? "Yes" : "No"}
      </span>
    );
  }
  if (typeof val === "string" && (IMAGE_KEYS.has(key) || isImageUrl(val))) {
    return <ImageThumb src={val} />;
  }
  return <span>{formatScalar(val, key, destinationMap)}</span>;
}

// Diff for plain nested objects like duration, travelDates, paymentConfig, groupDeal
function ObjectFieldDiff({
  oldObj,
  newObj,
  destinationMap,
}: {
  oldObj: Record<string, any>;
  newObj: Record<string, any>;
  destinationMap: Record<string, string>;
}) {
  const o = oldObj && typeof oldObj === "object" ? oldObj : {};
  const n = newObj && typeof newObj === "object" ? newObj : {};
  const subKeys = Array.from(new Set([...Object.keys(o), ...Object.keys(n)])).filter(
    (k) => !IGNORED_META_KEYS.has(k) && !isNormalizedEqual(o[k], n[k], k)
  );

  if (subKeys.length === 0) return <span className="text-xs text-slate-400">No sub-field changes</span>;

  return (
    <div className="space-y-1.5">
      {subKeys.map((sk) => (
        <div key={sk} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center bg-slate-50 rounded-lg px-3 py-2 border border-slate-200/70 text-xs">
          <div className="md:col-span-3 font-semibold text-slate-700">{humanizeKey(sk)}</div>
          <div className="md:col-span-4 text-red-700 bg-red-50/70 px-2 py-1 rounded border border-red-100">
            <span className="line-through opacity-80">{renderReadableScalarValue(o[sk], sk, destinationMap)}</span>
          </div>
          <div className="hidden md:flex md:col-span-1 justify-center text-slate-400">
            <ArrowRight size={13} />
          </div>
          <div className="md:col-span-4 text-emerald-800 bg-emerald-50/80 px-2 py-1 rounded border border-emerald-200 font-semibold">
            {renderReadableScalarValue(n[sk], sk, destinationMap)}
          </div>
        </div>
      ))}
    </div>
  );
}

// Diff for arrays of strings (inclusions, exclusions, tags, highlights, policies)
function StringArrayDiff({ oldArr, newArr }: { oldArr: string[]; newArr: string[] }) {
  const oldList = (oldArr || []).map((x) => String(x).trim()).filter(Boolean);
  const newList = (newArr || []).map((x) => String(x).trim()).filter(Boolean);

  const oldSet = new Set(oldList);
  const newSet = new Set(newList);

  const removed = oldList.filter((item) => !newSet.has(item));
  const added = newList.filter((item) => !oldSet.has(item));
  const unchangedCount = newList.filter((item) => oldSet.has(item)).length;

  // Order-only change detection
  const reorderedOnly = removed.length === 0 && added.length === 0 && oldList.length === newList.length;

  return (
    <div className="space-y-2 text-xs">
      {removed.length > 0 && (
        <div className="space-y-1">
          {removed.map((item, i) => (
            <div key={i} className="flex items-start gap-2 px-2.5 py-1.5 rounded-lg bg-red-50 border border-red-200 text-red-800">
              <Minus size={13} className="shrink-0 mt-0.5 text-red-600" />
              <span className="line-through">{item}</span>
            </div>
          ))}
        </div>
      )}
      {added.length > 0 && (
        <div className="space-y-1">
          {added.map((item, i) => (
            <div key={i} className="flex items-start gap-2 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 font-medium">
              <Plus size={13} className="shrink-0 mt-0.5 text-emerald-600" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      )}
      {reorderedOnly && (
        <div className="text-slate-600 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200">
          List order updated ({newList.length} items)
        </div>
      )}
      {unchangedCount > 0 && !reorderedOnly && (
        <p className="text-[11px] text-slate-400 pl-1">
          + {unchangedCount} unchanged item{unchangedCount > 1 ? "s" : ""}
        </p>
      )}
    </div>
  );
}

// Diff for image URL arrays
function ImageArrayDiff({ oldArr, newArr }: { oldArr: string[]; newArr: string[] }) {
  const oldList = (oldArr || []).filter(Boolean);
  const newList = (newArr || []).filter(Boolean);
  const oldSet = new Set(oldList);
  const newSet = new Set(newList);

  const removed = oldList.filter((u) => !newSet.has(u));
  const added = newList.filter((u) => !oldSet.has(u));
  const unchangedCount = newList.filter((u) => oldSet.has(u)).length;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap gap-2">
        {removed.map((src, i) => (
          <ImageThumb key={`rm-${i}`} src={src} badge="Removed" tone="removed" />
        ))}
        {added.map((src, i) => (
          <ImageThumb key={`add-${i}`} src={src} badge="Added" tone="added" />
        ))}
      </div>
      {unchangedCount > 0 && (
        <p className="text-[11px] text-slate-500">
          {unchangedCount} existing photo{unchangedCount > 1 ? "s" : ""} kept unchanged (Total after publish: {newList.length})
        </p>
      )}
      {removed.length === 0 && added.length === 0 && oldList.length === newList.length && (
        <p className="text-xs text-slate-600">Photo display order changed ({newList.length} photos)</p>
      )}
    </div>
  );
}

function formatCompactItemSummary(item: any, kind: string): string {
  if (!item || typeof item !== "object") return String(item ?? "—");
  if (kind === "itinerary") {
    return `Day ${item.day ?? "?"}: ${item.title || "Untitled"}`;
  }
  if (kind === "stays") {
    const opts = item.options?.length ? ` (${item.options.length} options)` : "";
    return `${item.name || "Hotel"}${item.nights ? ` · ${item.nights}N` : ""}${item.roomType ? ` · ${item.roomType}` : ""}${opts}`;
  }
  if (kind === "flights") {
    return `${item.airline || (item.type === "train" ? "Railway" : "Flight")} ${item.flightNumber || ""} (${item.from || "?"} → ${item.to || "?"})`.trim();
  }
  if (kind === "transfers") {
    return `${item.day ? `Day ${item.day}: ` : ""}${item.title || `${item.from || "?"} → ${item.to || "?"}`}${item.vehicleType ? ` (${item.vehicleType})` : ""}`;
  }
  if (kind === "departures") {
    return `${item.startDate ? formatDate(item.startDate) : "Date"} → ${item.endDate ? formatDate(item.endDate) : ""} · ₹${Number(item.price || 0).toLocaleString("en-IN")} (${item.totalSlots ?? 0} seats)`;
  }
  if (kind === "travelTips") {
    return item.question || "Travel Tip";
  }
  if (kind === "whyVisit") {
    return item.title || "Reason";
  }
  if (kind === "photoGallery") {
    return item.label || "Gallery Photo";
  }
  if (item.title || item.name || item.label) {
    return item.title || item.name || item.label;
  }
  if (item.from || item.to) {
    return `${item.from || "?"} → ${item.to || "?"}`;
  }
  const summaryParts = Object.entries(item)
    .filter(([k, v]) => !IGNORED_META_KEYS.has(k) && v !== undefined && v !== null && v !== "" && typeof v !== "object")
    .slice(0, 3)
    .map(([k, v]) => `${humanizeKey(k)}: ${v}`);
  return summaryParts.length > 0 ? summaryParts.join(" · ") : "Item";
}

function summarizeSubValue(val: any, key: string, destinationMap: Record<string, string>): string {
  if (val === undefined || val === null || val === "") return "Empty";
  if (typeof val === "boolean") return val ? "Yes" : "No";
  if (typeof val === "number") return PRICE_KEYS.has(key) ? `₹${val.toLocaleString("en-IN")}` : String(val);
  if (isIsoDateString(val)) return formatDate(val);
  if (Array.isArray(val)) {
    if (val.length === 0) return "None";
    if (typeof val[0] === "string") {
      return isImageUrl(val[0]) ? `${val.length} photo(s)` : val.join(", ");
    }
    if (key === "options") {
      return val
        .map((o: any) => `${o.name || "Option"}${o.roomType ? ` (${o.roomType})` : ""}${o.priceDifference ? ` +₹${o.priceDifference}` : " (Default/₹0)"}${o.isDefault ? " ★" : ""}`)
        .join("\n");
    }
    if (key === "roomCategories") {
      return val.map((r: any) => `${r.rooms || 1}x ${r.roomType || "Room"}`).join(", ");
    }
    if (key === "legs") {
      return val.map((l: any) => `${l.from || "?"} → ${l.to || "?"}${l.vehicleType ? ` (${l.vehicleType})` : ""}`).join(" • ");
    }
    if (key === "activities" || key === "recommendations") {
      return val.map((x: any) => (typeof x === "string" ? x : x.title || "")).filter(Boolean).join(", ");
    }
    return `${val.length} entry(s)`;
  }
  if (typeof val === "object") {
    if (key === "destination" || val._id || val.name) {
      return resolveDestinationName(val, destinationMap);
    }
    return Object.entries(val)
      .filter(([k, v]) => !IGNORED_META_KEYS.has(k) && v !== undefined && v !== null && v !== "")
      .map(([k, v]) => `${humanizeKey(k)}: ${summarizeSubValue(v, k, destinationMap)}`)
      .join(", ") || "Empty";
  }
  return String(val);
}

// Structured diff for arrays of objects (itinerary days, stays, flights, transfers, departures, FAQs)
function ObjectArrayDiff({
  fieldKey,
  oldArr,
  newArr,
  destinationMap,
}: {
  fieldKey: string;
  oldArr: any[];
  newArr: any[];
  destinationMap: Record<string, string>;
}) {
  const oldList = Array.isArray(oldArr) ? oldArr : [];
  const newList = Array.isArray(newArr) ? newArr : [];

  const getMatchKey = (item: any, idx: number): string => {
    if (fieldKey === "itinerary" && item?.day !== undefined) return `day-${item.day}`;
    if (fieldKey === "departures" && item?.startDate) return `dep-${toDayKey(String(item.startDate))}`;
    return `idx-${idx}`;
  };

  const oldMap = new Map<string, { item: any; idx: number }>();
  oldList.forEach((item, idx) => oldMap.set(getMatchKey(item, idx), { item, idx }));

  const newMap = new Map<string, { item: any; idx: number }>();
  newList.forEach((item, idx) => newMap.set(getMatchKey(item, idx), { item, idx }));

  const allKeys = Array.from(new Set([...oldMap.keys(), ...newMap.keys()]));
  const diffs: {
    matchKey: string;
    label: string;
    status: "added" | "removed" | "modified";
    oldItem?: any;
    newItem?: any;
    changedFields?: { key: string; oldVal: any; newVal: any }[];
  }[] = [];

  for (const mk of allKeys) {
    const o = oldMap.get(mk)?.item;
    const n = newMap.get(mk)?.item;

    if (!o && n) {
      diffs.push({
        matchKey: mk,
        label: formatCompactItemSummary(n, fieldKey),
        status: "added",
        newItem: n,
      });
    } else if (o && !n) {
      diffs.push({
        matchKey: mk,
        label: formatCompactItemSummary(o, fieldKey),
        status: "removed",
        oldItem: o,
      });
    } else if (o && n && !isNormalizedEqual(o, n)) {
      const itemKeys = Array.from(new Set([...Object.keys(o), ...Object.keys(n)])).filter(
        (k) => !IGNORED_META_KEYS.has(k) && !isNormalizedEqual(o[k], n[k], k)
      );
      if (itemKeys.length > 0) {
        diffs.push({
          matchKey: mk,
          label: formatCompactItemSummary(n, fieldKey),
          status: "modified",
          oldItem: o,
          newItem: n,
          changedFields: itemKeys.map((k) => ({ key: k, oldVal: o[k], newVal: n[k] })),
        });
      }
    }
  }

  const unchangedCount = allKeys.length - diffs.length;

  if (diffs.length === 0) {
    return <span className="text-xs text-slate-400">All {newList.length} item(s) unchanged</span>;
  }

  return (
    <div className="space-y-2.5">
      {diffs.map((d) => (
        <div
          key={d.matchKey}
          className={`rounded-xl border p-3 text-xs ${
            d.status === "added"
              ? "bg-emerald-50/60 border-emerald-200"
              : d.status === "removed"
              ? "bg-red-50/60 border-red-200"
              : "bg-slate-50 border-slate-200"
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="font-bold text-slate-800">{d.label}</span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                d.status === "added"
                  ? "bg-emerald-100 text-emerald-800"
                  : d.status === "removed"
                  ? "bg-red-100 text-red-800"
                  : "bg-blue-100 text-blue-800"
              }`}
            >
              {d.status === "added" ? <><Plus size={10} /> Added</> : d.status === "removed" ? <><Minus size={10} /> Removed</> : <><Edit3 size={10} /> Modified</>}
            </span>
          </div>

          {d.status === "modified" && d.changedFields && (
            <div className="space-y-1.5">
              {d.changedFields.map((cf) => (
                <div key={cf.key} className="bg-white rounded-lg border border-slate-200/80 p-2">
                  <span className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                    {humanizeKey(cf.key)}
                  </span>
                  {cf.key === "description" || (typeof cf.oldVal === "string" && typeof cf.newVal === "string" && Math.max(cf.oldVal.length, cf.newVal.length) > 70) ? (
                    <WordDiffView oldText={String(cf.oldVal || "")} newText={String(cf.newVal || "")} />
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-11 gap-1.5 items-center">
                      <div className="sm:col-span-5 px-2 py-1 rounded bg-red-50 text-red-800 line-through break-words">
                        {summarizeSubValue(cf.oldVal, cf.key, destinationMap)}
                      </div>
                      <div className="hidden sm:flex sm:col-span-1 justify-center text-slate-400">
                        <ArrowRight size={12} />
                      </div>
                      <div className="sm:col-span-5 px-2 py-1 rounded bg-emerald-50 text-emerald-900 font-semibold break-words">
                        {summarizeSubValue(cf.newVal, cf.key, destinationMap)}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {d.status === "added" && d.newItem && (
            <div className="text-[11px] text-emerald-900 space-y-0.5 bg-white/80 rounded-lg p-2 border border-emerald-100">
              {Object.entries(d.newItem)
                .filter(([k, v]) => !IGNORED_META_KEYS.has(k) && v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && v.length === 0))
                .map(([k, v]) => (
                  <div key={k}>
                    <span className="font-semibold text-slate-600">{humanizeKey(k)}: </span>
                    <span>{summarizeSubValue(v, k, destinationMap)}</span>
                  </div>
                ))}
            </div>
          )}
        </div>
      ))}
      {unchangedCount > 0 && (
        <p className="text-[11px] text-slate-400">
          {unchangedCount} unchanged {fieldKey === "itinerary" ? "day(s)" : "item(s)"} hidden
        </p>
      )}
    </div>
  );
}

// Structured CREATE preview instead of raw JSON table
function CreatePreview({
  entityType,
  payload,
  destinationMap,
}: {
  entityType: string;
  payload: Record<string, any>;
  destinationMap: Record<string, string>;
}) {
  const p = payload || {};
  const hero = p.heroImage;
  const allImages = Array.from(
    new Set([
      ...(Array.isArray(p.images) ? p.images : []),
      ...(Array.isArray(p.destinationImages) ? p.destinationImages : []),
      ...(Array.isArray(p.stayImages) ? p.stayImages : []),
      ...(Array.isArray(p.activityImages) ? p.activityImages : []),
    ])
  ).filter(Boolean);

  const booleanBadges = [
    { key: "isInternational", label: "International" },
    { key: "visaIncluded", label: "Visa Included" },
    { key: "flightsIncluded", label: "Flights Included" },
    { key: "trainsIncluded", label: "Trains Included" },
    { key: "isGroupTour", label: "Group Tour" },
    { key: "showOnDestination", label: "Visible on Destination" },
    { key: "isCustom", label: "Custom Quote" },
    { key: "isFeatured", label: "Featured" },
    { key: "isActive", label: "Active" },
  ].filter((b) => p[b.key] === true);

  const priceRows = [
    "price",
    "originalPrice",
    "startingPrice",
    "landCost",
    "hotelPrice",
    "flightPrice",
    "activityPrice",
    "transferPrice",
    "activityAndTransportPrice",
    "visaPrice",
    "trainPrice",
    "cruisePrice",
    "extraMealsPrice",
  ].filter((k) => typeof p[k] === "number" && p[k] > 0);

  const listKeys = [
    "highlights",
    "inclusions",
    "exclusions",
    "tags",
    "paymentPolicy",
    "cancellationPolicy",
    "flightCancellationPolicy",
    "knowBeforeYouGo",
    "thingsToCarry",
    "keyPoints",
  ].filter((k) => Array.isArray(p[k]) && p[k].length > 0);

  return (
    <div className="space-y-4">
      {/* Top Overview Card */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="bg-emerald-50 text-emerald-800 px-4 py-2.5 font-semibold border-b border-emerald-100 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            New {entityType} Submitted for Publishing
          </div>
          {p.duration && (
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white text-emerald-800 border border-emerald-200">
              {p.duration.nights ?? 0} Nights / {p.duration.days ?? 0} Days
            </span>
          )}
        </div>

        <div className="p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <h4 className="text-base font-bold text-slate-900">{p.name || `Untitled ${entityType}`}</h4>
              <p className="text-xs text-slate-500 mt-0.5 flex flex-wrap gap-x-3 gap-y-1">
                {p.destination && (
                  <span>
                    Destination: <strong className="text-slate-700">{resolveDestinationName(p.destination, destinationMap)}</strong>
                  </span>
                )}
                {p.country && (
                  <span>
                    Country: <strong className="text-slate-700">{p.country}{p.region ? ` (${p.region})` : ""}</strong>
                  </span>
                )}
                {p.category && (
                  <span>
                    Category: <strong className="text-slate-700">{p.category}</strong>
                  </span>
                )}
                {p.hotelRating && (
                  <span>
                    Hotel Tier: <strong className="text-slate-700">{p.hotelRating}</strong>
                  </span>
                )}
              </p>
            </div>
            {typeof p.price === "number" && (
              <div className="text-left sm:text-right shrink-0">
                <div className="text-lg font-extrabold text-emerald-700">₹{p.price.toLocaleString("en-IN")}</div>
                <div className="text-[11px] text-slate-400">per {p.priceUnit || "person"}</div>
              </div>
            )}
          </div>

          {booleanBadges.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {booleanBadges.map((b) => (
                <span key={b.key} className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-50 text-cyan-800 border border-cyan-200">
                  ✓ {b.label}
                </span>
              ))}
            </div>
          )}

          {p.shortDescription && (
            <p className="text-xs text-slate-600 bg-slate-50 rounded-lg p-3 border border-slate-100 leading-relaxed">
              {p.shortDescription}
            </p>
          )}
          {p.description && (
            <div className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
              {p.description}
            </div>
          )}
        </div>
      </div>

      {/* Pricing Breakdown */}
      {priceRows.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">Pricing Breakdown</h5>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {priceRows.map((k) => (
              <div key={k} className="bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                <span className="block text-[10px] text-slate-500">{humanizeKey(k)}</span>
                <span className="text-sm font-bold text-slate-800">₹{Number(p[k]).toLocaleString("en-IN")}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Media Preview */}
      {(hero || allImages.length > 0) && (
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
            Media &amp; Photos ({(hero ? 1 : 0) + allImages.length})
          </h5>
          <div className="flex flex-wrap gap-2">
            {hero && <ImageThumb src={hero} badge="Hero Cover" />}
            {allImages.slice(0, 12).map((src, i) => (
              <ImageThumb key={i} src={src} />
            ))}
            {allImages.length > 12 && (
              <div className="w-20 h-14 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center text-xs font-semibold text-slate-500">
                +{allImages.length - 12} more
              </div>
            )}
          </div>
        </div>
      )}

      {/* Flights / Trains */}
      {Array.isArray(p.flights) && p.flights.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
            Flights / Trains ({p.flights.length})
          </h5>
          <div className="space-y-1.5 text-xs">
            {p.flights.map((f: any, i: number) => (
              <div key={i} className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                <span className="font-bold text-slate-800">{formatCompactItemSummary(f, "flights")}</span>
                <span className="text-slate-500">
                  {f.day ? `Day ${f.day}` : ""}{f.departure || f.arrival ? ` · ${f.departure || "?"} → ${f.arrival || "?"}` : ""}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Hotels & Stays */}
      {Array.isArray(p.stays) && p.stays.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
            Hotels &amp; Stays ({p.stays.length})
          </h5>
          <div className="space-y-2 text-xs">
            {p.stays.map((st: any, i: number) => (
              <div key={i} className="bg-slate-50 rounded-lg p-2.5 border border-slate-100">
                <div className="font-bold text-slate-800">{formatCompactItemSummary(st, "stays")}</div>
                {Array.isArray(st.options) && st.options.length > 0 && (
                  <div className="mt-1.5 pl-3 border-l-2 border-cyan-200 space-y-1 text-[11px] text-slate-600">
                    {st.options.map((opt: any, oi: number) => (
                      <div key={oi}>
                        <strong>{opt.name}</strong> {opt.roomType ? `· ${opt.roomType}` : ""} {opt.rating ? `· ${opt.rating}` : ""}{" "}
                        <span className="font-semibold text-cyan-700">
                          {opt.priceDifference ? `(+₹${Number(opt.priceDifference).toLocaleString("en-IN")})` : "(Default / Included)"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Day-by-Day Itinerary */}
      {Array.isArray(p.itinerary) && p.itinerary.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
            Day-by-Day Itinerary ({p.itinerary.length} Days)
          </h5>
          <div className="space-y-2 text-xs">
            {p.itinerary.map((d: any, i: number) => (
              <div key={i} className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-800">Day {d.day ?? i + 1}: {d.title}</span>
                  {Array.isArray(d.meals) && d.meals.length > 0 && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                      {d.meals.join(", ")}
                    </span>
                  )}
                </div>
                {d.description && <p className="text-slate-600 mt-1 leading-relaxed">{d.description}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Transfers & Departures */}
      {Array.isArray(p.transfers) && p.transfers.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
            Transfers ({p.transfers.length})
          </h5>
          <div className="space-y-1.5 text-xs">
            {p.transfers.map((tr: any, i: number) => (
              <div key={i} className="bg-slate-50 rounded-lg px-3 py-2 border border-slate-100 font-medium text-slate-700">
                {formatCompactItemSummary(tr, "transfers")}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Group Departures */}
      {Array.isArray(p.departures) && p.departures.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
            Group Departures ({p.departures.length})
          </h5>
          <div className="space-y-1.5 text-xs">
            {p.departures.map((dep: any, i: number) => (
              <div key={i} className="bg-slate-50 rounded-lg px-3 py-2 border border-slate-100 font-medium text-slate-700">
                {formatCompactItemSummary(dep, "departures")}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Travel Tips / Why Visit (Destination) */}
      {Array.isArray(p.travelTips) && p.travelTips.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
          <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500">Travel Tips &amp; FAQs ({p.travelTips.length})</h5>
          {p.travelTips.map((tip: any, i: number) => (
            <div key={i} className="bg-slate-50 rounded-lg p-2.5 border border-slate-100 text-xs">
              <p className="font-bold text-slate-800">{tip.question}</p>
              <p className="text-slate-600 mt-0.5">{tip.answer}</p>
            </div>
          ))}
        </div>
      )}

      {/* Inclusions / Exclusions / Policies */}
      {listKeys.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          {listKeys.map((k) => (
            <div key={k}>
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">{humanizeKey(k)}</h5>
              <ul className="list-disc pl-4 text-xs text-slate-700 space-y-0.5">
                {p[k].map((line: string, i: number) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {/* Payment Rules & Additional Settings */}
      {(p.paymentConfig || p.bestSeason || p.visaInfo || p.gstIncluded || p.tcsIncluded || p.adultCount || p.discount) && (
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">Additional Settings</h5>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {p.paymentConfig && (
              <div className="bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                <span className="text-slate-500">Payment Mode: </span>
                <strong className="text-slate-800">
                  {p.paymentConfig.mode === "partial"
                    ? `Partial Deposit (${p.paymentConfig.depositValue}${p.paymentConfig.depositType === "percent" ? "%" : "₹"} now, balance ${p.paymentConfig.balanceDueDays ?? 30}d before)`
                    : "Full Payment"}
                </strong>
              </div>
            )}
            {p.bestSeason && (
              <div className="bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                <span className="text-slate-500">Best Season: </span>
                <strong className="text-slate-800">{p.bestSeason}</strong>
              </div>
            )}
            {p.visaInfo && (
              <div className="bg-slate-50 rounded-lg px-3 py-2 border border-slate-100 sm:col-span-2">
                <span className="text-slate-500">Visa Info: </span>
                <span className="text-slate-800">{p.visaInfo}</span>
              </div>
            )}
            {p.gstIncluded && (
              <div className="bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                <span className="text-slate-500">GST: </span>
                <strong className="text-slate-800">{p.gstRate ? `${p.gstRate}%` : "Included"}</strong>
              </div>
            )}
            {p.tcsIncluded && (
              <div className="bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                <span className="text-slate-500">TCS: </span>
                <strong className="text-slate-800">{p.tcsRate ? `${p.tcsRate}%` : "Included"}</strong>
              </div>
            )}
            {Boolean(p.adultCount || p.childCount) && (
              <div className="bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                <span className="text-slate-500">Travellers: </span>
                <strong className="text-slate-800">{p.adultCount || 0} Adults{p.childCount ? `, ${p.childCount} Children` : ""}</strong>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ApprovalDiffViewer({
  approval,
  destinationMap = {},
}: {
  approval: ApprovalRequestItem;
  destinationMap?: Record<string, string>;
}) {
  if (approval.entityType === "Review") {
    const payload = approval.payload || {};
    return (
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-white text-amber-900 px-5 py-3 font-semibold border-b border-amber-200/60 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Star size={18} className="fill-amber-500 text-amber-500" />
            <span>Customer Review Submitted for Verification</span>
          </div>
          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
            {payload.platform || "Google"}
          </span>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-800">
                {payload.reviewerName || "Anonymous Customer"}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Target Tour: <strong className="text-slate-700">{payload.packageName || "Selected Package"}</strong>
                {payload.tripType && (
                  <span className="ml-2 px-2 py-0.5 rounded bg-slate-100 text-slate-600 capitalize">
                    {payload.tripType}
                  </span>
                )}
              </p>
            </div>

            <div className="flex flex-col sm:items-end">
              <div className="flex items-center gap-1">
                {Array.from({ length: 5 }, (_, i) => (
                  <Star
                    key={i}
                    size={16}
                    className={i < (payload.rating || 5) ? "fill-amber-400 text-amber-400" : "text-slate-200"}
                  />
                ))}
                <span className="font-bold text-sm text-slate-700 ml-1.5">{payload.rating || 5}/5</span>
              </div>
              <span className="text-[11px] text-slate-400 mt-0.5">
                Date: {formatDate(payload.reviewDate || approval.createdAt)}
              </span>
            </div>
          </div>

          {payload.title && (
            <p className="text-sm font-semibold text-slate-800">"{payload.title}"</p>
          )}

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 text-slate-700 text-sm leading-relaxed whitespace-pre-wrap font-serif italic">
            "{payload.text}"
          </div>

          {payload.reviewUrl && (
            <div className="flex items-center gap-2 text-xs pt-1">
              <span className="text-slate-400">Source Link:</span>
              <a
                href={payload.reviewUrl}
                target="_blank"
                rel="noreferrer"
                className="text-cyan-600 hover:text-cyan-700 underline font-medium truncate max-w-md flex items-center gap-1"
              >
                {payload.reviewUrl} <ExternalLink size={12} />
              </a>
            </div>
          )}

          <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-100 text-xs text-blue-900 flex items-center justify-between">
            <span>
              Logged by: <strong>{approval.requestedBy?.firstName} {approval.requestedBy?.lastName}</strong> ({approval.requestedBy?.role})
            </span>
            <span className="text-[11px] text-blue-700 font-medium">
              Approving will credit +1 review to this employee&apos;s target
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (approval.action === "create") {
    return (
      <CreatePreview
        entityType={approval.entityType}
        payload={approval.payload || {}}
        destinationMap={destinationMap}
      />
    );
  }

  if (approval.action === "delete") {
    const orig = approval.entityId;
    return (
      <div className="bg-white rounded-xl border border-red-200 overflow-hidden">
        <div className="bg-red-50 text-red-700 px-4 py-2.5 font-semibold border-b border-red-100 flex items-center gap-2 text-sm">
          <span className="w-2 h-2 rounded-full bg-red-500"></span>
          {approval.entityType} Deletion Requested
        </div>
        <div className="p-4">
          {orig ? (
            <div className="space-y-2 text-sm">
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">{approval.entityType} Name</span>
                <span className="font-bold text-slate-900">{orig.name || orig.title || "—"}</span>
              </div>
              {orig.destination && (
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">Destination</span>
                  <span className="font-medium text-slate-800">{resolveDestinationName(orig.destination, destinationMap)}</span>
                </div>
              )}
              {typeof orig.price === "number" && (
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">Current Price</span>
                  <span className="font-medium text-slate-800">₹{orig.price.toLocaleString("en-IN")}</span>
                </div>
              )}
              <div className="flex justify-between py-2">
                <span className="text-slate-500">Record ID</span>
                <span className="font-mono text-xs text-slate-500">{orig._id}</span>
              </div>
            </div>
          ) : (
            <p className="text-slate-500 text-sm">Original {approval.entityType} record no longer exists.</p>
          )}
        </div>
      </div>
    );
  }

  // UPDATE action: structured, normalized comparison
  const original = approval.entityId || {};
  const payload = approval.payload || {};

  const candidateKeys = Array.from(new Set([...Object.keys(original), ...Object.keys(payload)])).filter(
    (k) => !IGNORED_META_KEYS.has(k) && payload[k] !== undefined
  );

  const changes = candidateKeys
    .filter((key) => !isNormalizedEqual(original[key], payload[key], key))
    .map((key) => ({
      key,
      label: humanizeKey(key),
      oldVal: original[key],
      newVal: payload[key],
    }));

  const entityLabel = original.name || payload.name || original.title || approval.entityType;

  return (
    <div className="space-y-3">
      {/* Header banner showing exact item name + exact count of changed fields */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
            Updating {approval.entityType}
          </p>
          <h4 className="text-sm font-bold text-slate-900">{entityLabel}</h4>
        </div>
        <span className="px-3 py-1 rounded-full bg-white text-blue-800 border border-blue-200 text-xs font-bold">
          {changes.length} {changes.length === 1 ? "Field" : "Fields"} Modified
        </span>
      </div>

      {changes.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-sm text-slate-500">
          No substantive field changes detected compared to the currently published version.
        </div>
      ) : (
        <div className="space-y-3">
          {changes.map((c) => {
            const o = c.oldVal;
            const n = c.newVal;

            const isImageField =
              IMAGE_KEYS.has(c.key) ||
              (Array.isArray(n) && n.some((x) => isImageUrl(x))) ||
              (Array.isArray(o) && o.some((x) => isImageUrl(x)));

            const isStringArr =
              !isImageField &&
              ((Array.isArray(n) && n.every((x) => typeof x === "string")) ||
                (Array.isArray(o) && o.every((x) => typeof x === "string"))) &&
              (Array.isArray(n) ? n.length > 0 : true) &&
              (Array.isArray(o) ? o.length > 0 : true);

            const isObjectArr =
              !isImageField &&
              !isStringArr &&
              (Array.isArray(n) || Array.isArray(o));

            const isPlainObj =
              !isImageField &&
              !isStringArr &&
              !isObjectArr &&
              c.key !== "destination" &&
              ((o && typeof o === "object" && !Array.isArray(o)) ||
                (n && typeof n === "object" && !Array.isArray(n)));

            const isLongParagraph =
              !isPlainObj &&
              !isObjectArr &&
              !isStringArr &&
              !isImageField &&
              (LONG_TEXT_KEYS.has(c.key) ||
                (typeof o === "string" && o.length > 75) ||
                (typeof n === "string" && n.length > 75));

            return (
              <div key={c.key} className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
                <div className="bg-slate-50 px-4 py-2 border-b border-slate-200/80 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">{c.label}</span>
                  <span className="text-[10px] font-medium text-slate-400">
                    {isObjectArr
                      ? "Detailed item comparison"
                      : isImageField
                      ? "Photo changes"
                      : isStringArr
                      ? "List items changed"
                      : "Changed from previous"}
                  </span>
                </div>

                <div className="p-3.5">
                  {isImageField && (Array.isArray(o) || Array.isArray(n)) ? (
                    <ImageArrayDiff oldArr={Array.isArray(o) ? o : []} newArr={Array.isArray(n) ? n : []} />
                  ) : isStringArr ? (
                    <StringArrayDiff oldArr={Array.isArray(o) ? o : []} newArr={Array.isArray(n) ? n : []} />
                  ) : isObjectArr ? (
                    <ObjectArrayDiff
                      fieldKey={c.key}
                      oldArr={Array.isArray(o) ? o : []}
                      newArr={Array.isArray(n) ? n : []}
                      destinationMap={destinationMap}
                    />
                  ) : isPlainObj ? (
                    <ObjectFieldDiff oldObj={o} newObj={n} destinationMap={destinationMap} />
                  ) : isLongParagraph ? (
                    <WordDiffView oldText={String(o || "")} newText={String(n || "")} />
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-11 gap-2 items-center text-xs">
                      <div className="sm:col-span-5 p-2.5 rounded-lg bg-red-50/70 border border-red-200 text-red-800">
                        <span className="block text-[9px] font-bold uppercase text-red-500 mb-0.5">
                          Previous Value
                        </span>
                        <div className="line-through opacity-85 break-words">
                          {renderReadableScalarValue(o, c.key, destinationMap)}
                        </div>
                      </div>
                      <div className="hidden sm:flex sm:col-span-1 justify-center text-slate-400">
                        <ArrowRight size={16} />
                      </div>
                      <div className="sm:col-span-5 p-2.5 rounded-lg bg-emerald-50/80 border border-emerald-200 text-emerald-900 font-semibold">
                        <span className="block text-[9px] font-bold uppercase text-emerald-600 mb-0.5">
                          New Value
                        </span>
                        <div className="break-words">
                          {renderReadableScalarValue(n, c.key, destinationMap)}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
