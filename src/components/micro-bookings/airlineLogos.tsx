"use client";

import React, { useEffect, useState } from "react";
import { ImagePlus, Upload } from "lucide-react";
import { api } from "@/lib/api";

export interface AirlineBrandMeta {
  code: string;
  name: string;
  primaryColor: string;
  accentColor: string;
  localImage?: string;
  fullBleed?: boolean;
  aliases: string[];
}

export const AIRLINE_CATALOG: AirlineBrandMeta[] = [
  {
    code: "6E",
    name: "IndiGo",
    primaryColor: "#001B94",
    accentColor: "#38BDF8",
    localImage: "/brands/airlines/6E.png",
    fullBleed: true,
    aliases: ["indigo", "6e"],
  },
  {
    code: "EK",
    name: "Emirates",
    primaryColor: "#D71920",
    accentColor: "#C5A059",
    localImage: "/brands/airlines/EK.png",
    fullBleed: true,
    aliases: ["emirates", "ek"],
  },
  {
    code: "AI",
    name: "Air India",
    primaryColor: "#F9B65B",
    accentColor: "#C8102E",
    localImage: "/brands/airlines/AI.png",
    fullBleed: true,
    aliases: ["air india", "airindia", "ai"],
  },
  {
    code: "IX",
    name: "Air India Express",
    primaryColor: "#E85D04",
    accentColor: "#511B4E",
    localImage: "/brands/airlines/IX.png",
    aliases: ["air india express", "express", "ix"],
  },
  {
    code: "QP",
    name: "Akasa Air",
    primaryColor: "#FF5B00",
    accentColor: "#532476",
    localImage: "/brands/airlines/QP.png",
    aliases: ["akasa", "akasa air", "qp"],
  },
  {
    code: "SG",
    name: "SpiceJet",
    primaryColor: "#C0112F",
    accentColor: "#FBBF24",
    localImage: "/brands/airlines/SG.png",
    fullBleed: true,
    aliases: ["spicejet", "spice jet", "sg"],
  },
  {
    code: "UK",
    name: "Vistara",
    primaryColor: "#4F0D3F",
    accentColor: "#C4A46A",
    localImage: "/brands/airlines/UK.png",
    fullBleed: true,
    aliases: ["vistara", "uk"],
  },
  {
    code: "QR",
    name: "Qatar Airways",
    primaryColor: "#5E0430",
    accentColor: "#B08D57",
    localImage: "/brands/airlines/QR.png",
    fullBleed: true,
    aliases: ["qatar", "qatar airways", "qr"],
  },
  {
    code: "EY",
    name: "Etihad Airways",
    primaryColor: "#8A6D29",
    accentColor: "#D4AF37",
    localImage: "/brands/airlines/EY.png",
    aliases: ["etihad", "etihad airways", "ey"],
  },
  {
    code: "SQ",
    name: "Singapore Airlines",
    primaryColor: "#0F2D52",
    accentColor: "#F2A900",
    localImage: "/brands/airlines/SQ.png",
    aliases: ["singapore", "singapore airlines", "sq"],
  },
  {
    code: "FZ",
    name: "Flydubai",
    primaryColor: "#F59032",
    accentColor: "#005DAA",
    localImage: "/brands/airlines/FZ.png",
    fullBleed: true,
    aliases: ["flydubai", "fly dubai", "fz"],
  },
  {
    code: "G9",
    name: "Air Arabia",
    primaryColor: "#E82B25",
    accentColor: "#334155",
    localImage: "/brands/airlines/G9.png",
    fullBleed: true,
    aliases: ["air arabia", "airarabia", "g9"],
  },
  {
    code: "AK",
    name: "AirAsia",
    primaryColor: "#DC2626",
    accentColor: "#1E293B",
    localImage: "/brands/airlines/AK.png",
    aliases: ["airasia", "air asia", "ak", "fd", "i5"],
  },
  {
    code: "MH",
    name: "Malaysia Airlines",
    primaryColor: "#003B71",
    accentColor: "#D22630",
    localImage: "/brands/airlines/MH.png",
    aliases: ["malaysia", "malaysia airlines", "mh"],
  },
  {
    code: "TG",
    name: "Thai Airways",
    primaryColor: "#4E148C",
    accentColor: "#F2A900",
    localImage: "/brands/airlines/TG.png",
    aliases: ["thai", "thai airways", "tg"],
  },
  {
    code: "LH",
    name: "Lufthansa",
    primaryColor: "#05164D",
    accentColor: "#F9BA00",
    localImage: "/brands/airlines/LH.png",
    aliases: ["lufthansa", "lh"],
  },
  {
    code: "BA",
    name: "British Airways",
    primaryColor: "#0B345E",
    accentColor: "#D81E05",
    localImage: "/brands/airlines/BA.png",
    fullBleed: true,
    aliases: ["british", "british airways", "ba"],
  },
  {
    code: "TK",
    name: "Turkish Airlines",
    primaryColor: "#C8102E",
    accentColor: "#1E293B",
    localImage: "/brands/airlines/TK.png",
    aliases: ["turkish", "turkish airlines", "tk"],
  },
  {
    code: "WY",
    name: "Oman Air",
    primaryColor: "#8B6F4E",
    accentColor: "#0D9488",
    localImage: "/brands/airlines/WY.png",
    aliases: ["oman", "oman air", "wy"],
  },
  {
    code: "CX",
    name: "Cathay Pacific",
    primaryColor: "#005D4F",
    accentColor: "#CBD5E1",
    localImage: "/brands/airlines/CX.png",
    fullBleed: true,
    aliases: ["cathay", "cathay pacific", "cx"],
  },
  {
    code: "VJ",
    name: "VietJet Air",
    primaryColor: "#D91B23",
    accentColor: "#FACC15",
    aliases: ["vietjet", "vietjet air", "viet jet", "vj"],
  },
  {
    code: "9G",
    name: "Sun PhuQuoc Airways",
    primaryColor: "#0F4C81",
    accentColor: "#F59E0B",
    aliases: ["sun phuquoc", "sun phu quoc", "sun phuquoc airways", "9g"],
  },
  {
    code: "VZ",
    name: "Thai Vietjet Air",
    primaryColor: "#C8102E",
    accentColor: "#FDE047",
    aliases: ["thai vietjet", "thai vietjet air", "vz"],
  },
  {
    code: "VN",
    name: "Vietnam Airlines",
    primaryColor: "#005470",
    accentColor: "#D4AF37",
    aliases: ["vietnam", "vietnam airlines", "vn"],
  },
  {
    code: "PG",
    name: "Bangkok Airways",
    primaryColor: "#0284C7",
    accentColor: "#BAE6FD",
    aliases: ["bangkok airways", "bangkok", "pg"],
  },
  {
    code: "TR",
    name: "Scoot",
    primaryColor: "#CA8A04",
    accentColor: "#0F172A",
    aliases: ["scoot", "tr"],
  },
  {
    code: "OD",
    name: "Batik Air",
    primaryColor: "#6D28D9",
    accentColor: "#F43F5E",
    aliases: ["batik", "batik air", "malindo", "od", "id"],
  },
];

export const POPULAR_AIRLINE_PRESETS = [
  AIRLINE_CATALOG[0], // IndiGo
  AIRLINE_CATALOG[1], // Emirates
  AIRLINE_CATALOG[2], // Air India
  AIRLINE_CATALOG[20], // VietJet Air
  AIRLINE_CATALOG[21], // Thai Vietjet Air
  AIRLINE_CATALOG[22], // Vietnam Airlines
  AIRLINE_CATALOG[12], // AirAsia
  AIRLINE_CATALOG[9], // Singapore Airlines
  AIRLINE_CATALOG[14], // Thai Airways
  AIRLINE_CATALOG[7], // Qatar Airways
  AIRLINE_CATALOG[8], // Etihad
  AIRLINE_CATALOG[13], // Malaysia Airlines
];

const CUSTOM_AIRLINES_KEY = "letslive_micro_custom_airlines_v1";
const customAirlineListeners = new Set<(items: AirlineBrandMeta[]) => void>();
let airlineSyncPromise: Promise<AirlineBrandMeta[]> | null = null;

function notifyCustomAirlineListeners(items: AirlineBrandMeta[]) {
  customAirlineListeners.forEach((cb) => {
    try {
      cb(items);
    } catch {}
  });
}

export function subscribeCustomAirlines(cb: (items: AirlineBrandMeta[]) => void): () => void {
  customAirlineListeners.add(cb);
  return () => {
    customAirlineListeners.delete(cb);
  };
}

export function loadCustomAirlines(): AirlineBrandMeta[] {
  if (typeof window === "undefined") return [];
  try {
    const raw =
      window.localStorage.getItem(CUSTOM_AIRLINES_KEY) ||
      window.sessionStorage.getItem(CUSTOM_AIRLINES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function hydrateCustomAirlines(serverItems: any[]): AirlineBrandMeta[] {
  const existing = loadCustomAirlines();
  const mergedMap = new Map<string, AirlineBrandMeta>();
  const addEntry = (item: any) => {
    if (!item?.name) return;
    const key = String(item.name).trim().toLowerCase();
    const normalized: AirlineBrandMeta = {
      code: String(item.code || item.name.slice(0, 2)).trim().toUpperCase(),
      name: String(item.name).trim(),
      primaryColor: String(item.primaryColor || "#004d5e"),
      accentColor: String(item.accentColor || "#F5A623"),
      localImage: item.localImage || undefined,
      aliases: Array.isArray(item.aliases)
        ? item.aliases.map((a: any) => String(a || "").trim().toLowerCase()).filter(Boolean)
        : [key],
    };
    const prev = mergedMap.get(key);
    mergedMap.set(key, {
      ...normalized,
      localImage: normalized.localImage || prev?.localImage,
    });
  };
  existing.forEach(addEntry);
  (Array.isArray(serverItems) ? serverItems : []).forEach(addEntry);
  const next = Array.from(mergedMap.values());
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(CUSTOM_AIRLINES_KEY, JSON.stringify(next));
    } catch {}
  }
  notifyCustomAirlineListeners(next);
  return next;
}

export async function syncCustomAirlinesFromServer(force = false): Promise<AirlineBrandMeta[]> {
  if (typeof window === "undefined") return [];
  if (!airlineSyncPromise || force) {
    airlineSyncPromise = api
      .get("/operations/custom-airlines")
      .then((res) => {
        const list = Array.isArray(res?.data) ? res.data : [];
        return hydrateCustomAirlines(list);
      })
      .catch(() => loadCustomAirlines());
  }
  return airlineSyncPromise;
}

export function saveCustomAirline(airline: AirlineBrandMeta): AirlineBrandMeta[] {
  const existing = loadCustomAirlines();
  const filtered = existing.filter(
    (a) => a.name.toLowerCase() !== airline.name.trim().toLowerCase() && a.code.toUpperCase() !== airline.code.trim().toUpperCase()
  );
  const next = [airline, ...filtered];
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(CUSTOM_AIRLINES_KEY, JSON.stringify(next));
      window.sessionStorage.setItem(CUSTOM_AIRLINES_KEY, JSON.stringify(next));
    } catch {}
  }
  notifyCustomAirlineListeners(next);
  return next;
}

export async function saveCustomAirlineGlobally(airline: AirlineBrandMeta): Promise<AirlineBrandMeta[]> {
  const next = saveCustomAirline(airline);
  try {
    await api.post("/operations/custom-airlines", airline);
  } catch {}
  return next;
}

export function getAllAirlines(): AirlineBrandMeta[] {
  return [...loadCustomAirlines(), ...AIRLINE_CATALOG];
}

export interface ResolvedAirlineBrand {
  code: string;
  name: string;
  primaryColor: string;
  accentColor: string;
  localImage?: string;
  fullBleed?: boolean;
}

export function resolveAirlineBrand(
  airline?: string,
  flightNumber?: string,
  customLogoUrl?: string
): ResolvedAirlineBrand {
  const rawName = (airline || "").trim().toLowerCase();
  const rawNum = (flightNumber || "").trim().toUpperCase();
  const prefixMatch = rawNum.match(/^([A-Z0-9]{2})[\s-]?\d+/);
  const iataPrefix = prefixMatch ? prefixMatch[1].toLowerCase() : "";

  const customList = loadCustomAirlines();
  const findBestMatch = (pool: AirlineBrandMeta[]): AirlineBrandMeta | undefined => {
    const sorted = [...pool].sort((a, b) => b.name.length - a.name.length);
    if (rawName) {
      const byName = sorted.find(
        (item) =>
          rawName.includes(item.name.toLowerCase()) ||
          item.aliases.some((alias) => alias.length > 1 && rawName.split(/[\s\-()]+/).includes(alias))
      );
      if (byName) return byName;
    }
    if (iataPrefix) {
      return pool.find(
        (item) =>
          item.code.toLowerCase() === iataPrefix ||
          item.aliases.includes(iataPrefix)
      );
    }
    return undefined;
  };

  // Prefer manually uploaded custom airlines (with logo image) before falling back to built-in catalog
  const customWithImage = customList.filter((c) => Boolean(c.localImage));
  const matched =
    findBestMatch(customWithImage) ||
    findBestMatch([...customList, ...AIRLINE_CATALOG]);

  if (matched) {
    return customLogoUrl
      ? { ...matched, localImage: customLogoUrl, fullBleed: false }
      : matched;
  }

  // Deterministic monogram fallback for charter / unlisted airlines
  const cleanAirline = (airline || "").trim();
  const derivedCode =
    iataPrefix.toUpperCase() ||
    cleanAirline
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("") ||
    "FL";

  return {
    code: derivedCode.slice(0, 3),
    name: cleanAirline || "Airline",
    primaryColor: "#004d5e",
    accentColor: "#F5A623",
    localImage: customLogoUrl || undefined,
  };
}

export function AirlineLogoBadge({
  airline,
  flightNumber,
  logoUrl,
  size = "md",
  showName = false,
}: {
  airline?: string;
  flightNumber?: string;
  logoUrl?: string;
  size?: "sm" | "md" | "lg" | "xl";
  showName?: boolean;
}) {
  const [, setSyncTick] = useState(0);
  useEffect(() => {
    syncCustomAirlinesFromServer();
    return subscribeCustomAirlines(() => setSyncTick((t) => t + 1));
  }, []);

  const brand = resolveAirlineBrand(airline, flightNumber, logoUrl);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [brand.localImage]);

  const dimClass =
    size === "sm"
      ? "w-10 h-10 rounded-lg"
      : size === "lg"
      ? "w-14 h-14 sm:w-16 sm:h-16 rounded-xl"
      : size === "xl"
      ? "w-16 h-16 rounded-2xl"
      : "w-12 h-12 rounded-xl";

  return (
    <div className="inline-flex items-center gap-2.5 shrink-0">
      {brand.localImage && !imgFailed ? (
        <div
          className={`${dimClass} relative flex items-center justify-center overflow-hidden shrink-0 ${
            brand.fullBleed
              ? "shadow-xs ring-1 ring-inset ring-black/10"
              : "bg-white border border-slate-200 shadow-xs"
          }`}
          style={brand.fullBleed ? { backgroundColor: brand.primaryColor } : undefined}
          title={brand.name}
        >
          <img
            src={brand.localImage}
            alt={brand.name}
            onError={() => setImgFailed(true)}
            className={`w-full h-full object-cover ${brand.fullBleed ? "scale-[1.06]" : ""}`}
          />
        </div>
      ) : (
        <div
          className={`${dimClass} border flex flex-col items-center justify-center relative overflow-hidden shadow-xs shrink-0`}
          style={{
            backgroundColor: brand.primaryColor,
            borderColor: brand.accentColor,
          }}
          title={brand.name}
        >
          {/* Tailfin diagonal livery stripe */}
          <svg
            viewBox="0 0 36 36"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <polygon points="22,0 36,0 36,16" fill={brand.accentColor} opacity="0.9" />
            <polygon points="0,30 36,22 36,36 0,36" fill="#000000" opacity="0.16" />
          </svg>
          <span
            className={`relative z-10 font-black tracking-tight text-white leading-none ${
              size === "sm"
                ? "text-xs"
                : size === "lg" || size === "xl"
                ? "text-base"
                : "text-sm"
            }`}
          >
            {brand.code}
          </span>
        </div>
      )}

      {showName && (
        <div className="min-w-0">
          <p className="text-sm font-bold text-slate-800 leading-tight truncate">
            {airline || brand.name}
          </p>
          {flightNumber && (
            <p className="text-xs font-mono text-slate-500 leading-tight mt-0.5">{flightNumber}</p>
          )}
        </div>
      )}
    </div>
  );
}

export function AirlineLogoPicker({
  airline,
  flightNumber,
  logoUrl,
  onSelect,
}: {
  airline?: string;
  flightNumber?: string;
  logoUrl?: string;
  onSelect: (patch: { airline: string; flightNumber?: string; logoUrl?: string }) => void;
}) {
  const [customAirlines, setCustomAirlines] = useState<AirlineBrandMeta[]>(() => loadCustomAirlines());
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCode, setNewCode] = useState("");
  const [newLogoUrl, setNewLogoUrl] = useState("");
  const [uploadingLogo, setUploadingLogo] = useState(false);

  useEffect(() => {
    syncCustomAirlinesFromServer().then(setCustomAirlines);
    return subscribeCustomAirlines(setCustomAirlines);
  }, []);

  return (
    <div className="rounded-xl border border-cyan-100 bg-cyan-50/40 p-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <AirlineLogoBadge airline={airline} flightNumber={flightNumber} logoUrl={logoUrl} size="md" showName />
        <button
          type="button"
          onClick={() => {
            if (creatorOpen) {
              setCreatorOpen(false);
            } else {
              setCreatorOpen(true);
              setNewName(airline || "");
              setNewCode("");
              setNewLogoUrl(logoUrl || "");
            }
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-cyan-300 text-cyan-800 text-[11px] font-bold hover:bg-cyan-50 cursor-pointer"
        >
          <ImagePlus size={12} /> {creatorOpen ? "Close Logo Form" : "+ Custom Airline / Logo"}
        </button>
      </div>

      {creatorOpen && (
        <div className="rounded-xl bg-white border border-cyan-200 p-3 space-y-2 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Airline Name"
              className="px-2.5 py-1.5 border border-slate-200 rounded-lg"
            />
            <input
              type="text"
              maxLength={3}
              value={newCode}
              onChange={(e) => setNewCode(e.target.value.toUpperCase())}
              placeholder="Code (VJ)"
              className="px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono uppercase"
            />
            <input
              type="url"
              value={newLogoUrl}
              onChange={(e) => setNewLogoUrl(e.target.value)}
              placeholder="Logo URL (optional)"
              className="px-2.5 py-1.5 border border-slate-200 rounded-lg sm:col-span-2"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer">
              <Upload size={12} /> {uploadingLogo ? "Uploading..." : "Upload Logo"}
              <input
                type="file"
                accept="image/*"
                disabled={uploadingLogo}
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setUploadingLogo(true);
                  try {
                    const formData = new FormData();
                    formData.append("image", file);
                    const uploadRes = await api.post("/upload", formData, {
                      headers: { "Content-Type": "multipart/form-data" },
                    });
                    const hostedUrl = uploadRes?.data?.url || uploadRes?.data?.imageUrl || uploadRes?.url;
                    if (hostedUrl) {
                      setNewLogoUrl(hostedUrl);
                      return;
                    }
                  } catch {
                    // fallback to local data URL if upload fails
                  } finally {
                    setUploadingLogo(false);
                  }
                  const reader = new FileReader();
                  reader.onload = () => typeof reader.result === "string" && setNewLogoUrl(reader.result);
                  reader.readAsDataURL(file);
                }}
              />
            </label>
            <button
              type="button"
              disabled={uploadingLogo}
              onClick={async () => {
                const cleanName = newName.trim();
                if (!cleanName) return;
                const cleanCode = (newCode.trim() || cleanName.slice(0, 2)).toUpperCase();
                const cleanImg = newLogoUrl.trim();
                const meta: AirlineBrandMeta = {
                  name: cleanName,
                  code: cleanCode,
                  primaryColor: "#004d5e",
                  accentColor: "#F5A623",
                  localImage: cleanImg || undefined,
                  aliases: [cleanName.toLowerCase(), cleanCode.toLowerCase()],
                };
                setCustomAirlines(await saveCustomAirlineGlobally(meta));
                onSelect({ airline: cleanName, logoUrl: cleanImg });
                setCreatorOpen(false);
              }}
              className="px-3 py-1.5 rounded-lg bg-cyan-600 text-white font-bold cursor-pointer disabled:opacity-60"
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
              onSelect({
                airline: preset.name,
                flightNumber: !flightNumber ? `${preset.code} ` : undefined,
                logoUrl: preset.localImage || "",
              });
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
              (airline || "").toLowerCase() === preset.name.toLowerCase()
                ? "bg-white border-cyan-500 text-cyan-800 ring-1 ring-cyan-400"
                : "bg-white border-slate-200 text-slate-700"
            }`}
          >
            <AirlineLogoBadge airline={preset.name} logoUrl={preset.localImage} size="sm" />
            <span>{preset.name}</span>
          </button>
        ))}
      </div>

      <datalist id="shared-airline-datalist">
        {getAllAirlines().map((item) => (
          <option key={`${item.code}-${item.name}`} value={item.name} />
        ))}
      </datalist>
    </div>
  );
}
