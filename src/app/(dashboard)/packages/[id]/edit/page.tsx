"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { api } from "@/lib/api";
import { Destination } from "@/types";
import { ArrowLeft, Save, Plus, Trash2, Wand2, ArrowUp, ArrowDown, Download, Eye, EyeOff, Sparkles, AlertCircle } from "lucide-react";
import Link from "next/link";
import RoleGuard from "@/components/guards/RoleGuard";
import ListInput from "@/components/ui/ListInput";
import DayActivitiesInput, { DayActivityItem } from "@/components/ui/DayActivitiesInput";
import TemplateControls from "@/components/ui/TemplateControls";
import ImageUpload, { MultiImageUpload } from "@/components/ui/ImageUpload";
import MealPicker from "@/components/ui/MealPicker";
import TextTemplateControls from "@/components/ui/TextTemplateControls";
import { DayTemplateModal } from "@/components/ui/DayTemplateModal";
import { SaveDayTemplateModal } from "@/components/ui/SaveDayTemplateModal";
import { useRecentEdits } from "@/hooks/useRecentEdits";
import BadgeSelect from "@/components/ui/BadgeSelect";
import TimePicker from "@/components/ui/TimePicker";

interface ItineraryDay {
  day: number;
  title: string;
  description: string;
  activities: (string | DayActivityItem)[];
  recommendations?: (string | DayActivityItem)[];
  meals: string[];
  accommodation: string;
  images: string[];
}

export interface StayOption {
  optionId: string;
  isDefault?: boolean;
  name: string;
  rating?: string;
  roomType?: string;
  priceDifference: number;
  remark?: string;
  address?: string;
}

interface Stay {
  _key: number;
  name: string;
  rating: string;
  nights: number;
  roomType: string;
  rooms?: number;
  roomCategories?: { roomType: string; rooms: number }[];
  amenities: string[];
  checkIn: string;
  checkOut: string;
  address: string;
  confirmationNo: string;
  remark?: string;
  showRemarkToCustomer?: boolean;
  hasOptions?: boolean;
  options?: StayOption[];
}

interface Transfer {
  _key: number;
  title: string;
  description: string;
  transferType: string;
  vehicleType: string;
  from: string;
  to: string;
  stops: string[];
  legs: { from: string; to: string; stops: string[]; transferType: string; vehicleType: string }[];
  day: number;
  details: string[];
  images: string[];
}

export default function EditPackagePage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [activeTab, setActiveTab] = useState("basic");
  const [tripDetailsSubTab, setTripDetailsSubTab] = useState("itinerary");
  const { addEditItem } = useRecentEdits("packages");

  // Basic info
  const [name, setName] = useState("");
  const [destination, setDestination] = useState("");
  const [customDestinationText, setCustomDestinationText] = useState("");
  const [description, setDescription] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [durationNights, setDurationNights] = useState("");
  const [durationDays, setDurationDays] = useState("");
  const [hotelRating, setHotelRating] = useState("");
  const [category, setCategory] = useState("");
  const [customCategory, setCustomCategory] = useState("");
  const [isInternational, setIsInternational] = useState(false);
  const [visaIncluded, setVisaIncluded] = useState(false);

  const [showDayTemplateModal, setShowDayTemplateModal] = useState(false);
  const [loadTemplateDayIndex, setLoadTemplateDayIndex] = useState<number | null>(null);
  const [showSaveTemplateModal, setShowSaveTemplateModal] = useState(false);
  const [saveTemplateDayData, setSaveTemplateDayData] = useState<any>(null);

  const [price, setPrice] = useState("");
  const [flightPrice, setFlightPrice] = useState("");
  const [landCost, setLandCost] = useState("");
  const [hotelPrice, setHotelPrice] = useState("");
  const [activityPrice, setActivityPrice] = useState("");
  const [transferPrice, setTransferPrice] = useState("");
  const [activityAndTransportPrice, setActivityAndTransportPrice] = useState("");
  const [mergeHotelAndActivity, setMergeHotelAndActivity] = useState(false);
  const [extraMealsIncluded, setExtraMealsIncluded] = useState(false);
  const [extraMealsCount, setExtraMealsCount] = useState("");
  const [extraMealsPrice, setExtraMealsPrice] = useState("");
  const [visaPrice, setVisaPrice] = useState("");
  const [trainPrice, setTrainPrice] = useState("");
  const [cruiseIncluded, setCruiseIncluded] = useState(false);
  const [cruisePrice, setCruisePrice] = useState("");
  const [originalPrice, setOriginalPrice] = useState("");
  const [discount, setDiscount] = useState("");
  const [discountType, setDiscountType] = useState<"percent" | "amount">("percent");
  const [badge, setBadge] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [isCustom, setIsCustom] = useState(false);
  const [isGroupTour, setIsGroupTour] = useState(false);
  const [flightsIncluded, setFlightsIncluded] = useState(false);
  const [trainsIncluded, setTrainsIncluded] = useState(false);
  const [hideTrainInfo, setHideTrainInfo] = useState(false);
  const [travellerCount, setTravellerCount] = useState("");
  const [adultCount, setAdultCount] = useState("");
  const [childCount, setChildCount] = useState("");
  const [priceUnit, setPriceUnit] = useState("person");
  const [extraPersonPrice, setExtraPersonPrice] = useState("");
  const [gstIncluded, setGstIncluded] = useState(true);
  const [gstRate, setGstRate] = useState("");
  const [gstAmount, setGstAmount] = useState("");

  const [tcsIncluded, setTcsIncluded] = useState(false);
  const [tcsRate, setTcsRate] = useState("");
  const [tcsAmount, setTcsAmount] = useState("");

  // Inclusive Tax Math (GST + Overseas TCS):
  // Combined Rate = GST Rate + TCS Rate
  // Base Price = Total / (1 + Combined Rate / 100)
  // GST Amount = Base Price * (GST Rate / 100)
  // TCS Amount = Base Price * (TCS Rate / 100)
  const calcInclusiveTaxes = (total: number, gstR: number, tcsR: number) => {
    if (total <= 0) return { basePrice: 0, gstAmount: 0, tcsAmount: 0 };
    const combinedRate = Math.max(0, gstR) + Math.max(0, tcsR);
    if (combinedRate <= 0) return { basePrice: total, gstAmount: 0, tcsAmount: 0 };
    const basePrice = total / (1 + combinedRate / 100);
    const gst = gstR > 0 ? basePrice * (gstR / 100) : 0;
    const tcs = tcsR > 0 ? basePrice * (tcsR / 100) : 0;
    return { basePrice, gstAmount: gst, tcsAmount: tcs };
  };

  const handleHotelPriceChange = (val: string) => { setHotelPrice(val); };
  const handleActivityAndTransportPriceChange = (val: string) => { setActivityAndTransportPrice(val); };
  const handleExtraMealsPriceChange = (val: string) => { setExtraMealsPrice(val); };
  const handleVisaPriceChange = (val: string) => { setVisaPrice(val); };
  const handleFlightPriceChange = (val: string) => { setFlightPrice(val); };
  const handleTrainPriceChange = (val: string) => { setTrainPrice(val); };
  const handleCruisePriceChange = (val: string) => { setCruisePrice(val); };
  const handleLandCostChange = (val: string) => { setLandCost(val); };

  const hpVal = parseFloat(hotelPrice) || 0;
  const atpVal = parseFloat(activityAndTransportPrice) || 0;
  const empVal = (isInternational && extraMealsIncluded) ? (parseFloat(extraMealsPrice) || 0) : 0;
  const vpVal = visaIncluded ? (parseFloat(visaPrice) || 0) : 0;
  const fpVal = flightsIncluded ? (parseFloat(flightPrice) || 0) : 0;
  const tpVal = trainsIncluded ? (parseFloat(trainPrice) || 0) : 0;
  const cpVal = cruiseIncluded ? (parseFloat(cruisePrice) || 0) : 0;
  const totalItemizedCost = hpVal + atpVal + empVal + vpVal + fpVal + tpVal + cpVal;
  const totalPackagePriceVal = parseFloat(price) || 0;
  const isItemizedCostExceeded = totalPackagePriceVal > 0 && totalItemizedCost > totalPackagePriceVal;

  const currentGstRateNum = (gstIncluded && gstRate !== "" && !isNaN(parseFloat(gstRate)) && parseFloat(gstRate) > 0)
    ? parseFloat(gstRate)
    : 0;
  const currentTcsRateNum = (isInternational && tcsIncluded && tcsRate !== "" && !isNaN(parseFloat(tcsRate)) && parseFloat(tcsRate) > 0)
    ? parseFloat(tcsRate)
    : 0;

  const autoTaxResult = (totalPackagePriceVal > 0 && (currentGstRateNum > 0 || currentTcsRateNum > 0))
    ? calcInclusiveTaxes(totalPackagePriceVal, currentGstRateNum, currentTcsRateNum)
    : { basePrice: totalPackagePriceVal, gstAmount: 0, tcsAmount: 0 };

  const autoGstAmount = (gstIncluded && currentGstRateNum > 0) ? autoTaxResult.gstAmount : 0;
  const effectiveGstAmountNum = (gstIncluded && currentGstRateNum > 0)
    ? (gstAmount !== "" && !isNaN(parseFloat(gstAmount)) ? parseFloat(gstAmount) : autoGstAmount)
    : 0;

  const autoTcsAmount = (isInternational && tcsIncluded && currentTcsRateNum > 0) ? autoTaxResult.tcsAmount : 0;
  const effectiveTcsAmountNum = (isInternational && tcsIncluded && currentTcsRateNum > 0)
    ? (tcsAmount !== "" && !isNaN(parseFloat(tcsAmount)) ? parseFloat(tcsAmount) : autoTcsAmount)
    : 0;

  const effectiveBasePriceNum = totalPackagePriceVal > 0
    ? Math.max(0, totalPackagePriceVal - effectiveGstAmountNum - effectiveTcsAmountNum)
    : 0;

  const handleGstRateChange = (val: string) => {
    setGstRate(val);
    const r = parseFloat(val) || 0;
    if (gstIncluded && totalPackagePriceVal > 0 && r > 0) {
      const calc = calcInclusiveTaxes(totalPackagePriceVal, r, currentTcsRateNum);
      setGstAmount(calc.gstAmount > 0 ? (Math.round(calc.gstAmount * 100) / 100).toFixed(2) : "");
      if (isInternational && tcsIncluded && currentTcsRateNum > 0) {
        setTcsAmount(calc.tcsAmount > 0 ? (Math.round(calc.tcsAmount * 100) / 100).toFixed(2) : "");
      }
    } else {
      setGstAmount("");
    }
  };

  const handleGstRatePreset = (preset: number | "") => {
    handleGstRateChange(String(preset));
  };

  const handleRecalculateGst = () => {
    if (gstIncluded && totalPackagePriceVal > 0 && currentGstRateNum > 0) {
      const calc = calcInclusiveTaxes(totalPackagePriceVal, currentGstRateNum, currentTcsRateNum);
      setGstAmount(calc.gstAmount > 0 ? (Math.round(calc.gstAmount * 100) / 100).toFixed(2) : "");
    } else {
      setGstAmount("");
    }
  };

  const handleTcsRateChange = (val: string) => {
    setTcsRate(val);
    const r = parseFloat(val) || 0;
    if (isInternational && tcsIncluded && totalPackagePriceVal > 0 && r > 0) {
      const calc = calcInclusiveTaxes(totalPackagePriceVal, currentGstRateNum, r);
      setTcsAmount(calc.tcsAmount > 0 ? (Math.round(calc.tcsAmount * 100) / 100).toFixed(2) : "");
      if (gstIncluded && currentGstRateNum > 0) {
        setGstAmount(calc.gstAmount > 0 ? (Math.round(calc.gstAmount * 100) / 100).toFixed(2) : "");
      }
    } else {
      setTcsAmount("");
    }
  };

  const handleTcsRatePreset = (preset: number | "") => {
    handleTcsRateChange(String(preset));
  };

  const handleRecalculateTcs = () => {
    if (isInternational && tcsIncluded && totalPackagePriceVal > 0 && currentTcsRateNum > 0) {
      const calc = calcInclusiveTaxes(totalPackagePriceVal, currentGstRateNum, currentTcsRateNum);
      setTcsAmount(calc.tcsAmount > 0 ? (Math.round(calc.tcsAmount * 100) / 100).toFixed(2) : "");
    } else {
      setTcsAmount("");
    }
  };

  // Auto-calculation handlers
  const handlePriceChange = (val: string) => {
    setPrice(val);
    const p = parseFloat(val);
    if (!isNaN(p) && p > 0) {
      const r = gstIncluded ? (parseFloat(gstRate) || 0) : 0;
      const tr = (isInternational && tcsIncluded) ? (parseFloat(tcsRate) || 0) : 0;
      if (r > 0 || tr > 0) {
        const calc = calcInclusiveTaxes(p, r, tr);
        if (gstIncluded && r > 0) {
          setGstAmount(calc.gstAmount > 0 ? (Math.round(calc.gstAmount * 100) / 100).toFixed(2) : "");
        } else {
          setGstAmount("");
        }
        if (isInternational && tcsIncluded && tr > 0) {
          setTcsAmount(calc.tcsAmount > 0 ? (Math.round(calc.tcsAmount * 100) / 100).toFixed(2) : "");
        } else {
          setTcsAmount("");
        }
      } else {
        setGstAmount("");
        setTcsAmount("");
      }
      if (originalPrice && parseFloat(originalPrice) > p) {
        const op = parseFloat(originalPrice);
        if (discountType === "percent") {
          setDiscount(Math.round(((op - p) / op) * 100).toString());
        } else {
          setDiscount(Math.round(op - p).toString());
        }
      } else if (discount && parseFloat(discount) > 0) {
        const d = parseFloat(discount);
        if (discountType === "percent" && d < 100) {
          setOriginalPrice(Math.round(p / (1 - d / 100)).toString());
        } else if (discountType === "amount") {
          setOriginalPrice(Math.round(p + d).toString());
        }
      }
    }
  };

  const handleOriginalPriceChange = (val: string) => {
    setOriginalPrice(val);
    const op = parseFloat(val);
    const p = parseFloat(price);
    if (!isNaN(op) && !isNaN(p) && op > p && p > 0) {
      if (discountType === "percent") {
        setDiscount(Math.round(((op - p) / op) * 100).toString());
      } else {
        setDiscount(Math.round(op - p).toString());
      }
    } else if (!val || isNaN(op)) {
      setDiscount("");
    }
  };

  const handleDiscountChange = (val: string) => {
    setDiscount(val);
    const d = parseFloat(val);
    const p = parseFloat(price);
    if (!isNaN(d) && !isNaN(p) && d > 0 && p > 0) {
      if (discountType === "percent" && d < 100) {
        setOriginalPrice(Math.round(p / (1 - d / 100)).toString());
      } else if (discountType === "amount") {
        setOriginalPrice(Math.round(p + d).toString());
      }
    } else if (!val || isNaN(d) || d === 0) {
      setOriginalPrice("");
    }
  };

  const handleDiscountTypeChange = (type: "percent" | "amount") => {
    setDiscountType(type);
    setDiscount("");
    if (price) {
      setOriginalPrice(price);
    }
  };

  // Payment config
  const [paymentMode, setPaymentMode] = useState<"full" | "partial">("full");
  const [depositType, setDepositType] = useState<"percent" | "fixed">("percent");
  const [depositValue, setDepositValue] = useState("30");
  const [depositLabel, setDepositLabel] = useState("");
  const [balanceDueDays, setBalanceDueDays] = useState("30");

  // Media
  const [heroImage, setHeroImage] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [destinationImages, setDestinationImages] = useState<string[]>([]);
  const [stayImages, setStayImages] = useState<string[]>([]);
  const [activityImages, setActivityImages] = useState<string[]>([]);

  // Lists
  const [keyPoints, setKeyPoints] = useState<string[]>([]);
  const [highlights, setHighlights] = useState<string[]>([]);
  const [inclusions, setInclusions] = useState<string[]>([]);
  const [exclusions, setExclusions] = useState<string[]>([]);
  const [knowBeforeYouGo, setKnowBeforeYouGo] = useState<string[]>([]);
  const [thingsToCarry, setThingsToCarry] = useState<string[]>([]);
  const [paymentPolicy, setPaymentPolicy] = useState<string[]>([]);
  const [cancellationPolicy, setCancellationPolicy] = useState<string[]>([]);
  const [flightCancellationPolicy, setFlightCancellationPolicy] = useState<string[]>([]);

  // Itinerary
  const [itinerary, setItinerary] = useState<ItineraryDay[]>([]);

  // Stays
  const [stays, setStays] = useState<Stay[]>([]);

  // Transfers
  const [transfers, setTransfers] = useState<Transfer[]>([]);

  // Travel dates
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Departures (Group Tour)
  const [departures, setDepartures] = useState<{ _id?: string; startDate: string; endDate: string; totalSlots: number; bookedSlots?: number; status?: string; priceCategory?: string; price: number }[]>([]);

  // Auto-compute end date from start date + itinerary days (editable override)
  function computeEndDate(start: string, days: string): string {
    const d = parseInt(days, 10);
    if (!start || !d || d <= 0) return "";
    const date = new Date(start);
    date.setDate(date.getDate() + d - 1);
    return date.toISOString().split("T")[0];
  }

  function handleStartDateChange(value: string) {
    setStartDate(value);
    if (value && durationDays) {
      setEndDate(computeEndDate(value, durationDays));
    }
  }

  function handleDurationDaysChange(value: string) {
    setDurationDays(value);
    if (startDate && value) {
      setEndDate(computeEndDate(startDate, value));
    }
  }

  // Flights
  const [flights, setFlights] = useState<{ _key: number; type: "flight" | "train"; day: number; date?: string; airline: string; flightNumber: string; from: string; to: string; departure: string; arrival: string; pnr: string; class: string; notes: string }[]>([]);

  useEffect(() => {
    api.get("/destinations?limit=100&admin=true").then((res) => setDestinations(res?.data || [])).catch(() => {});
    fetchPackage();
  }, [id]);

  useEffect(() => {
    if (name && id) {
      addEditItem(id, name);
    }
  }, [name, id, addEditItem]);

  async function fetchPackage() {
    try {
      const res = await api.get(`/packages/${id}`);
      const p = res?.data || res;
      if (p) {
        const destId = typeof p.destination === "object" ? p.destination._id : p.destination;
        setName(p.name || "");
        setDestination(destId || "");
        setCustomDestinationText(p.customDestinationText || "");
        setDescription(p.description || "");
        setShortDescription(p.shortDescription || "");
        setDurationNights(p.duration?.nights != null ? String(p.duration.nights) : "");
        setDurationDays(p.duration?.days != null ? String(p.duration.days) : "");
        setHotelRating(p.hotelRating || "");
        setIsInternational(p.isInternational || false);
        setVisaIncluded(p.visaIncluded || false);

        const predefinedCategories = ["luxury", "honeymoon", "family", "adventure", "group", "budget"];
        if (p.category && predefinedCategories.includes(p.category)) {
          setCategory(p.category);
          setCustomCategory("");
        } else if (p.category) {
          setCategory("custom");
          setCustomCategory(p.category);
        } else {
          setCategory("");
          setCustomCategory("");
        }

        setPrice(p.price ? String(p.price) : "");
        setFlightPrice(p.flightsIncluded && p.flightPrice ? String(p.flightPrice) : "");
        setLandCost(p.landCost ? String(p.landCost) : (p.flightsIncluded && p.flightPrice ? String(Math.max(0, (p.price || 0) - p.flightPrice)) : ""));
        setHotelPrice(p.hotelPrice ? String(p.hotelPrice) : "");
        setActivityPrice(p.activityPrice ? String(p.activityPrice) : "");
        setTransferPrice(p.transferPrice ? String(p.transferPrice) : "");
        setActivityAndTransportPrice(
          p.activityAndTransportPrice
            ? String(p.activityAndTransportPrice)
            : (p.activityPrice || p.transferPrice ? String((p.activityPrice || 0) + (p.transferPrice || 0)) : "")
        );
        setMergeHotelAndActivity(p.mergeHotelAndActivity || false);
        setExtraMealsIncluded(p.extraMealsIncluded || false);
        setExtraMealsCount(p.extraMealsCount != null ? String(p.extraMealsCount) : "");
        setExtraMealsPrice(p.extraMealsPrice != null ? String(p.extraMealsPrice) : "");
        setVisaIncluded(p.visaIncluded || false);
        setVisaPrice(p.visaPrice != null ? String(p.visaPrice) : "");
        setFlightsIncluded(p.flightsIncluded || false);
        setTrainsIncluded(p.trainsIncluded || false);
        setTrainPrice(p.trainPrice != null ? String(p.trainPrice) : "");
        setCruiseIncluded(p.cruiseIncluded || false);
        setCruisePrice(p.cruisePrice != null ? String(p.cruisePrice) : "");
        setHideTrainInfo(p.hideTrainInfo || false);
        setPriceUnit(p.priceUnit || "person");
        setExtraPersonPrice(p.extraPersonPrice ? String(p.extraPersonPrice) : "");
        setGstIncluded(p.gstIncluded !== undefined ? Boolean(p.gstIncluded) : true);
        setGstRate((p.gstRate != null && Number(p.gstRate) > 0) ? String(p.gstRate) : "");
        setGstAmount((p.gstRate != null && Number(p.gstRate) > 0 && p.gstAmount != null) ? String(p.gstAmount) : "");
        setTcsIncluded(p.tcsIncluded !== undefined ? Boolean(p.tcsIncluded) : false);
        setTcsRate((p.tcsRate != null && Number(p.tcsRate) > 0) ? String(p.tcsRate) : "");
        setTcsAmount((p.tcsRate != null && Number(p.tcsRate) > 0 && p.tcsAmount != null) ? String(p.tcsAmount) : "");
        setOriginalPrice(p.originalPrice ? String(p.originalPrice) : "");
        setDiscount(p.discount ? String(p.discount) : "");
        setDiscountType(p.discountType || "percent");
        setBadge(p.badge || "");
        setIsFeatured(p.isFeatured || false);
        setIsActive(p.isActive ?? true);
        setIsCustom(p.isCustom || false);
        setIsGroupTour(p.isGroupTour || false);
        setTravellerCount(p.travellerCount || "");
        setAdultCount(p.adultCount != null ? String(p.adultCount) : "");
        setChildCount(p.childCount != null ? String(p.childCount) : "");
        // Payment config
        const pc = p.paymentConfig;
        if (pc) {
          setPaymentMode(pc.mode || "full");
          setDepositType(pc.depositType || "percent");
          setDepositValue(pc.depositValue != null ? String(pc.depositValue) : "30");
          setDepositLabel(pc.depositLabel || "");
          setBalanceDueDays(pc.balanceDueDays != null ? String(pc.balanceDueDays) : "30");
        }
        setHeroImage(p.heroImage || "");
        setImages(p.images || []);
        setDestinationImages(p.destinationImages || []);
        setStayImages(p.stayImages || []);
        setActivityImages(p.activityImages || []);
        setKeyPoints(p.keyPoints || []);
        setHighlights(p.highlights || []);
        setInclusions(p.inclusions || []);
        setExclusions(p.exclusions || []);
        setKnowBeforeYouGo(p.knowBeforeYouGo || []);
        setThingsToCarry(p.thingsToCarry || []);
        setPaymentPolicy(p.paymentPolicy || []);
        setCancellationPolicy(p.cancellationPolicy || []);
        setFlightCancellationPolicy(p.flightCancellationPolicy || []);
        setItinerary(
          p.itinerary && p.itinerary.length > 0
            ? p.itinerary.map((d: { day?: number; title?: string; description?: string; activities?: (string | DayActivityItem)[]; recommendations?: (string | DayActivityItem)[]; meals?: string[]; accommodation?: string; images?: string[] }, i: number) => ({
                day: d.day || i + 1,
                title: d.title || "",
                description: d.description || "",
                activities: (d.activities || []).map((a: any) =>
                  typeof a === "string" ? { title: a, description: "", image: "", images: [] } : { title: a.title || "", description: a.description || "", image: a.image || (a.images?.[0] || ""), images: a.images || (a.image ? [a.image] : []) }
                ),
                recommendations: (d.recommendations || []).map((a: any) =>
                  typeof a === "string" ? { title: a, description: "", image: "", images: [] } : { title: a.title || "", description: a.description || "", image: a.image || (a.images?.[0] || ""), images: a.images || (a.image ? [a.image] : []) }
                ),
                meals: d.meals || [],
                accommodation: d.accommodation || "",
                images: d.images || [],
              })).sort((a: { day?: number }, b: { day?: number }) => (a.day || 0) - (b.day || 0))
            : [{ day: 1, title: "", description: "", activities: [], recommendations: [], meals: [], accommodation: "", images: [] }]
        );
        setStays(
          p.stays && p.stays.length > 0
            ? p.stays.map((s: any, i: number) => ({
                _key: Date.now() + i + 1000,
                name: s.name || "",
                rating: s.rating || "",
                nights: s.nights || 0,
                roomType: s.roomType || "",
                rooms: s.rooms || 0,
                roomCategories: Array.isArray(s.roomCategories) && s.roomCategories.length > 0
                  ? s.roomCategories.map((rc: any) => ({ roomType: rc.roomType || "", rooms: Number(rc.rooms) || 1 }))
                  : (s.roomType ? [{ roomType: s.roomType, rooms: Number(s.rooms) || 1 }] : []),
                amenities: s.amenities || [],
                checkIn: s.checkIn || "",
                checkOut: s.checkOut || "",
                address: s.address || (s as any).location || (s as any).city || "",
                confirmationNo: s.confirmationNo || "",
                remark: s.remark || s.remarks || "",
                showRemarkToCustomer: s.showRemarkToCustomer ?? false,
                hasOptions: !!s.hasOptions,
                options: Array.isArray(s.options) ? s.options.map((opt: any, oIdx: number) => ({
                  optionId: opt.optionId || `opt_${Date.now()}_${oIdx}`,
                  isDefault: !!opt.isDefault,
                  name: opt.name || "",
                  rating: opt.rating || "",
                  roomType: opt.roomType || "",
                  priceDifference: Number(opt.priceDifference) || 0,
                  remark: opt.remark || "",
                  address: opt.address || "",
                })) : [],
              }))
            : []
        );
        setTransfers(
          p.transfers && p.transfers.length > 0
            ? p.transfers.map((t: { title?: string; description?: string; transferType?: string; vehicleType?: string; from?: string; to?: string; stops?: string[]; legs?: { from?: string; to?: string; stops?: string[]; transferType?: string; vehicleType?: string; mode?: string }[]; day?: number; details?: string[]; images?: string[] }, i: number) => ({
                _key: Date.now() + i + 2000,
                title: t.title || "",
                description: t.description || "",
                transferType: t.transferType || "Shared Transfer",
                vehicleType: t.vehicleType || "",
                from: t.from || "",
                to: t.to || "",
                stops: t.stops || [],
                legs: t.legs && t.legs.length > 0
                  ? t.legs.map((l) => ({ from: l.from || "", to: l.to || "", stops: l.stops || [], transferType: l.transferType || l.mode || t.transferType || "Shared Transfer", vehicleType: l.vehicleType || t.vehicleType || "" }))
                  : (t.from || t.to) ? [{ from: t.from || "", to: t.to || "", stops: t.stops || [], transferType: t.transferType || "Shared Transfer", vehicleType: t.vehicleType || "" }] : [{ from: "", to: "", stops: [], transferType: "Shared Transfer", vehicleType: "" }],
                day: t.day || 0,
                details: t.details || [],
                images: t.images || [],
              }))
            : []
        );
        // Travel dates
        if (p.travelDates) {
          setStartDate(p.travelDates.startDate ? new Date(p.travelDates.startDate).toISOString().split('T')[0] : "");
          setEndDate(p.travelDates.endDate ? new Date(p.travelDates.endDate).toISOString().split('T')[0] : "");
        }
        // Departures
        if (p.departures) {
          setDepartures(p.departures.map((d: any) => ({
            _id: d._id,
            startDate: d.startDate ? new Date(d.startDate).toISOString().split('T')[0] : "",
            endDate: d.endDate ? new Date(d.endDate).toISOString().split('T')[0] : "",
            price: d.price || p.price || 0,
            totalSlots: d.totalSlots || 0,
            bookedSlots: d.bookedSlots || 0,
            status: d.status || "available",
            priceCategory: d.priceCategory || "standard"
          })));
        }
        // Flights
        setFlights(
          p.flights && p.flights.length > 0
            ? p.flights.map((f: any, i: number) => ({ _key: Date.now() + i + 5000, type: (f.type as "flight" | "train") || "flight", day: f.day || 0, date: f.date || "", airline: f.airline || "", flightNumber: f.flightNumber || "", from: f.from || "", to: f.to || "", departure: f.departure || "", arrival: f.arrival || "", pnr: f.pnr || "", class: f.class || "", notes: f.notes || "" }))
            : []
        );
      }
    } catch {
      setError("Failed to load package");
    } finally {
      setFetching(false);
    }
  }

  function addItineraryDay() {
    setItinerary([...itinerary, { day: itinerary.length + 1, title: "", description: "", activities: [], recommendations: [], meals: [], accommodation: "", images: [] }]);
  }

  function removeItineraryDay(index: number) {
    setItinerary(itinerary.filter((_, i) => i !== index).map((d, i) => ({ ...d, day: i + 1 })));
  }

  function updateItinerary(index: number, field: string, value: unknown) {
    setItinerary(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      // Auto-sort by day number whenever the day field changes
      if (field === 'day') {
        return [...updated].sort((a, b) => (Number(a.day) || 0) - (Number(b.day) || 0));
      }
      return updated;
    });
  }
  function moveItineraryDay(index: number, direction: 'up' | 'down') {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === itinerary.length - 1) return;
    const newItinerary = [...itinerary];
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    [newItinerary[index], newItinerary[swapIndex]] = [newItinerary[swapIndex], newItinerary[index]];
    setItinerary(newItinerary.map((d, i) => ({ ...d, day: i + 1 })));
  }

  // Auto-generate itinerary and transfer day blocks to match durationDays when switching to Trip Details tab
  function handleTabChange(tabId: string) {
    setActiveTab(tabId);
    if (tabId === "tripdetails") {
      const days = parseInt(durationDays, 10);
      if (days > 0) {
        if (itinerary.length !== days) {
          if (days > itinerary.length) {
            const extras = Array.from({ length: days - itinerary.length }, (_, i) => ({
              day: itinerary.length + i + 1, title: "", description: "",
              activities: [], recommendations: [], meals: [], accommodation: "", images: [],
            }));
            setItinerary((prev) => [...prev, ...extras]);
          } else {
            // Check if any of the days being removed contain content
            const extraDays = itinerary.slice(days);
            const hasContent = extraDays.some(d => d.title || d.description || (d.images && d.images.length > 0) || (d.activities && d.activities.length > 0));
            if (hasContent) {
              if (!confirm(`Reducing from ${itinerary.length} to ${days} days will remove ${itinerary.length - days} day(s) that contain content (including images). Continue?`)) return;
            }
            setItinerary((prev) => prev.slice(0, days).map((d, i) => ({ ...d, day: i + 1 })));
          }
        }
        if (transfers.length !== days) {
          if (days > transfers.length) {
            const extraTransfers = Array.from({ length: days - transfers.length }, (_, i) => ({
              _key: Date.now() + i, title: "", description: "", transferType: "Shared Transfer", vehicleType: "", 
              from: "", to: "", stops: [], legs: [{ from: "", to: "", stops: [], transferType: "Shared Transfer", vehicleType: "" }], 
              day: transfers.length + i + 1, details: [], images: []
            }));
            setTransfers((prev) => [...prev, ...extraTransfers]);
          } else {
            const extraTransfers = transfers.slice(days);
            const hasTransferContent = extraTransfers.some(t => t.title || t.description || (t.images && t.images.length > 0));
            if (hasTransferContent) {
              if (!confirm(`Reducing transfers from ${transfers.length} to ${days} will remove transfer(s) that contain content. Continue?`)) return;
            }
            setTransfers((prev) => prev.slice(0, days).map((t, i) => ({ ...t, day: i + 1 })));
          }
        }
      }
    }
  }

  // Stays helpers
  function addStay() {
    setStays([...stays, { _key: Date.now(), name: "", rating: "", nights: 0, roomType: "", rooms: 0, amenities: [], checkIn: "", checkOut: "", address: "", confirmationNo: "", remark: "", showRemarkToCustomer: false }]);
  }
  function removeStay(index: number) {
    setStays(stays.filter((_, i) => i !== index));
  }
  function updateStay(index: number, fieldOrUpdates: string | Record<string, unknown>, value?: unknown) {
    setStays(prev => {
      const updated = [...prev];
      if (typeof fieldOrUpdates === "string") {
        updated[index] = { ...updated[index], [fieldOrUpdates]: value };
      } else {
        updated[index] = { ...updated[index], ...fieldOrUpdates };
      }
      
      const stay = updated[index];
      const isDateRelated = typeof fieldOrUpdates === "string"
        ? (fieldOrUpdates === "checkIn" || fieldOrUpdates === "nights")
        : ("checkIn" in fieldOrUpdates || "nights" in fieldOrUpdates);

      if (stay && isDateRelated) {
        if (stay.checkIn && stay.nights && !isNaN(Number(stay.nights))) {
          const checkInDate = new Date(stay.checkIn);
          if (!isNaN(checkInDate.getTime())) {
            checkInDate.setDate(checkInDate.getDate() + Number(stay.nights));
            stay.checkOut = checkInDate.toISOString().split("T")[0];
          }
        }
      }
      
      return updated;
    });
  }
  function moveStay(index: number, direction: 'up' | 'down') {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === stays.length - 1) return;
    const newStays = [...stays];
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    [newStays[index], newStays[swapIndex]] = [newStays[swapIndex], newStays[index]];
    setStays(newStays);
  }

  function toggleStayOptions(stayIndex: number) {
    const updated = [...stays];
    const stay = updated[stayIndex];
    stay.hasOptions = !stay.hasOptions;
    if (stay.hasOptions && (!stay.options || stay.options.length === 0)) {
      stay.options = [
        {
          optionId: `opt_${Date.now()}_1`,
          isDefault: true,
          name: stay.name || "Standard Hotel",
          rating: stay.rating || "3-Star",
          roomType: stay.roomType || "Standard Room",
          priceDifference: 0,
          address: stay.address || "",
          remark: stay.remark || "",
        },
        {
          optionId: `opt_${Date.now()}_2`,
          isDefault: false,
          name: "",
          rating: "4-Star",
          roomType: "Deluxe Room",
          priceDifference: 2500,
          address: stay.address || "",
          remark: "",
        }
      ];
    }
    setStays(updated);
  }

  function addStayOption(stayIndex: number) {
    const updated = [...stays];
    const stay = updated[stayIndex];
    if (!stay.options) stay.options = [];
    stay.options.push({
      optionId: `opt_${Date.now()}_${stay.options.length + 1}`,
      isDefault: stay.options.length === 0,
      name: "",
      rating: "4-Star",
      roomType: "",
      priceDifference: 0,
      address: stay.address || "",
      remark: "",
    });
    setStays(updated);
  }

  function removeStayOption(stayIndex: number, optionIndex: number) {
    const updated = [...stays];
    const stay = updated[stayIndex];
    if (stay.options) {
      stay.options = stay.options.filter((_, idx) => idx !== optionIndex);
      if (stay.options.length > 0 && !stay.options.some(o => o.isDefault)) {
        stay.options[0].isDefault = true;
      }
    }
    setStays(updated);
  }

  function updateStayOption(stayIndex: number, optionIndex: number, field: keyof StayOption, value: any) {
    const updated = [...stays];
    const stay = updated[stayIndex];
    if (stay.options && stay.options[optionIndex]) {
      if (field === 'isDefault' && value === true) {
        stay.options.forEach((opt, idx) => {
          opt.isDefault = idx === optionIndex;
          if (idx === optionIndex) {
            opt.priceDifference = 0;
          }
        });
      } else {
        stay.options[optionIndex] = { ...stay.options[optionIndex], [field]: value };
      }
      setStays(updated);
    }
  }

  // Transfers helpers
  function addTransfer() {
    setTransfers([...transfers, { _key: Date.now(), title: "", description: "", transferType: "Shared Transfer", vehicleType: "", from: "", to: "", stops: [], legs: [{ from: "", to: "", stops: [], transferType: "Shared Transfer", vehicleType: "" }], day: 0, details: [], images: [] }]);
  }
  function removeTransfer(index: number) {
    setTransfers(transfers.filter((_, i) => i !== index));
  }
  function updateTransfer(index: number, field: string, value: unknown) {
    const updated = [...transfers];
    updated[index] = { ...updated[index], [field]: value };
    setTransfers(updated);
  }
  function moveTransfer(index: number, direction: 'up' | 'down') {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === transfers.length - 1) return;
    const newTransfers = [...transfers];
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    [newTransfers[index], newTransfers[swapIndex]] = [newTransfers[swapIndex], newTransfers[index]];
    setTransfers(newTransfers);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    if (!isGroupTour && Number(price) > 0 && totalItemizedCost > Number(price)) {
      setError(`Total itemized price (₹${totalItemizedCost.toLocaleString("en-IN")}) exceeds the Total Package Price (₹${Number(price).toLocaleString("en-IN")}). Total itemized prices must not exceed the package cost.`);
      setLoading(false);
      return;
    }

    try {
      const payload = {
        name,
        destination: destination || undefined,
        customDestinationText: (!destination && customDestinationText) ? customDestinationText.trim() : undefined,
        description,
        shortDescription,
        heroImage: heroImage || undefined,
        images,
        destinationImages,
        stayImages,
        activityImages,
        duration: { nights: Number(durationNights) || 0, days: Number(durationDays) || 0 },
        hotelRating: hotelRating || undefined,
        category: category === "custom" ? (customCategory || undefined) : (category || undefined),
        isCustom: false,
        showOnDestination: true,
        isInternational,
        visaIncluded,
        price: Number(price) || 0,
        flightPrice: (flightsIncluded && flightPrice && Number(flightPrice) > 0) ? Number(flightPrice) : null,
        landCost: landCost ? Number(landCost) : null,
        hotelPrice: hotelPrice ? Number(hotelPrice) : null,
        activityPrice: null,
        transferPrice: null,
        activityAndTransportPrice: activityAndTransportPrice ? Number(activityAndTransportPrice) : null,
        mergeHotelAndActivity: Boolean(mergeHotelAndActivity),
        extraMealsIncluded: isInternational ? extraMealsIncluded : false,
        extraMealsCount: (isInternational && extraMealsIncluded && extraMealsCount) ? Number(extraMealsCount) : null,
        extraMealsPrice: (isInternational && extraMealsIncluded && extraMealsPrice) ? Number(extraMealsPrice) : null,
        visaPrice: (visaIncluded && visaPrice) ? Number(visaPrice) : null,
        trainPrice: (trainsIncluded && trainPrice) ? Number(trainPrice) : null,
        cruiseIncluded,
        cruisePrice: (cruiseIncluded && cruisePrice) ? Number(cruisePrice) : null,
        originalPrice: originalPrice ? Number(originalPrice) : null,
        discount: discount ? Number(discount) : null,
        discountType,
        badge: badge || undefined,
        isFeatured,
        isActive,
        isGroupTour,
        flightsIncluded,
        trainsIncluded,
        hideTrainInfo,
        travellerCount: travellerCount || undefined,
        adultCount: adultCount ? Number(adultCount) : undefined,
        childCount: childCount ? Number(childCount) : undefined,
        priceUnit,
        extraPersonPrice: extraPersonPrice ? Number(extraPersonPrice) : 0,
        gstIncluded,
        gstRate: (gstIncluded && currentGstRateNum > 0) ? currentGstRateNum : 0,
        gstAmount: (gstIncluded && currentGstRateNum > 0 && effectiveGstAmountNum > 0) ? Number(effectiveGstAmountNum.toFixed(2)) : undefined,
        tcsIncluded: isInternational ? tcsIncluded : false,
        tcsRate: (isInternational && tcsIncluded && currentTcsRateNum > 0) ? currentTcsRateNum : 0,
        tcsAmount: (isInternational && tcsIncluded && currentTcsRateNum > 0 && effectiveTcsAmountNum > 0) ? Number(effectiveTcsAmountNum.toFixed(2)) : undefined,
        paymentConfig: {
          mode: paymentMode,
          depositType,
          depositValue: Number(depositValue) || 30,
          depositLabel: depositLabel.trim() || undefined,
          balanceDueDays: Number(balanceDueDays) || 30,
        },
        highlights,
        keyPoints,
        inclusions,
        exclusions,
        knowBeforeYouGo,
        thingsToCarry,
        paymentPolicy,
        cancellationPolicy,
        flightCancellationPolicy,
        itinerary: itinerary.filter((d) => d.title || d.description || (d.images && d.images.length > 0) || (d.activities && d.activities.length > 0) || (d.recommendations && d.recommendations.length > 0)).map((d) => ({
          day: d.day,
          title: d.title,
          description: d.description,
          activities: (d.activities || []).map((a: any) => {
            if (typeof a === "string") return a;
            return {
              title: a.title || "",
              description: a.description || undefined,
              image: a.image || (a.images && a.images[0]) || "",
              images: a.images && a.images.length > 0 ? a.images : (a.image ? [a.image] : []),
            };
          }),
          recommendations: (d.recommendations || []).map((a: any) => {
            if (typeof a === "string") return { title: a, image: "", images: [] };
            return {
              title: a.title || "",
              image: a.image || (a.images && a.images[0]) || "",
              images: a.images && a.images.length > 0 ? a.images : (a.image ? [a.image] : []),
            };
          }).filter((a: any) => a.title),
          meals: d.meals,
          accommodation: d.accommodation,
          images: d.images,
        })),
        stays: stays.filter((s) => s.name || (s.hasOptions && s.options && s.options.length > 0)).map((s) => {
          const roomCats = Array.isArray(s.roomCategories) && s.roomCategories.length > 0
            ? s.roomCategories.filter((rc: any) => rc.roomType?.trim()).map((rc: any) => ({ roomType: rc.roomType.trim(), rooms: Number(rc.rooms) || 1 }))
            : (s.roomType ? [{ roomType: s.roomType.trim(), rooms: Number(s.rooms) || 1 }] : []);
          const primaryRoomType = (roomCats[0]?.roomType) || s.roomType?.trim() || (s.options && s.options.find(o => o.isDefault)?.roomType) || (s.options && s.options[0]?.roomType) || "";
          const totalRooms = (roomCats.length > 0 ? roomCats.reduce((sum: number, rc: any) => sum + (Number(rc.rooms) || 0), 0) : Number(s.rooms)) || 0;
          return {
            name: s.name || (s.options && s.options.find(o => o.isDefault)?.name) || (s.options && s.options[0]?.name) || "",
            rating: s.rating || (s.options && s.options.find(o => o.isDefault)?.rating) || (s.options && s.options[0]?.rating) || "",
            nights: Number(s.nights) || 0,
            roomType: primaryRoomType,
            rooms: totalRooms,
            roomCategories: roomCats.length > 0 ? roomCats : (primaryRoomType ? [{ roomType: primaryRoomType, rooms: totalRooms || 1 }] : []),
            amenities: s.amenities,
            checkIn: s.checkIn || undefined,
            checkOut: s.checkOut || undefined,
            address: s.address || undefined,
            confirmationNo: s.confirmationNo || undefined,
            remark: s.remark?.trim() || undefined,
            showRemarkToCustomer: !!s.showRemarkToCustomer,
            hasOptions: !!s.hasOptions,
            options: s.hasOptions && s.options ? s.options.map(opt => ({
              optionId: opt.optionId,
              isDefault: !!opt.isDefault,
              name: opt.name,
              rating: opt.rating || undefined,
              roomType: opt.roomType || undefined,
              priceDifference: Number(opt.priceDifference) || 0,
              remark: opt.remark?.trim() || undefined,
              address: opt.address?.trim() || undefined,
            })) : [],
          };
        }),
        transfers: transfers.filter((t) => t.title || t.legs.some(l => l.from || l.to)).map((t) => ({
          title: t.title,
          description: t.description,
          transferType: t.legs[0]?.transferType || t.transferType || undefined,
          vehicleType: t.legs[0]?.vehicleType || t.vehicleType || undefined,
          from: t.legs[0]?.from || t.from || undefined,
          to: t.legs[t.legs.length - 1]?.to || t.to || undefined,
          stops: t.stops,
          legs: t.legs.filter(l => l.from || l.to).map(l => ({
            from: l.from,
            to: l.to,
            stops: l.stops.length > 0 ? l.stops : undefined,
            transferType: l.transferType || undefined,
            vehicleType: l.vehicleType || undefined,
          })),
          day: t.day || undefined,
          details: t.details,
          images: t.images,
        })),
        travelDates: (startDate || endDate) ? { startDate: startDate || undefined, endDate: endDate || undefined } : undefined,
        departures: isGroupTour ? departures.filter((d) => d.startDate && d.endDate).map((d) => ({
          _id: d._id,
          startDate: d.startDate,
          endDate: d.endDate,
          price: Number(d.price) || 0,
          totalSlots: Number(d.totalSlots) || 0,
          priceCategory: d.priceCategory,
          status: d.status
        })) : undefined,
        flights: flights.filter((f) => f.airline || f.flightNumber || f.from || f.to || f.pnr).map((f) => ({
          type: f.type || "flight",
          day: f.day || undefined,
          date: f.date?.trim() || undefined,
          airline: f.airline,
          flightNumber: f.flightNumber,
          from: f.from,
          to: f.to,
          departure: f.departure?.trim() || undefined,
          arrival: f.arrival?.trim() || undefined,
          pnr: f.pnr || undefined,
          class: f.class || undefined,
          notes: f.notes || undefined,
        })),
      };

      const res = await api.put(`/packages/${id}`, payload);
      if (res?.status === "success" || res?.data?.status === "success") {
        const responseData = res.data || res;
        if (responseData.approvalRequired) {
          setSuccess(responseData.message || "Update submitted for admin approval!");
        } else {
          setSuccess("Package updated successfully!");
        }
        setTimeout(() => router.back(), 2000);
      } else {
        setError(res?.message || "Failed to update package");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update package";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  const tabs = [
    { id: "basic", label: "Basic Info" },
    { id: "media", label: "Media" },
    { id: "tripdetails", label: "Trip Details" },
    { id: "content", label: "Inclusions & More" },
    { id: "policies", label: "Policies" },
  ];

  if (fetching) {
    return (
      <RoleGuard permission="packages.edit">
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-3 border-cyan-600 border-t-transparent rounded-full animate-spin" />
        </div>
      </RoleGuard>
    );
  }

  return (
    <RoleGuard permission="packages.edit">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <button type="button" onClick={() => router.back()} className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-800">Edit Package</h1>
            <p className="text-sm text-slate-500">Update package details</p>
          </div>
        </div>

        {error && <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">{error}</div>}
        {success && <div className="px-4 py-3 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-700">{success}</div>}

        {/* Tabs */}
        <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
          {tabs.map((tab) => (
            <button key={tab.id} type="button" onClick={() => handleTabChange(tab.id)} className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === tab.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">

          {/* === BASIC INFO === */}
          {activeTab === "basic" && (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Package Name *</label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} required className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Destination
                  <span className="ml-2 text-xs font-normal text-slate-400">(optional — package won&apos;t appear on any destination page if left blank)</span>
                </label>
                <select value={destination} onChange={(e) => { setDestination(e.target.value); if(e.target.value) setCustomDestinationText(""); }} className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500 mb-3">
                  <option value="">No specific destination (Custom)</option>
                  {destinations.map((d) => (<option key={d._id} value={d._id}>{d.name}</option>))}
                </select>
                {!destination && (
                  <input type="text" value={customDestinationText} onChange={(e) => setCustomDestinationText(e.target.value)} placeholder="Type custom destination name (optional)..." className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Short Description</label>
                <input type="text" value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-medium text-slate-700">Full Description</label>
                  <TextTemplateControls label="Description" category="description" text={description} onChange={setDescription} />
                </div>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} className="w-full mt-2 px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500 resize-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Nights *</label>
                  <input type="number" value={durationNights} onChange={(e) => setDurationNights(e.target.value)} required className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Days *</label>
                  <input type="number" value={durationDays} onChange={(e) => handleDurationDaysChange(e.target.value)} required className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                </div>
              </div>
              {isCustom && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Travel Start Date</label>
                  <input type="date" value={startDate} onChange={(e) => handleStartDateChange(e.target.value)} className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Travel End Date</label>
                  <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                </div>
              </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Hotel Rating</label>
                  <input type="text" value={hotelRating} onChange={(e) => setHotelRating(e.target.value)} className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Category</label>
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500 mb-2">
                    <option value="">Select</option>
                    <option value="luxury">Luxury</option>
                    <option value="honeymoon">Honeymoon</option>
                    <option value="family">Family</option>
                    <option value="adventure">Adventure</option>
                    <option value="group">Group</option>
                    <option value="budget">Budget</option>
                    <option value="custom">Custom</option>
                  </select>
                  {category === "custom" && (
                    <input type="text" value={customCategory} onChange={(e) => setCustomCategory(e.target.value)} placeholder="Type custom category..." className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                  )}
                </div>
              </div>
              <div className="grid grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Price (₹) {isGroupTour ? "" : "*"}
                  </label>
                  <input type="number" value={isGroupTour ? "" : price} onChange={(e) => handlePriceChange(e.target.value)} required={!isGroupTour} disabled={isGroupTour} className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed" placeholder={isGroupTour ? "Locked (Uses Slot Price)" : "65000"} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Unit</label>
                  <select value={priceUnit} onChange={(e) => setPriceUnit(e.target.value)} className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500">
                    <option value="person">Per Person</option>
                    <option value="group">Total Group</option>
                    <option value="couple">Per Couple</option>
                    <option value="family">Per Family</option>
                  </select>
                </div>
                {(priceUnit === "group" || priceUnit === "family") && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Extra Pax Price (₹)</label>
                    <input type="number" value={extraPersonPrice} onChange={(e) => setExtraPersonPrice(e.target.value)} className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" placeholder="e.g. 15000" />
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Original Price</label>
                  <input type="number" value={isGroupTour ? "" : originalPrice} onChange={(e) => handleOriginalPriceChange(e.target.value)} disabled={isGroupTour} className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed" placeholder={isGroupTour ? "Locked" : "85000"} />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-sm font-medium text-slate-700">Discount</label>
                    <div className="flex bg-slate-100 rounded-md p-0.5">
                      <button type="button" onClick={() => handleDiscountTypeChange("percent")} className={`px-2 py-0.5 text-[10px] font-bold rounded-sm transition-colors ${discountType === "percent" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>%</button>
                      <button type="button" onClick={() => handleDiscountTypeChange("amount")} className={`px-2 py-0.5 text-[10px] font-bold rounded-sm transition-colors ${discountType === "amount" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>₹</button>
                    </div>
                  </div>
                  <input type="number" value={discount} onChange={(e) => handleDiscountChange(e.target.value)} className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" placeholder={discountType === "percent" ? "20" : "5000"} />
                </div>
              </div>
              <BadgeSelect value={badge} onChange={setBadge} />
              <div className="flex flex-wrap items-center gap-6 mt-4 p-4 bg-slate-50 border border-slate-100 rounded-xl">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} className="w-4 h-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500" />
                  <span className="text-sm text-slate-700">Featured on homepage</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="w-4 h-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500" />
                  <span className="text-sm text-slate-700">Active</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={isGroupTour} onChange={(e) => setIsGroupTour(e.target.checked)} className="w-4 h-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500" />
                  <span className="text-sm text-slate-700">Is Group Tour</span>
                  {isGroupTour && <span className="text-xs text-cyan-600 font-semibold ml-1.5 bg-cyan-50 px-2 py-0.5 rounded-full border border-cyan-200">Departures &amp; Slots active below &darr;</span>}
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={flightsIncluded} onChange={(e) => { setFlightsIncluded(e.target.checked); if (!e.target.checked) setFlightPrice(""); }} className="w-4 h-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500" />
                  <span className="text-sm text-slate-700">Flights Included</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={trainsIncluded} onChange={(e) => setTrainsIncluded(e.target.checked)} className="w-4 h-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500" />
                  <span className="text-sm text-slate-700">Trains Included</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={hideTrainInfo} onChange={(e) => setHideTrainInfo(e.target.checked)} className="w-4 h-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500" />
                  <span className="text-sm text-slate-700">Hide Train Info in PDF</span>
                  {hideTrainInfo && <span className="text-xs text-amber-700 font-semibold ml-1 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">Trains excluded from PDF</span>}
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={isInternational} onChange={(e) => {
                    setIsInternational(e.target.checked);
                    if (!e.target.checked) setVisaIncluded(false);
                    if (e.target.checked) setHideTrainInfo(true);
                  }} className="w-4 h-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500" />
                  <span className="text-sm text-slate-700">International Package (Requires Passport & PAN)</span>
                </label>
                {isInternational && (
                  <label className="flex items-center gap-2 cursor-pointer col-span-full bg-amber-50 p-3 rounded-lg border border-amber-100 mt-2">
                    <input type="checkbox" checked={visaIncluded} onChange={(e) => setVisaIncluded(e.target.checked)} className="w-4 h-4 rounded border-amber-300 text-amber-600 focus:ring-amber-500" />
                    <div>
                      <span className="text-sm font-semibold text-amber-900 block">Visa Included</span>
                      <span className="text-xs text-amber-700">Is the Visa cost included in this package?</span>
                    </div>
                  </label>
                )}
              </div>

              {/* Cost Bifurcation & Itemized Pricing for PDF */}
              <div className="p-5 bg-gradient-to-br from-sky-50/90 to-cyan-50/50 border border-sky-200 rounded-xl space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-100 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sky-900 font-bold text-sm">📊 Price Quote & Cost Bifurcation</span>
                    <span className="text-xs text-sky-700 bg-sky-100 border border-sky-200 px-2 py-0.5 rounded-full font-medium">Reflected in PDF Summary Table</span>
                  </div>
                  <span className="text-xs text-slate-500 font-medium">Unit: Per {priceUnit}</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Tick checkboxes to display optional items in the PDF price breakdown table. If a price is entered, the exact amount is displayed; otherwise it displays as <span className="font-semibold text-sky-800">&quot;Included in Package&quot;</span>. The package cost remains whatever you set; itemized prices must not exceed the total package price.
                </p>

                {/* Live Allocation Summary & Exceeded Warning */}
                <div className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs transition-colors ${
                  isItemizedCostExceeded 
                    ? "bg-red-50/90 border-red-300 text-red-900" 
                    : "bg-white/80 border-sky-200 text-slate-700"
                }`}>
                  <div className="flex items-center gap-2">
                    {isItemizedCostExceeded ? (
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                    ) : (
                      <span className="w-2 h-2 rounded-full bg-cyan-600 shrink-0" />
                    )}
                    <div>
                      <span className="font-semibold">
                        {isItemizedCostExceeded ? "Itemized Cost Exceeds Total Package Price!" : "Itemized Cost Summary:"}
                      </span>{" "}
                      <span>
                        Total Items: <strong className={isItemizedCostExceeded ? "text-red-700 font-bold" : "text-slate-900 font-bold"}>₹{totalItemizedCost.toLocaleString("en-IN")}</strong>
                        {" "}of{" "}
                        Package Price: <strong className="text-slate-900 font-bold">{totalPackagePriceVal > 0 ? `₹${totalPackagePriceVal.toLocaleString("en-IN")}` : "Not set"}</strong>
                      </span>
                      {isItemizedCostExceeded && (
                        <p className="text-[11px] text-red-600 mt-0.5">
                          Exceeded by ₹{(totalItemizedCost - totalPackagePriceVal).toLocaleString("en-IN")}. Component prices must not exceed the total package price.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!isItemizedCostExceeded && totalPackagePriceVal > 0 && (
                      <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                        totalItemizedCost === totalPackagePriceVal 
                          ? "bg-emerald-100 text-emerald-800 border border-emerald-200" 
                          : "bg-sky-50 text-sky-800 border border-sky-200"
                      }`}>
                        {totalItemizedCost === totalPackagePriceVal 
                          ? "✓ 100% Allocated" 
                          : `Remaining: ₹${(totalPackagePriceVal - totalItemizedCost).toLocaleString("en-IN")}`}
                      </span>
                    )}
                    {totalItemizedCost > 0 && totalItemizedCost !== totalPackagePriceVal && (
                      <button
                        type="button"
                        onClick={() => handlePriceChange(String(totalItemizedCost))}
                        className="px-2.5 py-1 bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-lg text-[11px] font-semibold transition-colors shadow-xs"
                        title="Set package price to match sum of items"
                      >
                        Set Price to ₹{totalItemizedCost.toLocaleString("en-IN")}
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-3">
                  {/* Merge Hotels & Activities Toggle */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-white border border-sky-200 shadow-xs">
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        id="mergeHotelAndActivity"
                        checked={mergeHotelAndActivity}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setMergeHotelAndActivity(checked);
                          if (checked) {
                            const combined = (parseFloat(hotelPrice) || 0) + (parseFloat(activityAndTransportPrice) || 0);
                            if (combined > 0) {
                              setHotelPrice(String(combined));
                              setActivityAndTransportPrice("");
                            }
                          }
                        }}
                        className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                      />
                      <label htmlFor="mergeHotelAndActivity" className="cursor-pointer select-none">
                        <span className="text-xs font-bold text-slate-800">
                          Merge Hotels &amp; Activities into 1 column / row on PDF
                        </span>
                        <span className="block text-[11px] text-slate-500">
                          {mergeHotelAndActivity
                            ? "Hotels, Sightseeing & Ground Transport combined into 1 item in PDF cost table."
                            : "Unchecked — Hotels and Activities shown as 2 separate rows in PDF cost table."}
                        </span>
                      </label>
                    </div>
                    {mergeHotelAndActivity && (
                      <span className="text-[10px] bg-sky-100 text-sky-800 font-bold px-2 py-0.5 rounded-full border border-sky-200">
                        Combined in 1 Row
                      </span>
                    )}
                  </div>

                  {mergeHotelAndActivity ? (
                    /* Combined Hotel & Activity Cost */
                    <div className="bg-white p-3.5 rounded-xl border-2 border-sky-300 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-sky-600 text-white text-xs font-bold flex items-center justify-center">1</span>
                          <span className="text-xs font-bold text-slate-800">Hotels, Activities &amp; Ground Transport Cost</span>
                          <span className="text-[11px] text-sky-700 bg-sky-50 px-2 py-0.5 rounded font-semibold border border-sky-100">(Combined Expense)</span>
                        </div>
                        <p className="text-[11px] text-slate-500 ml-7 mt-0.5">Combined expense for hotels, accommodations, activities, and transport. Leave blank to display &quot;Included in Package&quot;</p>
                      </div>
                      <div className="w-full sm:w-48">
                        <div className="relative">
                          <span className="absolute left-3 top-2 text-xs font-semibold text-slate-400">₹</span>
                          <input
                            type="number"
                            value={hotelPrice}
                            onChange={(e) => handleHotelPriceChange(e.target.value)}
                            placeholder="Included in package"
                            className="w-full pl-7 pr-3 py-1.5 border border-sky-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 font-semibold"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* 1. Hotel */}
                      <div className="bg-white p-3.5 rounded-xl border border-sky-100 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-800 text-xs font-bold flex items-center justify-center">1</span>
                            <span className="text-xs font-bold text-slate-800">Hotels &amp; Accommodations</span>
                            <span className="text-[11px] text-slate-400 font-normal">(Included in package)</span>
                          </div>
                          <p className="text-[11px] text-slate-500 ml-7 mt-0.5">Leave blank to display &quot;Included in Package&quot;</p>
                        </div>
                        <div className="w-full sm:w-48">
                          <div className="relative">
                            <span className="absolute left-3 top-2 text-xs font-semibold text-slate-400">₹</span>
                            <input
                              type="number"
                              value={hotelPrice}
                              onChange={(e) => handleHotelPriceChange(e.target.value)}
                              placeholder="Included in package"
                              className="w-full pl-7 pr-3 py-1.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                            />
                          </div>
                        </div>
                      </div>

                      {/* 2. Activity and transportation cost in one */}
                      <div className="bg-white p-3.5 rounded-xl border border-sky-100 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-800 text-xs font-bold flex items-center justify-center">2</span>
                            <span className="text-xs font-bold text-slate-800">Activity and Transportation Cost</span>
                            <span className="text-[11px] text-slate-400 font-normal">(Combined Activities, Sightseeing &amp; Ground Transport)</span>
                          </div>
                          <p className="text-[11px] text-slate-500 ml-7 mt-0.5">Leave blank to display &quot;Included in Package&quot;</p>
                        </div>
                        <div className="w-full sm:w-48">
                          <div className="relative">
                            <span className="absolute left-3 top-2 text-xs font-semibold text-slate-400">₹</span>
                            <input
                              type="number"
                              value={activityAndTransportPrice}
                              onChange={(e) => handleActivityAndTransportPriceChange(e.target.value)}
                              placeholder="Included in package"
                              className="w-full pl-7 pr-3 py-1.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                            />
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {/* 3. Extra add on meals (Only for international packages) */}
                  {isInternational && (
                    <div className={`p-3.5 rounded-xl border transition-all ${extraMealsIncluded ? "bg-white border-amber-200 shadow-xs" : "bg-slate-50/70 border-slate-200 opacity-80"}`}>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex-1">
                          <label className="flex items-center gap-2 cursor-pointer select-none">
                            <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold flex items-center justify-center">3</span>
                            <input
                              type="checkbox"
                              checked={extraMealsIncluded}
                              onChange={(e) => setExtraMealsIncluded(e.target.checked)}
                              className="w-4 h-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                            />
                            <span className="text-xs font-bold text-slate-800">Extra Add-on Meals</span>
                            <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-semibold uppercase">International Only</span>
                          </label>
                          <p className="text-[11px] text-slate-500 ml-7 mt-0.5">
                            {extraMealsIncluded ? "Displayed in PDF table. Enter quantity and optional cost." : "Unchecked — excluded from PDF cost table."}
                          </p>
                        </div>
                        {extraMealsIncluded && (
                          <div className="flex items-center gap-2 w-full sm:w-auto">
                            <div className="w-24">
                              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">No. of Meals</label>
                              <input
                                type="number"
                                value={extraMealsCount}
                                onChange={(e) => setExtraMealsCount(e.target.value)}
                                placeholder="Qty (e.g. 5)"
                                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                              />
                            </div>
                            <div className="w-36">
                              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Total Cost (₹)</label>
                              <div className="relative">
                                <span className="absolute left-2.5 top-1.5 text-xs font-semibold text-slate-400">₹</span>
                                <input
                                  type="number"
                                  value={extraMealsPrice}
                                  onChange={(e) => handleExtraMealsPriceChange(e.target.value)}
                                  placeholder="Included"
                                  className="w-full pl-6 pr-2.5 py-1.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* 4. VISA */}
                  <div className={`p-3.5 rounded-xl border transition-all ${visaIncluded ? "bg-white border-sky-200 shadow-xs" : "bg-slate-50/70 border-slate-200 opacity-80"}`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex-1">
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-800 text-xs font-bold flex items-center justify-center">4</span>
                          <input
                            type="checkbox"
                            checked={visaIncluded}
                            onChange={(e) => setVisaIncluded(e.target.checked)}
                            className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                          />
                          <span className="text-xs font-bold text-slate-800">VISA Assistance &amp; Processing</span>
                        </label>
                        <p className="text-[11px] text-slate-500 ml-7 mt-0.5">
                          {visaIncluded ? "Displayed in PDF table. Blank = \"Included in Package\"." : "Unchecked — excluded from PDF cost table."}
                        </p>
                      </div>
                      {visaIncluded && (
                        <div className="w-full sm:w-48">
                          <div className="relative">
                            <span className="absolute left-3 top-2 text-xs font-semibold text-slate-400">₹</span>
                            <input
                              type="number"
                              value={visaPrice}
                              onChange={(e) => handleVisaPriceChange(e.target.value)}
                              placeholder="Included in package"
                              className="w-full pl-7 pr-3 py-1.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 5. Flight Cost */}
                  <div className={`p-3.5 rounded-xl border transition-all ${flightsIncluded ? "bg-white border-sky-200 shadow-xs" : "bg-slate-50/70 border-slate-200 opacity-80"}`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex-1">
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-800 text-xs font-bold flex items-center justify-center">5</span>
                          <input
                            type="checkbox"
                            checked={flightsIncluded}
                            onChange={(e) => {
                              setFlightsIncluded(e.target.checked);
                              if (!e.target.checked) setFlightPrice("");
                            }}
                            className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                          />
                          <span className="text-xs font-bold text-slate-800">Flight Cost (Airfare)</span>
                        </label>
                        <p className="text-[11px] text-slate-500 ml-7 mt-0.5">
                          {flightsIncluded ? "Displayed in PDF table. Blank = \"Included in Package\"." : "Unchecked — excluded from PDF cost table."}
                        </p>
                      </div>
                      {flightsIncluded && (
                        <div className="w-full sm:w-48">
                          <div className="relative">
                            <span className="absolute left-3 top-2 text-xs font-semibold text-slate-400">₹</span>
                            <input
                              type="number"
                              value={flightPrice}
                              onChange={(e) => handleFlightPriceChange(e.target.value)}
                              placeholder="Included in package"
                              className="w-full pl-7 pr-3 py-1.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 6. Train Cost */}
                  <div className={`p-3.5 rounded-xl border transition-all ${trainsIncluded ? "bg-white border-sky-200 shadow-xs" : "bg-slate-50/70 border-slate-200 opacity-80"}`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex-1">
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-800 text-xs font-bold flex items-center justify-center">6</span>
                          <input
                            type="checkbox"
                            checked={trainsIncluded}
                            onChange={(e) => setTrainsIncluded(e.target.checked)}
                            className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                          />
                          <span className="text-xs font-bold text-slate-800">Train Cost</span>
                        </label>
                        <p className="text-[11px] text-slate-500 ml-7 mt-0.5">
                          {trainsIncluded ? "Displayed in PDF table. Blank = \"Included in Package\"." : "Unchecked — excluded from PDF cost table."}
                        </p>
                      </div>
                      {trainsIncluded && (
                        <div className="w-full sm:w-48">
                          <div className="relative">
                            <span className="absolute left-3 top-2 text-xs font-semibold text-slate-400">₹</span>
                            <input
                              type="number"
                              value={trainPrice}
                              onChange={(e) => handleTrainPriceChange(e.target.value)}
                              placeholder="Included in package"
                              className="w-full pl-7 pr-3 py-1.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 7. Cruise/ Ferry Cost */}
                  <div className={`p-3.5 rounded-xl border transition-all ${cruiseIncluded ? "bg-white border-sky-200 shadow-xs" : "bg-slate-50/70 border-slate-200 opacity-80"}`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex-1">
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-800 text-xs font-bold flex items-center justify-center">7</span>
                          <input
                            type="checkbox"
                            checked={cruiseIncluded}
                            onChange={(e) => setCruiseIncluded(e.target.checked)}
                            className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                          />
                          <span className="text-xs font-bold text-slate-800">Cruise / Ferry Cost</span>
                        </label>
                        <p className="text-[11px] text-slate-500 ml-7 mt-0.5">
                          {cruiseIncluded ? "Displayed in PDF table. Blank = \"Included in Package\"." : "Unchecked — excluded from PDF cost table."}
                        </p>
                      </div>
                      {cruiseIncluded && (
                        <div className="w-full sm:w-48">
                          <div className="relative">
                            <span className="absolute left-3 top-2 text-xs font-semibold text-slate-400">₹</span>
                            <input
                              type="number"
                              value={cruisePrice}
                              onChange={(e) => handleCruisePriceChange(e.target.value)}
                              placeholder="Included in package"
                              className="w-full pl-7 pr-3 py-1.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Land Cost & Total Price Footer */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-sky-200">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Land Cost (₹) <span className="text-[11px] font-normal text-slate-500">(Auto-sum of itemized components or custom)</span>
                    </label>
                    <input
                      type="number"
                      value={landCost}
                      onChange={(e) => handleLandCostChange(e.target.value)}
                      placeholder="e.g. 14500"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Total Package Price (₹)
                    </label>
                    <input
                      type="number"
                      value={isGroupTour ? "" : price}
                      onChange={(e) => handlePriceChange(e.target.value)}
                      disabled={isGroupTour}
                      placeholder={isGroupTour ? "Locked (Uses Slot Price)" : "16500"}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-bold text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                    <p className="text-[11px] text-sky-800 font-medium mt-1">
                      {flightsIncluded && Number(flightPrice) > 0
                        ? `Land Cost (₹${Number(landCost || 0).toLocaleString("en-IN")}) + Flight (₹${Number(flightPrice || 0).toLocaleString("en-IN")}) = ₹${(Number(landCost || 0) + Number(flightPrice || 0)).toLocaleString("en-IN")}`
                        : `Total Package Price per ${priceUnit}`}
                    </p>
                  </div>
                </div>

                {/* Inclusive GST Configuration & Formula Breakdown */}
                <div className={`mt-4 pt-4 border-t transition-all p-4 rounded-xl border space-y-3 ${gstIncluded ? "bg-white/95 border-sky-200" : "bg-slate-50/80 border-slate-200"}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={gstIncluded}
                        onChange={(e) => setGstIncluded(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                      />
                      <span className="text-sky-950 font-bold text-xs uppercase tracking-wider">🧾 GST Included in Package Price</span>
                    </label>
                    <div className="flex items-center gap-2">
                      {gstIncluded ? (
                        <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-semibold">
                          ✓ GST Included in Price
                        </span>
                      ) : (
                        <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full font-semibold">
                          ✕ GST Excluded
                        </span>
                      )}
                    </div>
                  </div>

                  {gstIncluded ? (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-xs font-semibold text-slate-700">
                              GST Rate (%)
                            </label>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleGstRatePreset("")}
                                className={`px-1.5 py-0.5 text-[10px] rounded font-semibold border transition-colors ${
                                  gstRate === "" || gstRate === "0"
                                    ? "bg-sky-600 text-white border-sky-600 shadow-xs"
                                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-sky-50"
                                }`}
                                title='Shows "GST Included" on PDF without percentage'
                              >
                                Just "GST Included"
                              </button>
                              {[5, 12, 18].map((pct) => (
                                <button
                                  key={pct}
                                  type="button"
                                  onClick={() => handleGstRatePreset(pct)}
                                  className={`px-1.5 py-0.5 text-[10px] rounded font-semibold border transition-colors ${
                                    gstRate !== "" && parseFloat(gstRate) === pct
                                      ? "bg-sky-600 text-white border-sky-600 shadow-xs"
                                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-sky-50"
                                  }`}
                                >
                                  {pct}%
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="relative">
                            <input
                              type="number"
                              step="0.1"
                              value={gstRate}
                              onChange={(e) => handleGstRateChange(e.target.value)}
                              placeholder="Leave blank or 0 for Just GST Included"
                              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 font-medium"
                            />
                            <span className="absolute right-3 top-2 text-xs font-bold text-slate-400">%</span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-1">
                            {currentGstRateNum > 0
                              ? `PDF will show "${currentGstRateNum}% GST Included"`
                              : 'PDF will show "GST Included" (no percentage shown)'}
                          </p>
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-xs font-semibold text-slate-700">
                              Inclusive GST Amount (₹)
                            </label>
                            {currentGstRateNum > 0 && (
                              <button
                                type="button"
                                onClick={handleRecalculateGst}
                                className="text-[10px] text-sky-700 hover:text-sky-900 font-semibold underline"
                              >
                                Reset to Formula
                              </button>
                            )}
                          </div>
                          <div className="relative">
                            <span className="absolute left-3 top-2 text-xs font-bold text-slate-400">₹</span>
                            <input
                              type="number"
                              step="0.01"
                              value={currentGstRateNum > 0 ? gstAmount : ""}
                              onChange={(e) => setGstAmount(e.target.value)}
                              disabled={currentGstRateNum <= 0}
                              placeholder={currentGstRateNum > 0 ? (autoGstAmount > 0 ? autoGstAmount.toFixed(2) : "0.00") : "Included in price (no amount)"}
                              className={`w-full pl-7 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none font-bold ${
                                currentGstRateNum > 0
                                  ? "bg-white text-slate-900 focus:ring-2 focus:ring-sky-500"
                                  : "bg-slate-100 text-slate-400 cursor-not-allowed"
                              }`}
                            />
                          </div>
                          <p className="text-[11px] text-slate-500 mt-1">
                            {currentGstRateNum > 0 ? (
                              <>Formula: <code className="bg-slate-100 px-1 py-0.5 rounded text-[10px]">Base × {currentGstRateNum}%</code></>
                            ) : (
                              'Disabled for flat inclusion (no separate amount displayed on PDF)'
                            )}
                          </p>
                        </div>
                      </div>

                      {/* Live formula breakdown preview box */}
                      {totalPackagePriceVal > 0 && (
                        <div className="bg-sky-50/80 border border-sky-200/60 rounded-lg p-3 text-xs space-y-1.5 text-slate-700">
                          <div className="flex flex-wrap items-center justify-between gap-1 border-b border-sky-100 pb-1.5 font-semibold text-sky-950">
                            <span>Tax Breakdown Preview (Per {priceUnit}):</span>
                            <span className="text-emerald-700 font-bold">Total (Inclusive): ₹{totalPackagePriceVal.toLocaleString("en-IN")}</span>
                          </div>
                          {currentGstRateNum > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px]">
                              <div>
                                <span className="text-slate-500 block">Base (Taxable Value):</span>
                                <strong className="text-slate-800">
                                  ₹{effectiveBasePriceNum.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </strong>
                              </div>
                              <div>
                                <span className="text-slate-500 block">
                                  Inclusive GST ({currentGstRateNum}%):
                                </span>
                                <strong className="text-emerald-700">
                                  ₹{effectiveGstAmountNum.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </strong>
                              </div>
                              <div>
                                <span className="text-slate-500 block">Split (CGST + SGST):</span>
                                <span className="text-slate-700">
                                  {(currentGstRateNum / 2).toFixed(1)}% (₹{(effectiveGstAmountNum / 2).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}) each
                                </span>
                              </div>
                            </div>
                          ) : (
                            <div className="py-1 text-[11px] text-slate-600 flex items-center justify-between">
                              <span>Flat GST Position:</span>
                              <strong className="text-emerald-700 font-semibold">✓ "GST Included" (No separate rate or numeric amount shown on PDF)</strong>
                            </div>
                          )}
                          <p className="text-[10px] text-slate-500 pt-1">
                            ✓ {currentGstRateNum > 0 ? `Bifurcation row and badge will display ${currentGstRateNum}% GST Included.` : 'Bifurcation row and badge will display "GST Included" without any rupee amount.'}
                          </p>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="p-3 bg-amber-50/60 border border-amber-200/80 rounded-lg text-xs text-amber-800">
                      ✕ <strong>GST Excluded</strong>: The PDF quote and summary table will clearly indicate that GST is excluded and payable extra.
                    </div>
                  )}
                </div>

                {/* TCS Configuration (International Packages Only) */}
                {isInternational && (
                  <div className={`mt-4 pt-4 border-t transition-all p-4 rounded-xl border space-y-3 ${tcsIncluded ? "bg-white/95 border-indigo-200" : "bg-slate-50/80 border-slate-200"}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={tcsIncluded}
                          onChange={(e) => setTcsIncluded(e.target.checked)}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span className="text-indigo-950 font-bold text-xs uppercase tracking-wider">🌐 TCS Included in Package Price (Overseas Tour)</span>
                      </label>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-full font-semibold uppercase">
                          International Only
                        </span>
                        {tcsIncluded ? (
                          <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-semibold">
                            ✓ TCS Included
                          </span>
                        ) : (
                          <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full font-semibold">
                            ✕ TCS Excluded
                          </span>
                        )}
                      </div>
                    </div>

                    {tcsIncluded ? (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-xs font-semibold text-slate-700">
                                TCS Rate (%)
                              </label>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleTcsRatePreset("")}
                                  className={`px-1.5 py-0.5 text-[10px] rounded font-semibold border transition-colors ${
                                    tcsRate === "" || tcsRate === "0"
                                      ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-indigo-50"
                                  }`}
                                  title='Shows "TCS Included" on PDF without percentage'
                                >
                                  Just "TCS Included"
                                </button>
                                {[5, 20].map((pct) => (
                                  <button
                                    key={pct}
                                    type="button"
                                    onClick={() => handleTcsRatePreset(pct)}
                                    className={`px-1.5 py-0.5 text-[10px] rounded font-semibold border transition-colors ${
                                      tcsRate !== "" && parseFloat(tcsRate) === pct
                                        ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                                        : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-indigo-50"
                                    }`}
                                  >
                                    {pct}%
                                  </button>
                                ))}
                              </div>
                            </div>
                            <div className="relative">
                              <input
                                type="number"
                                step="0.1"
                                value={tcsRate}
                                onChange={(e) => handleTcsRateChange(e.target.value)}
                                placeholder="Leave blank or 0 for Just TCS Included"
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                              />
                              <span className="absolute right-3 top-2 text-xs font-bold text-slate-400">%</span>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-1">
                              {currentTcsRateNum > 0
                                ? `PDF will show "${currentTcsRateNum}% TCS Included"`
                                : 'PDF will show "TCS Included" (no percentage shown)'}
                            </p>
                          </div>

                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-xs font-semibold text-slate-700">
                                Inclusive TCS Amount (₹)
                              </label>
                              {currentTcsRateNum > 0 && (
                                <button
                                  type="button"
                                  onClick={handleRecalculateTcs}
                                  className="text-[10px] text-indigo-700 hover:text-indigo-900 font-semibold underline"
                                >
                                  Reset to Formula
                                </button>
                              )}
                            </div>
                            <div className="relative">
                              <span className="absolute left-3 top-2 text-xs font-bold text-slate-400">₹</span>
                              <input
                                type="number"
                                step="0.01"
                                value={currentTcsRateNum > 0 ? tcsAmount : ""}
                                onChange={(e) => setTcsAmount(e.target.value)}
                                disabled={currentTcsRateNum <= 0}
                                placeholder={currentTcsRateNum > 0 ? (autoTcsAmount > 0 ? autoTcsAmount.toFixed(2) : "0.00") : "Included in price (no amount)"}
                                className={`w-full pl-7 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none font-bold ${
                                  currentTcsRateNum > 0
                                    ? "bg-white text-slate-900 focus:ring-2 focus:ring-indigo-500"
                                    : "bg-slate-100 text-slate-400 cursor-not-allowed"
                                }`}
                              />
                            </div>
                            <p className="text-[11px] text-slate-500 mt-1">
                              {currentTcsRateNum > 0 ? (
                                <>Formula: <code className="bg-slate-100 px-1 py-0.5 rounded text-[10px]">Base × {currentTcsRateNum}%</code></>
                              ) : (
                                'Disabled for flat inclusion (no separate amount displayed on PDF)'
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="p-3 bg-indigo-50/70 border border-indigo-200/80 rounded-lg text-xs space-y-1 text-indigo-950">
                          <div className="flex items-center justify-between font-semibold">
                            <span>Overseas Tour TCS Position:</span>
                            <span className="text-indigo-700 font-bold">
                              {currentTcsRateNum > 0 ? `${currentTcsRateNum}% TCS Included` : "TCS Included"}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600">
                            ✓ Mandatory Overseas Tour Compliance under RBI LRS • Fully claimable by traveller in Form 26AS / ITR.
                          </p>
                        </div>
                      </>
                    ) : (
                      <div className="p-3 bg-amber-50/60 border border-amber-200/80 rounded-lg text-xs text-amber-800">
                        ✕ <strong>TCS Excluded</strong>: The PDF quote will show "TCS Excluded" (customer pays TCS separately under RBI LRS rules).
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Overall Traveller Count</label>
                  <input type="text" value={travellerCount} onChange={(e) => setTravellerCount(e.target.value)} className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" placeholder="e.g. 2-15 people" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Adults</label>
                  <input type="number" value={adultCount} onChange={(e) => setAdultCount(e.target.value)} className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" placeholder="e.g. 2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Children</label>
                  <input type="number" value={childCount} onChange={(e) => setChildCount(e.target.value)} className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" placeholder="e.g. 1" />
                </div>
              </div>

              {/* Payment Configuration */}
              <div className="border border-slate-200 rounded-xl p-4 space-y-4 bg-slate-50">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-cyan-600" />
                  <p className="text-sm font-semibold text-slate-700">Payment Configuration</p>
                </div>
                <p className="text-xs text-slate-400 -mt-2">Controls how customers pay when booking this package.</p>

                {/* Mode toggle */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Payment Mode</label>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setPaymentMode("full")}
                      className={`flex-1 py-2.5 rounded-lg text-sm font-semibold border transition-colors ${paymentMode === "full" ? "bg-cyan-600 text-white border-cyan-600" : "bg-white text-slate-500 border-slate-200 hover:border-cyan-300"}`}
                    >
                      Full Payment
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMode("partial")}
                      className={`flex-1 py-2.5 rounded-lg text-sm font-semibold border transition-colors ${paymentMode === "partial" ? "bg-cyan-600 text-white border-cyan-600" : "bg-white text-slate-500 border-slate-200 hover:border-cyan-300"}`}
                    >
                      Deposit + Balance
                    </button>
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5">
                    {paymentMode === "full" ? "Customer pays the full amount at the time of booking." : "Customer pays a deposit now and the remaining balance before travel."}
                  </p>
                </div>

                {/* Deposit fields — only shown when partial */}
                {paymentMode === "partial" && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">Deposit Type</label>
                        <select value={depositType} onChange={(e) => setDepositType(e.target.value as "percent" | "fixed")} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500 bg-white">
                          <option value="percent">Percentage (%)</option>
                          <option value="fixed">Fixed Amount (₹)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                          {depositType === "percent" ? "Deposit %" : "Deposit Amount (₹)"}
                        </label>
                        <input
                          type="number"
                          value={depositValue}
                          onChange={(e) => setDepositValue(e.target.value)}
                          min="1"
                          max={depositType === "percent" ? "99" : undefined}
                          placeholder={depositType === "percent" ? "e.g. 30" : "e.g. 5000"}
                          className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">Balance Due (days before travel)</label>
                        <input
                          type="number"
                          value={balanceDueDays}
                          onChange={(e) => setBalanceDueDays(e.target.value)}
                          min="1"
                          placeholder="e.g. 30"
                          className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">Deposit Label (optional)</label>
                        <input
                          type="text"
                          value={depositLabel}
                          onChange={(e) => setDepositLabel(e.target.value)}
                          placeholder='e.g. "Book with ₹5,000"'
                          className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                        />
                      </div>
                    </div>
                    <div className="px-3 py-2 bg-cyan-50 border border-cyan-100 rounded-lg text-xs text-cyan-700">
                      Customer will pay <strong>{depositType === "percent" ? `${depositValue}%` : `₹${Number(depositValue).toLocaleString("en-IN")}`}</strong> at booking, and the balance is due <strong>{balanceDueDays} days</strong> before travel.
                    </div>
                  </>
                )}
              </div>

              {isGroupTour && (
                <div id="group-tour-departures" className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-700">Group Tour Departures</p>
                      <p className="text-xs text-slate-400">Manage available slots and dates for this group tour.</p>
                    </div>
                    <button type="button" onClick={() => setDepartures([...departures, { startDate: "", endDate: "", totalSlots: 0, status: "available", price: 0 }])} className="text-xs bg-cyan-100 text-cyan-700 px-3 py-1.5 rounded-lg font-semibold hover:bg-cyan-200">
                      + Add Departure
                    </button>
                  </div>
                  <div className="space-y-3">
                    {departures.map((dep, i) => (
                      <div key={i} className="flex gap-3 items-start bg-white p-3 rounded-lg border border-slate-200">
                        <div className="flex-1 grid grid-cols-2 lg:grid-cols-5 gap-3">
                          <div>
                            <label className="text-xs text-slate-500 block mb-1">Start Date</label>
                            <input type="date" value={dep.startDate} onChange={(e) => {
                              const arr = [...departures];
                              arr[i].startDate = e.target.value;
                              if (e.target.value && durationDays) arr[i].endDate = computeEndDate(e.target.value, durationDays);
                              setDepartures(arr);
                            }} className="w-full px-2 py-1.5 border border-slate-200 rounded text-sm" />
                          </div>
                          <div>
                            <label className="text-xs text-slate-500 block mb-1">End Date</label>
                            <input type="date" value={dep.endDate} onChange={(e) => {
                              const arr = [...departures]; arr[i].endDate = e.target.value; setDepartures(arr);
                            }} className="w-full px-2 py-1.5 border border-slate-200 rounded text-sm" />
                          </div>
                          <div>
                            <label className="text-xs text-slate-500 block mb-1">Total Slots</label>
                            <input type="number" value={dep.totalSlots || ""} onChange={(e) => {
                              const arr = [...departures]; arr[i].totalSlots = Number(e.target.value); setDepartures(arr);
                            }} className="w-full px-2 py-1.5 border border-slate-200 rounded text-sm" placeholder="e.g. 20" />
                          </div>
                          <div>
                            <label className="text-xs text-slate-500 block mb-1">Price</label>
                            <input type="number" value={dep.price || ""} onChange={(e) => {
                              const arr = [...departures]; arr[i].price = Number(e.target.value); setDepartures(arr);
                            }} className="w-full px-2 py-1.5 border border-slate-200 rounded text-sm" placeholder="e.g. 5000" />
                          </div>
                          <div>
                            <label className="text-xs text-slate-500 block mb-1">Status</label>
                            <select value={dep.status || "available"} onChange={(e) => {
                              const arr = [...departures]; arr[i].status = e.target.value; setDepartures(arr);
                            }} className="w-full px-2 py-1.5 border border-slate-200 rounded text-sm">
                              <option value="available">Available</option>
                              <option value="sold-out">Sold Out</option>
                              <option value="cancelled">Cancelled</option>
                              <option value="completed">Completed</option>
                            </select>
                          </div>
                        </div>
                        <div className="flex flex-col items-end justify-between h-full pt-1 gap-2">
                          <button type="button" onClick={() => setDepartures(departures.filter((_, idx) => idx !== i))} className="text-red-400 hover:text-red-600 p-1">
                            <Trash2 size={16} />
                          </button>
                          <div className="text-xs text-slate-400 text-right">
                            Booked:<br/><strong className="text-slate-700">{dep.bookedSlots || 0}</strong>
                          </div>
                        </div>
                      </div>
                    ))}
                    {departures.length === 0 && <p className="text-xs text-slate-400 text-center py-2">No departures added.</p>}
                  </div>
                </div>
              )}
            </>
          )}

          {/* === MEDIA === */}
          {activeTab === "media" && (
            <>
              <div>
                <ImageUpload value={heroImage} onChange={setHeroImage} folder="packages" label="Hero Image (main large image)" />
              </div>

              <div className="pt-4 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Gallery Grid Categories</p>
                <p className="text-xs text-slate-400 mb-4">The first image from each category appears in the 2×2 grid on the package detail page.</p>
              </div>

              <MultiImageUpload images={destinationImages} onChange={setDestinationImages} folder="packages/destinations" label="Destination Images" />
              <MultiImageUpload images={stayImages} onChange={setStayImages} folder="packages/stays" label="Stay Images" />
              <MultiImageUpload images={activityImages} onChange={setActivityImages} folder="packages/activities" label="Activity Images" />
              <MultiImageUpload images={images} onChange={setImages} folder="packages/gallery" label="General Gallery Images" />
            </>
          )}

          {/* === TRIP DETAILS (Subtabs) === */}
          {activeTab === "tripdetails" && (
            <>
              {/* Subtab navigation */}
              <div className="flex gap-2 mb-4">
                {[
                  { id: "itinerary", label: "Itinerary" },
                  { id: "stay", label: "Stay" },
                  { id: "transfers", label: "Transfers" },
                  ...(isCustom ? [{ id: "flights", label: "Flights" }] : []),
                ].map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setTripDetailsSubTab(sub.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${tripDetailsSubTab === sub.id ? "bg-cyan-600 text-white" : "bg-slate-100 text-slate-500 hover:text-slate-700"}`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>

              {/* Subtab: Itinerary */}
              {tripDetailsSubTab === "itinerary" && (
                <>
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-slate-700">Day-by-day Itinerary</p>
                    <button type="button" onClick={addItineraryDay} className="flex items-center gap-1 px-3 py-1.5 bg-cyan-50 text-cyan-700 rounded-lg text-xs font-semibold hover:bg-cyan-100">
                      <Plus size={14} /> Add Day
                    </button>
                  </div>
                  <div className="space-y-4">
                    {itinerary.map((day, i) => (
                      <div key={day.day} className="border border-slate-200 rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className="text-sm font-bold text-cyan-700">Day {day.day}</span>
                            <button type="button" onClick={() => { setLoadTemplateDayIndex(i); setShowDayTemplateModal(true); }} className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 px-2 py-1 rounded-md transition-colors border border-indigo-100 flex items-center gap-1"><Download size={12}/> Load Template</button>
                            <button type="button" onClick={() => { setSaveTemplateDayData(day); setShowSaveTemplateModal(true); }} className="text-[11px] font-semibold text-teal-600 hover:text-teal-800 bg-teal-50 px-2 py-1 rounded-md transition-colors border border-teal-100 flex items-center gap-1"><Save size={12}/> Save Template</button>
                          </div>
                          <div className="flex items-center gap-1">
                            {i > 0 && <button type="button" onClick={() => moveItineraryDay(i, 'up')} className="p-1 text-slate-400 hover:text-cyan-600"><ArrowUp size={14} /></button>}
                            {i < itinerary.length - 1 && <button type="button" onClick={() => moveItineraryDay(i, 'down')} className="p-1 text-slate-400 hover:text-cyan-600"><ArrowDown size={14} /></button>}
                            {itinerary.length > 1 && (
                              <button type="button" onClick={() => removeItineraryDay(i)} className="p-1 text-red-400 hover:text-red-600"><Trash2 size={14} /></button>
                            )}
                          </div>
                        </div>
                        <input type="text" value={day.title} onChange={(e) => updateItinerary(i, "title", e.target.value)} placeholder="Day title (e.g. Arrival & City Tour)" className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                        <textarea value={day.description} onChange={(e) => updateItinerary(i, "description", e.target.value)} placeholder="What happens this day..." rows={2} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500 resize-none" />
                        <div>
                          <label className="text-xs font-medium text-slate-500 mb-1 block">Activities & Photos (Included in Package)</label>
                          <DayActivitiesInput activities={day.activities} onChange={(items) => updateItinerary(i, "activities", items)} placeholder="Add activity (e.g. Shikara Ride on Dal Lake)" />
                        </div>

                        <div className="p-3.5 bg-amber-50/50 rounded-xl border border-amber-200/80 space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Sparkles size={14} className="text-amber-600" />
                              <label className="text-xs font-bold text-amber-900">Recommended (Not Included)</label>
                              <span className="text-[10px] text-amber-700 bg-amber-100/80 px-2 py-0.5 rounded-full font-medium">Optional Suggestions</span>
                            </div>
                          </div>
                          <p className="text-[11px] text-amber-700">Suggest optional sights, cafes, nightlife, or activities clients can explore on their own.</p>
                          <DayActivitiesInput activities={day.recommendations || []} onChange={(items) => updateItinerary(i, "recommendations", items)} placeholder="Add recommendation (e.g. Sunset drinks at Curlies Beach Shack)" hideDescription={true} theme="amber" />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <MealPicker meals={day.meals} onChange={(items) => updateItinerary(i, "meals", items)} />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Accommodation</label>
                            <input type="text" value={day.accommodation} onChange={(e) => updateItinerary(i, "accommodation", e.target.value)} placeholder="Hotel name" className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                          </div>
                        </div>
                        <div>
                          <MultiImageUpload images={day.images} onChange={(items) => updateItinerary(i, "images", items)} label="Images" folder="packages" />
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* Subtab: Stay */}
              {tripDetailsSubTab === "stay" && (
                <>
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-slate-700">Stays</p>
                    <button type="button" onClick={addStay} className="flex items-center gap-1 px-3 py-1.5 bg-cyan-50 text-cyan-700 rounded-lg text-xs font-semibold hover:bg-cyan-100">
                      <Plus size={14} /> Add Stay
                    </button>
                  </div>
                  <div className="space-y-4">
                    {stays.map((stay, i) => (
                      <div key={stay._key} className="border border-slate-200 rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-cyan-700">Stay {i + 1}</span>
                          <div className="flex items-center gap-1">
                            {i > 0 && <button type="button" onClick={() => moveStay(i, 'up')} className="p-1 text-slate-400 hover:text-cyan-600"><ArrowUp size={14} /></button>}
                            {i < stays.length - 1 && <button type="button" onClick={() => moveStay(i, 'down')} className="p-1 text-slate-400 hover:text-cyan-600"><ArrowDown size={14} /></button>}
                            <button type="button" onClick={() => removeStay(i)} className="p-1 text-red-400 hover:text-red-600"><Trash2 size={14} /></button>
                          </div>
                        </div>
                        <input type="text" value={stay.name} onChange={(e) => updateStay(i, "name", e.target.value)} placeholder="Hotel/Resort name" className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                        <input type="text" value={stay.address || ""} onChange={(e) => updateStay(i, "address", e.target.value)} placeholder="Location / City / Address (e.g. Ubud, Bali or Manali)" className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                                                <div className="grid grid-cols-2 gap-3">
                          <input type="text" value={stay.rating} onChange={(e) => updateStay(i, "rating", e.target.value)} placeholder="Rating (e.g. 5-Star)" className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                          <input type="number" value={stay.nights || ""} onChange={(e) => updateStay(i, "nights", Number(e.target.value) || 0)} placeholder="Nights" className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                        </div>
                        {/* Room Categories */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Room Categories</span>
                            <button
                              type="button"
                              onClick={() => {
                                const base = Array.isArray(stay.roomCategories) && stay.roomCategories.length > 0
                                  ? stay.roomCategories
                                  : (stay.roomType ? [{ roomType: stay.roomType, rooms: stay.rooms || 1 }] : [{ roomType: '', rooms: 1 }]);
                                const next = [...base, { roomType: '', rooms: 1 }];
                                const totalRooms = next.reduce((sum, c) => sum + (Number(c.rooms) || 0), 0);
                                updateStay(i, {
                                  roomCategories: next,
                                  roomType: next[0]?.roomType || '',
                                  rooms: totalRooms || 1,
                                });
                              }}
                              className="text-[11px] font-semibold text-cyan-600 hover:text-cyan-800 bg-cyan-50 px-2 py-1 rounded-md border border-cyan-100 flex items-center gap-1"
                            >
                              <Plus size={11} /> Add Room Type
                            </button>
                          </div>
                          {(Array.isArray(stay.roomCategories) && stay.roomCategories.length > 0
                            ? stay.roomCategories
                            : (stay.roomType ? [{ roomType: stay.roomType, rooms: stay.rooms || 1 }] : [{ roomType: '', rooms: 1 }])
                          ).map((cat, ci) => (
                            <div key={ci} className="flex items-center gap-2">
                              <input
                                type="text"
                                value={cat.roomType}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  const base = Array.isArray(stay.roomCategories) && stay.roomCategories.length > 0
                                    ? stay.roomCategories
                                    : (stay.roomType ? [{ roomType: stay.roomType, rooms: stay.rooms || 1 }] : [{ roomType: '', rooms: 1 }]);
                                  const next = base.map((c, idx) => idx === ci ? { ...c, roomType: val } : c);
                                  updateStay(i, {
                                    roomCategories: next,
                                    roomType: next[0]?.roomType || '',
                                  });
                                }}
                                placeholder="Room type (e.g. Deluxe Room)"
                                className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                              />
                              <input
                                type="number"
                                min={1}
                                value={cat.rooms || 1}
                                onChange={(e) => {
                                  const num = Math.max(1, Number(e.target.value) || 1);
                                  const base = Array.isArray(stay.roomCategories) && stay.roomCategories.length > 0
                                    ? stay.roomCategories
                                    : (stay.roomType ? [{ roomType: stay.roomType, rooms: stay.rooms || 1 }] : [{ roomType: '', rooms: 1 }]);
                                  const next = base.map((c, idx) => idx === ci ? { ...c, rooms: num } : c);
                                  const totalRooms = next.reduce((sum, c) => sum + (Number(c.rooms) || 0), 0);
                                  updateStay(i, {
                                    roomCategories: next,
                                    rooms: totalRooms || 1,
                                  });
                                }}
                                placeholder="Qty"
                                className="w-16 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                              />
                              <span className="text-xs text-slate-400 shrink-0">rm</span>
                              {(stay.roomCategories || []).length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = (stay.roomCategories || []).filter((_, idx) => idx !== ci);
                                    const finalCats = next.length > 0 ? next : [{ roomType: '', rooms: 1 }];
                                    const totalRooms = finalCats.reduce((sum, c) => sum + (Number(c.rooms) || 0), 0);
                                    updateStay(i, {
                                      roomCategories: finalCats,
                                      roomType: finalCats[0]?.roomType || '',
                                      rooms: totalRooms || 1,
                                    });
                                  }}
                                  className="p-1 text-red-400 hover:text-red-600"
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                        {isCustom && (
                        <>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Check-in</label>
                            <input type="date" value={stay.checkIn} onChange={(e) => updateStay(i, "checkIn", e.target.value)} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Check-out</label>
                            <input type="date" value={stay.checkOut} onChange={(e) => updateStay(i, "checkOut", e.target.value)} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                          </div>
                        </div>
                        <input type="text" value={stay.confirmationNo} onChange={(e) => updateStay(i, "confirmationNo", e.target.value)} placeholder="Booking confirmation no. (optional)" className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                        </>
                        )}
                        <div className="space-y-2 pt-1 border-t border-slate-100">
                          <textarea
                            value={stay.remark || ""}
                            onChange={(e) => updateStay(i, "remark", e.target.value)}
                            placeholder="Stay remark / notes (e.g. Complimentary breakfast included, base category room, mountain view...)"
                            rows={2}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500 resize-none"
                          />
                          <div className="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-lg border border-slate-200/80">
                            <label className="flex items-center gap-2 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={!!stay.showRemarkToCustomer}
                                onChange={(e) => updateStay(i, "showRemarkToCustomer", e.target.checked)}
                                className="w-4 h-4 rounded text-cyan-600 focus:ring-cyan-500 border-slate-300 cursor-pointer"
                              />
                              <span className="text-xs font-semibold text-slate-700">
                                Show remark to customer
                              </span>
                            </label>
                            <span className={`text-[11px] font-medium flex items-center gap-1 ${stay.showRemarkToCustomer ? 'text-emerald-600 font-semibold' : 'text-slate-400'}`}>
                              {stay.showRemarkToCustomer ? (
                                <><Eye size={12} /> Visible on customer itinerary & PDF</>
                              ) : (
                                <><EyeOff size={12} /> Internal only (hidden from client)</>
                              )}
                            </span>
                          </div>
                        </div>

                        {/* Hotel Selection Options */}
                        <div className="pt-2 border-t border-slate-100">
                          <div className="flex items-center justify-between mb-2">
                            <label className="flex items-center gap-2 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={!!stay.hasOptions}
                                onChange={() => toggleStayOptions(i)}
                                className="w-4 h-4 rounded text-cyan-600 focus:ring-cyan-500 border-slate-300 cursor-pointer"
                              />
                              <span className="text-xs font-bold text-slate-800">
                                Enable Hotel Options for Client Selection
                              </span>
                              <span className="text-[10px] bg-cyan-100 text-cyan-800 font-semibold px-2 py-0.5 rounded-full">
                                Dynamic Pricing
                              </span>
                            </label>
                            {stay.hasOptions && (
                              <button
                                type="button"
                                onClick={() => addStayOption(i)}
                                className="flex items-center gap-1 text-xs text-cyan-700 font-semibold hover:text-cyan-800 bg-cyan-50 hover:bg-cyan-100 px-2.5 py-1 rounded-md transition-colors"
                              >
                                <Plus size={12} /> Add Hotel Option
                              </button>
                            )}
                          </div>

                          {stay.hasOptions && (
                            <div className="mt-2 space-y-3 bg-slate-50/80 p-3 rounded-xl border border-slate-200">
                              <p className="text-[11px] text-slate-500">
                                Clients can pick their preferred hotel from these options. The chosen option will dynamically adjust package price by the specified price difference.
                              </p>
                              {stay.options?.map((opt, oIdx) => (
                                <div key={opt.optionId || oIdx} className="bg-white p-3 rounded-lg border border-slate-200/90 space-y-2">
                                  <div className="flex items-center justify-between">
                                    <label className="flex items-center gap-1.5 cursor-pointer text-xs font-semibold text-slate-700">
                                      <input
                                        type="radio"
                                        name={`default_opt_${stay._key}`}
                                        checked={!!opt.isDefault}
                                        onChange={() => updateStayOption(i, oIdx, "isDefault", true)}
                                        className="w-3.5 h-3.5 text-cyan-600 focus:ring-cyan-500 cursor-pointer"
                                      />
                                      {opt.isDefault ? (
                                        <span className="text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded text-[10px]">
                                          Default / Base Included (₹0)
                                        </span>
                                      ) : (
                                        <span className="text-slate-500 text-[10px]">Set as Default Base Option</span>
                                      )}
                                    </label>
                                    {stay.options && stay.options.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() => removeStayOption(i, oIdx)}
                                        className="text-slate-400 hover:text-red-500 p-1"
                                        title="Remove Option"
                                      >
                                        <Trash2 size={13} />
                                      </button>
                                    )}
                                  </div>

                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                                    <input
                                      type="text"
                                      value={opt.name}
                                      onChange={(e) => updateStayOption(i, oIdx, "name", e.target.value)}
                                      placeholder="Hotel name (e.g. Radisson Blu Resort)"
                                      className="px-2.5 py-1.5 border border-slate-200 rounded text-xs focus:ring-2 focus:ring-cyan-500"
                                    />
                                    <input
                                      type="text"
                                      value={opt.roomType || ""}
                                      onChange={(e) => updateStayOption(i, oIdx, "roomType", e.target.value)}
                                      placeholder="Room category (e.g. Deluxe Ocean View)"
                                      className="px-2.5 py-1.5 border border-slate-200 rounded text-xs focus:ring-2 focus:ring-cyan-500"
                                    />
                                    <div className="flex items-center gap-2">
                                      <input
                                        type="text"
                                        value={opt.rating || ""}
                                        onChange={(e) => updateStayOption(i, oIdx, "rating", e.target.value)}
                                        placeholder="Rating (e.g. 5-Star)"
                                        className="w-1/2 px-2.5 py-1.5 border border-slate-200 rounded text-xs focus:ring-2 focus:ring-cyan-500"
                                      />
                                      <div className="w-1/2 flex items-center gap-1">
                                        <span className="text-[11px] font-semibold text-slate-500">₹+/-</span>
                                        <input
                                          type="number"
                                          disabled={opt.isDefault}
                                          value={opt.isDefault ? 0 : (opt.priceDifference ?? "")}
                                          onChange={(e) => updateStayOption(i, oIdx, "priceDifference", Number(e.target.value) || 0)}
                                          placeholder="Price Delta"
                                          className="w-full px-2 py-1.5 border border-slate-200 rounded text-xs focus:ring-2 focus:ring-cyan-500 disabled:bg-slate-100 disabled:text-slate-400"
                                          title="Price difference per person compared to default"
                                        />
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <input
                                      type="text"
                                      value={opt.remark || ""}
                                      onChange={(e) => updateStayOption(i, oIdx, "remark", e.target.value)}
                                      placeholder="Remarks / Amenities (e.g. Complimentary buffet breakfast + spa voucher)"
                                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded text-xs focus:ring-2 focus:ring-cyan-500"
                                    />
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                    {stays.length === 0 && (
                      <p className="text-sm text-slate-400 text-center py-6">No stays added yet. Click &quot;Add Stay&quot; to get started.</p>
                    )}
                  </div>
                </>
              )}

              {/* Subtab: Transfers */}
              {tripDetailsSubTab === "transfers" && (
                <>
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-slate-700">Transfers</p>
                    <button type="button" onClick={addTransfer} className="flex items-center gap-1 px-3 py-1.5 bg-cyan-50 text-cyan-700 rounded-lg text-xs font-semibold hover:bg-cyan-100">
                      <Plus size={14} /> Add Transfer
                    </button>
                  </div>
                  <div className="space-y-4">
                    {transfers.map((transfer, i) => (
                      <div key={transfer._key} className="border border-slate-200 rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-cyan-700">Transfer {i + 1}</span>
                          <div className="flex items-center gap-1">
                            {i > 0 && <button type="button" onClick={() => moveTransfer(i, 'up')} className="p-1 text-slate-400 hover:text-cyan-600"><ArrowUp size={14} /></button>}
                            {i < transfers.length - 1 && <button type="button" onClick={() => moveTransfer(i, 'down')} className="p-1 text-slate-400 hover:text-cyan-600"><ArrowDown size={14} /></button>}
                            <button type="button" onClick={() => removeTransfer(i)} className="p-1 text-red-400 hover:text-red-600"><Trash2 size={14} /></button>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-start">
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Day</label>
                            <input
                              type="number"
                              min={1}
                              value={transfer.day || ""}
                              onChange={(e) => updateTransfer(i, "day", Number(e.target.value) || 0)}
                              placeholder="1"
                              className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                            />
                          </div>
                          <div className="md:col-span-2">
                            <label className="text-xs font-medium text-slate-500 mb-1 flex items-center justify-between">
                              <span>Transfer Title</span>
                              <span className="text-[10px] text-slate-400 font-normal">Auto-fill from itinerary day:</span>
                            </label>
                            <div className="flex gap-1.5">
                              <input
                                type="text"
                                value={transfer.title}
                                onChange={(e) => updateTransfer(i, "title", e.target.value)}
                                placeholder="Transfer title (e.g. Day 2 — Sightseeing & Intercity)"
                                className="flex-1 px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                              />
                              {(() => {
                                const matched = itinerary.find((d) => d.day === transfer.day && transfer.day > 0);
                                return (
                                  <button
                                    type="button"
                                    title={matched ? `Fetch: "${matched.title}"` : "Enter a day number to auto-fetch its itinerary title"}
                                    disabled={!matched || !matched.title}
                                    onClick={() => matched && matched.title && updateTransfer(i, "title", matched.title)}
                                    className={`flex items-center gap-1 px-2.5 py-2.5 rounded-lg text-xs font-semibold border transition-all ${
                                      matched && matched.title
                                        ? "bg-violet-50 text-violet-700 border-violet-200 hover:bg-violet-100 hover:border-violet-400 cursor-pointer"
                                        : "bg-slate-50 text-slate-300 border-slate-200 cursor-not-allowed"
                                    }`}
                                  >
                                    <Wand2 size={13} />
                                  </button>
                                );
                              })()}
                            </div>
                            {(() => {
                              const matched = itinerary.find((d) => d.day === transfer.day && transfer.day > 0);
                              return matched && matched.title ? (
                                <p className="text-[10px] text-violet-500 mt-1 truncate max-w-[160px]" title={matched.title}>↑ "{matched.title}"</p>
                              ) : transfer.day > 0 ? (
                                <p className="text-[10px] text-slate-400 mt-1">No Day {transfer.day} itinerary found</p>
                              ) : null;
                            })()}
                          </div>
                        </div>

                        {/* Legs (multiple from → to) */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-semibold text-slate-600">Route Legs</label>
                            <button
                              type="button"
                              onClick={() => {
                                const updated = [...transfers];
                                const prevLegs = updated[i].legs;
                                const lastLeg = prevLegs[prevLegs.length - 1];
                                updated[i] = { ...updated[i], legs: [...prevLegs, { from: lastLeg ? lastLeg.to : "", to: "", stops: [], transferType: lastLeg ? lastLeg.transferType : "Shared Transfer", vehicleType: lastLeg ? lastLeg.vehicleType : "" }] };
                                setTransfers(updated);
                              }}
                              className="flex items-center gap-1 px-2 py-1 bg-slate-100 text-slate-600 rounded text-[11px] font-semibold hover:bg-slate-200"
                            >
                              <Plus size={11} /> Add Leg
                            </button>
                          </div>
                          {transfer.legs.map((leg, li) => (
                            <div key={li} className="border border-slate-100 rounded-lg p-2.5 space-y-2">
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] font-bold text-slate-400 w-4 flex-shrink-0">{li + 1}.</span>
                                <input
                                  type="text"
                                  value={leg.from}
                                  onChange={(e) => {
                                    const updated = [...transfers];
                                    const legs = [...updated[i].legs];
                                    legs[li] = { ...legs[li], from: e.target.value };
                                    updated[i] = { ...updated[i], legs };
                                    setTransfers(updated);
                                  }}
                                  placeholder="From"
                                  className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                />
                                <span className="text-slate-300 text-xs">→</span>
                                <input
                                  type="text"
                                  value={leg.to}
                                  onChange={(e) => {
                                    const updated = [...transfers];
                                    const legs = [...updated[i].legs];
                                    legs[li] = { ...legs[li], to: e.target.value };
                                    updated[i] = { ...updated[i], legs };
                                    setTransfers(updated);
                                  }}
                                  placeholder="To"
                                  className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                />
                                {transfer.legs.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const updated = [...transfers];
                                      const legs = updated[i].legs.filter((_, idx) => idx !== li);
                                      updated[i] = { ...updated[i], legs };
                                      setTransfers(updated);
                                    }}
                                    className="p-1 text-red-400 hover:text-red-600 flex-shrink-0"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                )}
                              </div>
                              {/* Transfer type & vehicle per leg */}
                              <div className="pl-6 flex items-center gap-2">
                                <select
                                  value={leg.transferType}
                                  onChange={(e) => {
                                    const updated = [...transfers];
                                    const legs = [...updated[i].legs];
                                    legs[li] = { ...legs[li], transferType: e.target.value };
                                    updated[i] = { ...updated[i], legs };
                                    setTransfers(updated);
                                  }}
                                  className="px-2 py-1.5 border border-slate-200 rounded text-[11px] focus:outline-none focus:ring-1 focus:ring-cyan-500"
                                >
                                  <option value="Shared Transfer">Shared</option>
                                  <option value="Private Transfer">Private</option>
                                  <option value="No Transfer Required">No Transfer Required</option>
                                  <option value="Self Drive">Self Drive</option>
                                  <option value="Flight">Flight</option>
                                  <option value="Train">Train</option>
                                  <option value="Ferry">Ferry</option>
                                  <option value="Walk">Walk</option>
                                </select>
                                <div className="flex-1 flex gap-1">
                                  <input list="vehicle-types" type="text" value={leg.vehicleType} onChange={(e) => { const updated = [...transfers]; const legs = [...updated[i].legs]; legs[li] = { ...legs[li], vehicleType: e.target.value }; updated[i] = { ...updated[i], legs }; setTransfers(updated); }} placeholder="Vehicle (e.g. SUV)" className="w-full px-2 py-1.5 border border-slate-200 rounded text-[11px] focus:outline-none focus:ring-1 focus:ring-cyan-500" />
                                  <datalist id="vehicle-types">
                                    <option value="Sedan" />
                                    <option value="SUV" />
                                    <option value="Innova" />
                                    <option value="Innova Crysta" />
                                    <option value="Tempo Traveller" />
                                    <option value="Mini Bus" />
                                  </datalist>
                                  <button type="button" onClick={() => {
                                    const v = leg.vehicleType;
                                    if (!v) return;
                                    setTransfers(transfers.map(t => ({ ...t, legs: t.legs.map(l => ({ ...l, vehicleType: v })) })));
                                  }} title="Apply to all transfers" className="px-2 bg-cyan-50 text-cyan-600 hover:bg-cyan-100 rounded flex items-center justify-center text-[10px] font-semibold border border-cyan-100 transition-colors whitespace-nowrap">
                                    Apply All
                                  </button>
                                </div>
                              </div>
                              {/* Stops within this leg */}
                              <div className="pl-6">
                                <div className="flex items-center gap-2 flex-wrap">
                                  {leg.stops.map((stop, si) => (
                                    <span key={si} className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 rounded text-[11px] text-slate-600">
                                      {stop}
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const updated = [...transfers];
                                          const legs = [...updated[i].legs];
                                          legs[li] = { ...legs[li], stops: legs[li].stops.filter((_, idx) => idx !== si) };
                                          updated[i] = { ...updated[i], legs };
                                          setTransfers(updated);
                                        }}
                                        className="text-slate-400 hover:text-red-500 ml-0.5"
                                      >×</button>
                                    </span>
                                  ))}
                                  <input
                                    type="text"
                                    placeholder="+ stop (Enter)"
                                    className="w-28 px-2 py-1 border border-dashed border-slate-200 rounded text-[11px] focus:outline-none focus:ring-1 focus:ring-cyan-500"
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        const val = (e.target as HTMLInputElement).value.trim();
                                        if (!val) return;
                                        const updated = [...transfers];
                                        const legs = [...updated[i].legs];
                                        legs[li] = { ...legs[li], stops: [...legs[li].stops, val] };
                                        updated[i] = { ...updated[i], legs };
                                        setTransfers(updated);
                                        (e.target as HTMLInputElement).value = "";
                                      }
                                    }}
                                  />
                                  {(() => {
                                    const matched = itinerary.find((d) => d.day === transfer.day && transfer.day > 0);
                                    if (matched && matched.activities && matched.activities.length > 0) {
                                      return (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const updated = [...transfers];
                                            const legs = [...updated[i].legs];
                                            const actTitles = matched.activities
                                              .map(a => typeof a === 'string' ? a : a.title)
                                              .filter(Boolean);
                                            const newStops = actTitles.filter(a => !legs[li].stops.includes(a));
                                            if (newStops.length === 0) return;
                                            legs[li] = { ...legs[li], stops: [...legs[li].stops, ...newStops] };
                                            updated[i] = { ...updated[i], legs };
                                            setTransfers(updated);
                                          }}
                                          className="ml-1 px-2 py-1 bg-cyan-50 text-cyan-600 border border-cyan-100 rounded text-[11px] font-medium hover:bg-cyan-100 transition-colors whitespace-nowrap"
                                          title="Fetch itinerary activities as route stops"
                                        >
                                          + Fetch Activities
                                        </button>
                                      );
                                    }
                                    return null;
                                  })()}
                                </div>
                              </div>
                            </div>
                          ))}
                          <p className="text-[10px] text-slate-400">Each leg has its own from → to, transfer type, vehicle, and optional stops. Press Enter to add stops.</p>
                        </div>

                        <textarea value={transfer.description} onChange={(e) => updateTransfer(i, "description", e.target.value)} placeholder="Additional notes..." rows={2} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500 resize-none" />
                        <ListInput label="Details" items={transfer.details} onChange={(items) => updateTransfer(i, "details", items)} placeholder="Add detail" />
                        <div>
                          <MultiImageUpload images={transfer.images} onChange={(items) => updateTransfer(i, "images", items)} label="Images" folder="packages" />
                        </div>
                      </div>
                    ))}
                    {transfers.length === 0 && (
                      <p className="text-sm text-slate-400 text-center py-6">No transfers added yet. Click &quot;Add Transfer&quot; to get started.</p>
                    )}
                  </div>
                </>
              )}

              {/* Subtab: Flights */}
              {tripDetailsSubTab === "flights" && (
                <>
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-slate-700">Flights / Trains</p>
                    <button type="button" onClick={() => setFlights([...flights, { _key: Date.now(), type: "flight", day: 0, date: "", airline: "", flightNumber: "", from: "", to: "", departure: "", arrival: "", pnr: "", class: "", notes: "" }])} className="flex items-center gap-1 px-3 py-1.5 bg-cyan-50 text-cyan-700 rounded-lg text-xs font-semibold hover:bg-cyan-100">
                      <Plus size={14} /> Add Flight / Train
                    </button>
                  </div>
                  <div className="space-y-4">
                    {flights.map((f, i) => (
                      <div key={f._key} className={`border rounded-xl p-4 space-y-3 ${f.type === "train" ? "border-orange-200 bg-orange-50/30" : "border-slate-200"}`}>
                        <div className="flex items-center justify-between">
                          <span className={`text-sm font-bold ${f.type === "train" ? "text-orange-600" : "text-cyan-700"}`}>
                            {f.type === "train" ? "🚆" : "✈"} {f.type === "train" ? "Train" : "Flight"} {i + 1}
                          </span>
                          <div className="flex items-center gap-2">
                            <div className="flex items-center bg-slate-100 rounded-lg p-0.5 text-xs font-semibold">
                              <button type="button" onClick={() => { const u = [...flights]; u[i] = { ...u[i], type: "flight" }; setFlights(u); }} className={`px-2.5 py-1 rounded-md transition-all ${f.type === "flight" ? "bg-white text-cyan-700 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>✈ Flight</button>
                              <button type="button" onClick={() => { const u = [...flights]; u[i] = { ...u[i], type: "train" }; setFlights(u); }} className={`px-2.5 py-1 rounded-md transition-all ${f.type === "train" ? "bg-white text-orange-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>🚆 Train</button>
                            </div>
                            <button type="button" onClick={() => setFlights(flights.filter((_, idx) => idx !== i))} className="p-1 text-red-400 hover:text-red-600"><Trash2 size={14} /></button>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Day</label>
                            <input type="number" value={f.day || ""} onChange={(e) => { const u = [...flights]; u[i] = { ...u[i], day: Number(e.target.value) || 0 }; setFlights(u); }} placeholder="1" className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Date <span className="text-slate-400 font-normal">(Optional)</span></label>
                            <input type="date" value={f.date || ""} onChange={(e) => { const u = [...flights]; u[i] = { ...u[i], date: e.target.value }; setFlights(u); }} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">{f.type === "train" ? "Railway" : "Airline"}</label>
                            <input type="text" value={f.airline} onChange={(e) => { const u = [...flights]; u[i] = { ...u[i], airline: e.target.value }; setFlights(u); }} placeholder={f.type === "train" ? "Indian Railways" : "IndiGo"} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">{f.type === "train" ? "Train No." : "Flight No."}</label>
                            <input type="text" value={f.flightNumber} onChange={(e) => { const u = [...flights]; u[i] = { ...u[i], flightNumber: e.target.value }; setFlights(u); }} placeholder={f.type === "train" ? "12301" : "6E 2142"} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">From</label>
                            <input type="text" value={f.from} onChange={(e) => { const u = [...flights]; u[i] = { ...u[i], from: e.target.value }; setFlights(u); }} placeholder={f.type === "train" ? "Delhi (NDLS)" : "Delhi (DEL)"} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">To</label>
                            <input type="text" value={f.to} onChange={(e) => { const u = [...flights]; u[i] = { ...u[i], to: e.target.value }; setFlights(u); }} placeholder={f.type === "train" ? "Mumbai (CSTM)" : "Goa (GOI)"} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                          </div>
                        </div>
                        <div className="grid grid-cols-4 gap-3">
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Departure <span className="text-slate-400 font-normal">(Optional)</span></label>
                            <TimePicker value={f.departure} onChange={(val) => { const u = [...flights]; u[i] = { ...u[i], departure: val }; setFlights(u); }} placeholder="06:30 AM" className="px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Arrival <span className="text-slate-400 font-normal">(Optional)</span></label>
                            <TimePicker value={f.arrival} onChange={(val) => { const u = [...flights]; u[i] = { ...u[i], arrival: val }; setFlights(u); }} placeholder="09:15 AM" className="px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">Class</label>
                            <input type="text" value={f.class} onChange={(e) => { const u = [...flights]; u[i] = { ...u[i], class: e.target.value }; setFlights(u); }} placeholder={f.type === "train" ? "3A / Sleeper" : "Economy"} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-500 mb-1 block">PNR</label>
                            <input type="text" value={f.pnr} onChange={(e) => { const u = [...flights]; u[i] = { ...u[i], pnr: e.target.value }; setFlights(u); }} placeholder="ABC123" className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                          </div>
                        </div>
                        <input type="text" value={f.notes} onChange={(e) => { const u = [...flights]; u[i] = { ...u[i], notes: e.target.value }; setFlights(u); }} placeholder="Notes (e.g. 15kg baggage included)" className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                      </div>
                    ))}
                    {flights.length === 0 && (
                      <p className="text-sm text-slate-400 text-center py-6">No flights or trains added yet. Click &quot;Add Flight / Train&quot; to get started.</p>
                    )}
                  </div>
                </>
              )}
            </>
          )}

          {/* === CONTENT (Lists) === */}
          {activeTab === "content" && (
            <div className="space-y-6">
              <TemplateControls label="Key Points" category="keyPoints" items={keyPoints} onChange={setKeyPoints} />
              <ListInput label="Key Points (short labels for the checkmark box)" items={keyPoints} onChange={setKeyPoints} placeholder="e.g. Burj Khalifa At the Top" />
              <TemplateControls label="Trip Highlights" category="highlights" items={highlights} onChange={setHighlights} />
              <ListInput label="Trip Highlights (detailed bullet points)" items={highlights} onChange={setHighlights} placeholder="e.g. Stand atop the world's tallest building and witness Dubai's skyline at sunset" />
              <TemplateControls label="Inclusions" category="inclusions" items={inclusions} onChange={setInclusions} />
              <ListInput label="Inclusions" items={inclusions} onChange={setInclusions} placeholder="e.g. Return flights included" />
              <TemplateControls label="Exclusions" category="exclusions" items={exclusions} onChange={setExclusions} />
              <ListInput label="Exclusions" items={exclusions} onChange={setExclusions} placeholder="e.g. Visa fees not included" />
              <TemplateControls label="Know Before You Go" category="knowBeforeYouGo" items={knowBeforeYouGo} onChange={setKnowBeforeYouGo} />
              <ListInput label="Know Before You Go" items={knowBeforeYouGo} onChange={setKnowBeforeYouGo} placeholder="e.g. Valid passport required (6 months validity)" />
              <TemplateControls label="Things to Carry" category="thingsToCarry" items={thingsToCarry} onChange={setThingsToCarry} />
              <ListInput label="Things to Carry" items={thingsToCarry} onChange={setThingsToCarry} placeholder="e.g. Comfortable walking shoes" />
            </div>
          )}

          {/* === POLICIES === */}
          {activeTab === "policies" && (
            <div className="space-y-8 bg-white p-6 rounded-xl border border-slate-200">
              <h3 className="font-semibold text-slate-800 border-b border-slate-100 pb-2">Booking & Cancellation Policies</h3>
              
              <div className="space-y-4">
                <TemplateControls label="Payment Policy" category="paymentPolicy" items={paymentPolicy} onChange={setPaymentPolicy} />
                <ListInput label="Payment Policy" items={paymentPolicy} onChange={setPaymentPolicy} placeholder="e.g. 50% advance to confirm booking" />
              </div>

              <div className="space-y-4">
                <TemplateControls label="Cancellation Policy" category="cancellationPolicy" items={cancellationPolicy} onChange={setCancellationPolicy} />
                <ListInput label="Cancellation Policy" items={cancellationPolicy} onChange={setCancellationPolicy} placeholder="e.g. Free cancellation up to 30 days before departure" />
              </div>

              <div className="space-y-4">
                <TemplateControls label="Trains / Flight Cancellation Policy" category="flightCancellationPolicy" items={flightCancellationPolicy} onChange={setFlightCancellationPolicy} />
                <ListInput label="Trains / Flight Cancellation Policy" items={flightCancellationPolicy} onChange={setFlightCancellationPolicy} placeholder="e.g. Non-refundable after ticketing" />
              </div>
            </div>
          )}

          {/* Submit */}
          <div className="flex items-center gap-3 pt-4 border-t border-slate-100">
            <button type="submit" disabled={loading} className="px-6 py-3 bg-cyan-600 text-white rounded-xl font-semibold hover:bg-cyan-700 transition-colors disabled:opacity-50 flex items-center gap-2">
              <Save size={16} />
              {loading ? "Saving..." : "Save Changes"}
            </button>
            <button type="button" onClick={() => router.back()} className="px-6 py-3 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition-colors">
              Cancel
            </button>
          </div>
        </form>
      </div>

      <DayTemplateModal
        open={showDayTemplateModal}
        onClose={() => { setShowDayTemplateModal(false); setLoadTemplateDayIndex(null); }}
        onSelect={(template) => {
          if (loadTemplateDayIndex !== null) {
            // Apply all template fields atomically to prevent stale-closure overwrites
            setItinerary(prev => prev.map((d, i) =>
              i === loadTemplateDayIndex
                ? {
                    ...d,
                    title: template.title || "",
                    description: template.description || "",
                    activities: (template.activities || []).map((a: any) => {
                      if (typeof a === "string") {
                        return { title: a, description: "", image: "", images: [] };
                      }
                      const img = a.image || (a.images && a.images[0]) || "";
                      return {
                        title: a.title || a.name || "",
                        description: a.description || "",
                        image: img,
                        images: a.images && a.images.length > 0 ? a.images : (img ? [img] : []),
                      };
                    }),
                    recommendations: (template.recommendations || []).map((a: any) => {
                      if (typeof a === "string") {
                        return { title: a, description: "" };
                      }
                      return {
                        title: a.title || a.name || "",
                        description: a.description || "",
                      };
                    }),
                    meals: template.meals || [],
                    accommodation: template.accommodation || "",
                    images: template.images || [],
                  }
                : d
            ));
          }
          setShowDayTemplateModal(false);
          setLoadTemplateDayIndex(null);
        }}
      />
      {saveTemplateDayData && (
        <SaveDayTemplateModal
          open={showSaveTemplateModal}
          onClose={() => { setShowSaveTemplateModal(false); setSaveTemplateDayData(null); }}
          dayData={saveTemplateDayData}
        />
      )}
    </RoleGuard>
  );
}
