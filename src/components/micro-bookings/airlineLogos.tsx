"use client";

import React, { useEffect, useState } from "react";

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
];

export const POPULAR_AIRLINE_PRESETS = AIRLINE_CATALOG.slice(0, 10);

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
  flightNumber?: string
): ResolvedAirlineBrand {
  const rawName = (airline || "").trim().toLowerCase();
  const rawNum = (flightNumber || "").trim().toUpperCase();
  const prefixMatch = rawNum.match(/^([A-Z0-9]{2})[\s-]?\d+/);
  const iataPrefix = prefixMatch ? prefixMatch[1].toLowerCase() : "";

  // Match Air India Express before Air India so substring check is specific
  const sorted = [...AIRLINE_CATALOG].sort((a, b) => b.name.length - a.name.length);

  if (rawName) {
    const byName = sorted.find(
      (item) =>
        rawName.includes(item.name.toLowerCase()) ||
        item.aliases.some((alias) => alias.length > 2 && rawName.includes(alias))
    );
    if (byName) return byName;
  }

  if (iataPrefix) {
    const byCode = AIRLINE_CATALOG.find(
      (item) =>
        item.code.toLowerCase() === iataPrefix ||
        item.aliases.includes(iataPrefix)
    );
    if (byCode) return byCode;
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
  };
}

export function AirlineLogoBadge({
  airline,
  flightNumber,
  size = "md",
  showName = false,
}: {
  airline?: string;
  flightNumber?: string;
  size?: "sm" | "md" | "lg" | "xl";
  showName?: boolean;
}) {
  const brand = resolveAirlineBrand(airline, flightNumber);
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
