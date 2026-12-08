"use client";

import { useState } from "react";
import {
  Coins,
  X,
  Landmark,
  CreditCard,
  CheckCircle2,
  Clock,
  MessageCircle,
  RotateCcw,
  Wallet,
  FlaskConical,
  ArrowUpRight,
  ArrowDownLeft,
  Sparkles,
  Plus,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  CoinSimulationState,
  WalletSummary,
  computeGlobalCoinMetrics,
  getWalletForUser,
  issueSimulatedCoins,
  loadCoinSimulation,
  redeemSimulatedCoins,
  resetCoinSimulation,
  saveCoinSimulation,
  summarizeWallets,
} from "./coinSimulation";

export function CoinsPreviewBanner({
  onReset,
}: {
  onReset?: () => void;
}) {
  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-start gap-2.5 text-xs text-amber-900">
        <div className="w-7 h-7 rounded-lg bg-amber-100 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
          <FlaskConical size={15} />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-amber-500 text-white">
              Testing · Do Not Use Yet
            </span>
            <span className="font-bold text-amber-950">
              Let&apos;s Live Coins Simulation (Not Functional Yet)
            </span>
          </div>
          <p className="text-amber-800 mt-0.5">
            Customers cannot see or use Coins yet. All balances, refund credits &amp; split-checkouts run locally as a browser test only (<span className="font-semibold">1 Coin = ₹1</span>).
          </p>
        </div>
      </div>
      {onReset && (
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer shrink-0"
        >
          <RotateCcw size={12} /> Reset Sample Ledger
        </button>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 1. REFUND-TO-COINS MODAL (Embedded inside /bookings/[id] & Finance Ledger)
 * ──────────────────────────────────────────────────────────────────────────── */
export function RefundToCoinsModal({
  userId,
  userName,
  userEmail,
  userPhone,
  bookingRef,
  packageTitle,
  defaultAmount = 15000,
  onCredited,
  onClose,
}: {
  userId: string;
  userName: string;
  userEmail: string;
  userPhone?: string;
  bookingRef?: string;
  packageTitle?: string;
  defaultAmount?: number;
  onCredited?: (nextState: CoinSimulationState) => void;
  onClose: () => void;
}) {
  const initialState = loadCoinSimulation();
  const [amount, setAmount] = useState(String(defaultAmount || 15000));
  const [validityMonths, setValidityMonths] = useState<12 | 18 | 24>(
    initialState.defaultValidityMonths
  );
  const [reason, setReason] = useState(
    bookingRef
      ? `Refund-to-Coins credit in lieu of cash refund for ${bookingRef}`
      : "Refund-to-Coins credit retained for future rebooking"
  );
  const [credited, setCredited] = useState(false);

  const numericAmount = Math.max(0, Number(amount) || 0);

  function handleIssue() {
    if (numericAmount <= 0) return;
    const latest = loadCoinSimulation();
    const next = issueSimulatedCoins(latest, {
      userId,
      userName,
      userEmail,
      userPhone,
      coins: numericAmount,
      bookingRef,
      packageTitle,
      reason,
      type: "refund_credit",
      validityMonths,
    });
    setCredited(true);
    onCredited?.(next);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Coins size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                Simulate Refund-to-Coins Credit
                <span className="px-1.5 py-0.5 rounded bg-amber-500 text-white text-[9px] font-bold uppercase tracking-wider">
                  TEST
                </span>
              </h3>
              <p className="text-[11px] text-slate-500">
                1 Coin = ₹1 · Non-functional admin test simulation only
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {credited ? (
          <div className="p-6 space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 size={24} />
            </div>
            <div>
              <h4 className="text-base font-bold text-slate-900">
                {numericAmount.toLocaleString("en-IN")} Let&apos;s Live Coins Credited (Sim)
              </h4>
              <p className="text-xs text-slate-600 mt-1">
                Credited to <strong>{userName}</strong> ({userEmail}) · Valid for {validityMonths} months.
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-900 text-left space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <Landmark size={14} className="text-emerald-700" />
                Cash Retention Impact: {formatCurrency(numericAmount)} Kept in Bank
              </p>
              <p className="text-emerald-800">
                Instead of ₹{numericAmount.toLocaleString("en-IN")} cash outflow, real funds remain in
                LetsLive Tours&apos; account and the guest is incentivized to rebook.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <div className="p-5 space-y-4">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-slate-800">{userName}</p>
                <p className="text-[11px] text-slate-500">{userEmail}</p>
                {bookingRef && (
                  <p className="text-[11px] font-mono text-cyan-700 mt-0.5">
                    Ref: {bookingRef} {packageTitle ? `· ${packageTitle}` : ""}
                  </p>
                )}
              </div>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 uppercase">
                1 Coin = ₹1
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Coins to Credit (₹ Value)
                </label>
                <input
                  type="number"
                  min="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Coin Expiry Validity
                </label>
                <select
                  value={validityMonths}
                  onChange={(e) => setValidityMonths(Number(e.target.value) as 12 | 18 | 24)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value={12}>12 Months (1 Year)</option>
                  <option value={18}>18 Months (1.5 Years)</option>
                  <option value={24}>24 Months (2 Years)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Credit Reason / Internal Note
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-900 space-y-1">
              <div className="flex justify-between font-semibold">
                <span>Cash Refund Outflow:</span>
                <span>₹0 (Retained in Bank)</span>
              </div>
              <div className="flex justify-between font-bold text-emerald-700">
                <span>Real Cash Retained:</span>
                <span>{formatCurrency(numericAmount)}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={numericAmount <= 0}
                onClick={handleIssue}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                <Coins size={14} /> Credit {numericAmount.toLocaleString("en-IN")} Coins (Sim)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 2. CUSTOMER WALLET DASHBOARD & CHECKOUT SPLIT / 100% COIN SIMULATOR MODAL
 * ──────────────────────────────────────────────────────────────────────────── */
const SAMPLE_CHECKOUT_TRIPS = [
  { label: "Vietnam 5N/6D Escape (₹42,000)", price: 42000 },
  { label: "Kerala Backwaters Express (₹22,500)", price: 22500 },
  { label: "Dubai Super Saver (₹58,000)", price: 58000 },
  { label: "Bali Short Break (₹18,000)", price: 18000 },
];

export function CoinsWalletAndCheckoutModal({
  user,
  onStateChange,
  onClose,
}: {
  user: { _id?: string; email?: string; name?: string; phone?: string };
  onStateChange?: (state: CoinSimulationState) => void;
  onClose: () => void;
}) {
  const [simState, setSimState] = useState<CoinSimulationState>(() => loadCoinSimulation());
  const [tab, setTab] = useState<"wallet" | "checkout">("wallet");
  const [showCreditForm, setShowCreditForm] = useState(false);

  const wallet: WalletSummary = getWalletForUser(simState, user);

  // Checkout simulator controls
  const [tripLabel, setTripLabel] = useState(SAMPLE_CHECKOUT_TRIPS[0].label);
  const [tripTotal, setTripTotal] = useState<number>(
    wallet.balance > 0 && wallet.balance <= 25000 ? 18000 : 42000
  );
  const [applyCoins, setApplyCoins] = useState(true);
  const maxRedeemable = Math.min(wallet.balance, tripTotal);
  const [coinsSlider, setCoinsSlider] = useState<number>(maxRedeemable);
  const [checkoutDone, setCheckoutDone] = useState<string | null>(null);

  const effectiveCoins = applyCoins ? Math.min(coinsSlider, maxRedeemable) : 0;
  const razorpayBalance = Math.max(0, tripTotal - effectiveCoins);
  const isFullCoinPay = applyCoins && effectiveCoins >= tripTotal && tripTotal > 0;
  const pgFeeSaved = Math.round(effectiveCoins * 0.02);

  function handleTripSelect(price: number, label: string) {
    setTripTotal(price);
    setTripLabel(label);
    const nextMax = Math.min(wallet.balance, price);
    setCoinsSlider(nextMax);
    setCheckoutDone(null);
  }

  function handleCompleteSimulatedBooking() {
    if (effectiveCoins <= 0) return;
    const next = redeemSimulatedCoins(simState, {
      userId: wallet.userId,
      userName: wallet.userName,
      userEmail: wallet.userEmail,
      userPhone: wallet.userPhone,
      coinsToUse: effectiveCoins,
      tripTotal,
      packageTitle: tripLabel.replace(/\s*\([^)]*\)/, ""),
    });
    setSimState(next);
    onStateChange?.(next);
    setCoinsSlider(Math.min(getWalletForUser(next, user).balance, tripTotal));
    setCheckoutDone(
      isFullCoinPay
        ? `Booked 100% via ${effectiveCoins.toLocaleString("en-IN")} Let's Live Coins! ₹0 Razorpay charge · ~₹${pgFeeSaved} PG fee saved.`
        : `Split-payment simulated: ${effectiveCoins.toLocaleString("en-IN")} Coins applied + ${formatCurrency(razorpayBalance)} via Razorpay UPI.`
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 sticky top-0 bg-white z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Wallet size={20} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                {wallet.userName} · Let&apos;s Live Coins Simulator
                <span className="px-1.5 py-0.5 rounded bg-amber-500 text-white text-[9px] font-bold uppercase tracking-wider">
                  TEST
                </span>
              </h3>
              <p className="text-xs text-slate-500">
                {wallet.userEmail} · Balance:{" "}
                <strong className="text-amber-700">
                  {wallet.balance.toLocaleString("en-IN")} Coins ({formatCurrency(wallet.balance)})
                </strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCreditForm(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold cursor-pointer"
            >
              <Plus size={13} /> Issue Refund Coins
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-5">
          <CoinsPreviewBanner />

          {/* Switcher Tabs */}
          <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-max">
            <button
              type="button"
              onClick={() => setTab("wallet")}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === "wallet" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
              }`}
            >
              <Wallet size={14} /> Customer Wallet Dashboard (Sim)
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("checkout");
                setCoinsSlider(Math.min(wallet.balance, tripTotal));
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === "checkout" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
              }`}
            >
              <CreditCard size={14} /> Checkout Split / 100% Coin Simulator
            </button>
          </div>

          {tab === "wallet" ? (
            <div className="space-y-4">
              {/* Customer-Facing Wallet Mock Preview */}
              <div className="rounded-2xl border border-cyan-200 overflow-hidden bg-white shadow-xs">
                <div
                  className="px-6 py-5 text-white flex flex-wrap items-center justify-between gap-4"
                  style={{ backgroundColor: "#004d5e" }}
                >
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-cyan-200">
                      Customer Wallet Preview (Not Visible to User Yet)
                    </p>
                    <h4 className="text-2xl font-extrabold mt-1">
                      {wallet.balance.toLocaleString("en-IN")} Let&apos;s Live Coins
                    </h4>
                    <p className="text-xs text-cyan-100 mt-0.5">
                      Equivalent Travel Credit: <strong>{formatCurrency(wallet.balance)}</strong> · 1 Coin = ₹1 on any package
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setTab("checkout");
                      setCoinsSlider(Math.min(wallet.balance, tripTotal));
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-slate-950 cursor-pointer"
                    style={{ backgroundColor: "#F5A623" }}
                  >
                    Simulate Rebook Checkout →
                  </button>
                </div>

                <div className="p-5 space-y-4">
                  {wallet.expiringSoonAmount > 0 && wallet.nearestExpiry && (
                    <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-xs text-amber-900">
                        <Clock size={15} className="text-amber-600 shrink-0" />
                        <span>
                          <strong>{wallet.expiringSoonAmount.toLocaleString("en-IN")} Coins</strong>{" "}
                          expire on <strong>{formatDate(wallet.nearestExpiry)}</strong> — Automated WhatsApp reminder alert scheduled.
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                        <MessageCircle size={11} /> WhatsApp Alert Armed
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <p className="text-slate-400 font-semibold uppercase text-[10px]">Total Issued</p>
                      <p className="text-sm font-bold text-slate-800 mt-0.5">
                        {wallet.totalIssued.toLocaleString("en-IN")} Coins
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <p className="text-slate-400 font-semibold uppercase text-[10px]">Redeemed</p>
                      <p className="text-sm font-bold text-cyan-700 mt-0.5">
                        {wallet.totalRedeemed.toLocaleString("en-IN")} Coins
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                      <p className="text-emerald-700 font-semibold uppercase text-[10px]">Cash Retained</p>
                      <p className="text-sm font-bold text-emerald-700 mt-0.5">
                        {formatCurrency(wallet.cashRetained)}
                      </p>
                    </div>
                  </div>

                  {/* Transaction History */}
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Coin Transaction History ({wallet.entries.length})
                    </p>
                    {wallet.entries.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-100">
                        No coin transactions yet for {wallet.userName}. Click <strong>Issue Refund Coins</strong> above to simulate.
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                        {wallet.entries.map((e) => (
                          <div key={e.id} className="px-4 py-3 flex items-center justify-between gap-3 bg-white">
                            <div className="flex items-start gap-3 min-w-0">
                              <div
                                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                  e.coins >= 0
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-cyan-50 text-cyan-700"
                                }`}
                              >
                                {e.coins >= 0 ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-800 truncate">
                                  {e.packageTitle || e.reason}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {e.reason} · {formatDate(e.createdAt)}
                                  {e.expiresAt ? ` · Expires ${formatDate(e.expiresAt)}` : ""}
                                </p>
                              </div>
                            </div>
                            <span
                              className={`text-xs font-extrabold whitespace-nowrap ${
                                e.coins >= 0 ? "text-emerald-700" : "text-cyan-700"
                              }`}
                            >
                              {e.coins >= 0 ? "+" : ""}
                              {e.coins.toLocaleString("en-IN")} Coins
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* CHECKOUT SPLIT & 100% COIN SIMULATOR */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 space-y-4">
                <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    1. Pick a Package / Trip Value to Simulate Checkout
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {SAMPLE_CHECKOUT_TRIPS.map((t) => (
                      <button
                        key={t.label}
                        type="button"
                        onClick={() => handleTripSelect(t.price, t.label)}
                        className={`p-2.5 rounded-lg border text-left text-xs font-semibold cursor-pointer ${
                          tripTotal === t.price
                            ? "border-cyan-500 bg-cyan-50 text-cyan-900"
                            : "border-slate-200 hover:bg-slate-50 text-slate-700"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Or Enter Custom Package Total (₹)
                    </label>
                    <input
                      type="number"
                      min="1000"
                      value={tripTotal}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        setTripTotal(val);
                        setTripLabel("Custom Package Booking");
                        setCoinsSlider(Math.min(wallet.balance, val));
                        setCheckoutDone(null);
                      }}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-bold"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-900 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={applyCoins}
                        disabled={wallet.balance <= 0}
                        onChange={(e) => setApplyCoins(e.target.checked)}
                        className="w-4 h-4 rounded accent-amber-600"
                      />
                      Apply Let&apos;s Live Coins at Checkout
                    </label>
                    <span className="text-xs font-bold text-amber-800">
                      Available: {wallet.balance.toLocaleString("en-IN")} Coins
                    </span>
                  </div>

                  {applyCoins && wallet.balance > 0 ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-600">
                        <span>Coins Applied: <strong>{effectiveCoins.toLocaleString("en-IN")} Coins</strong></span>
                        <button
                          type="button"
                          onClick={() => setCoinsSlider(maxRedeemable)}
                          className="text-cyan-700 font-bold hover:underline cursor-pointer"
                        >
                          Use Max ({maxRedeemable.toLocaleString("en-IN")})
                        </button>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={maxRedeemable}
                        step={1}
                        value={Math.min(coinsSlider, maxRedeemable)}
                        onChange={(e) => {
                          setCoinsSlider(Number(e.target.value));
                          setCheckoutDone(null);
                        }}
                        className="w-full accent-amber-600 cursor-pointer"
                      />
                    </div>
                  ) : wallet.balance <= 0 ? (
                    <p className="text-xs text-slate-500">
                      Wallet balance is 0 Coins. Click <strong>Issue Refund Coins</strong> above first to test checkout redemption.
                    </p>
                  ) : null}
                </div>
              </div>

              {/* Right Checkout Summary Card */}
              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Live Checkout Breakdown
                  </p>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Trip Package Price</span>
                      <span className="font-bold text-slate-900">{formatCurrency(tripTotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-amber-700 font-medium">Let&apos;s Live Coins Applied</span>
                      <span className="font-bold text-amber-700">
                        -{formatCurrency(effectiveCoins)}
                      </span>
                    </div>
                    <div className="border-t border-slate-200 pt-2 flex justify-between text-sm">
                      <span className="font-bold text-slate-900">Razorpay / UPI Due</span>
                      <span className={`font-extrabold ${isFullCoinPay ? "text-emerald-700" : "text-slate-900"}`}>
                        {formatCurrency(razorpayBalance)}
                      </span>
                    </div>
                  </div>

                  {isFullCoinPay ? (
                    <div className="rounded-xl bg-emerald-100 border border-emerald-300 p-3 text-xs text-emerald-900 space-y-1">
                      <p className="font-bold flex items-center gap-1.5">
                        <Sparkles size={14} /> 100% Coin Payment Unlocked!
                      </p>
                      <p>
                        Booking completes instantaneously with <strong>₹0 payment gateway fees</strong> (~{formatCurrency(pgFeeSaved)} saved).
                      </p>
                    </div>
                  ) : effectiveCoins > 0 ? (
                    <div className="rounded-xl bg-cyan-50 border border-cyan-200 p-3 text-xs text-cyan-900">
                      <strong>Split-Payment Mode:</strong> Customer uses {effectiveCoins.toLocaleString("en-IN")} Coins + pays remaining {formatCurrency(razorpayBalance)} via Razorpay UPI (~{formatCurrency(pgFeeSaved)} PG fee saved).
                    </div>
                  ) : null}

                  {checkoutDone && (
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800 font-semibold">
                      {checkoutDone}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={effectiveCoins <= 0}
                    onClick={handleCompleteSimulatedBooking}
                    className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
                    style={{ backgroundColor: isFullCoinPay ? "#059669" : "#004d5e" }}
                  >
                    {isFullCoinPay
                      ? "Complete 100% Coin Booking Instantly (Sim)"
                      : `Simulate Checkout (${formatCurrency(effectiveCoins)} Coins + ${formatCurrency(razorpayBalance)} UPI)`}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {showCreditForm && (
        <RefundToCoinsModal
          userId={wallet.userId}
          userName={wallet.userName}
          userEmail={wallet.userEmail}
          userPhone={wallet.userPhone}
          onCredited={(next) => {
            setSimState(next);
            onStateChange?.(next);
          }}
          onClose={() => setShowCreditForm(false)}
        />
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 3. ADMIN WALLET LEDGER PANEL (Embedded inside /operations/finance)
 * ──────────────────────────────────────────────────────────────────────────── */
export function AdminCoinsLedgerPanel() {
  const [simState, setSimState] = useState<CoinSimulationState>(() => loadCoinSimulation());
  const [selectedWallet, setSelectedWallet] = useState<WalletSummary | null>(null);
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [whatsappPreview, setWhatsappPreview] = useState<{ wallet: WalletSummary; sent: boolean } | null>(null);

  const metrics = computeGlobalCoinMetrics(simState);
  const wallets = summarizeWallets(simState);

  function updateConfig(
    patch: Partial<Pick<CoinSimulationState, "defaultValidityMonths" | "whatsappAlertDaysBefore">>
  ) {
    const next = { ...simState, ...patch };
    setSimState(next);
    saveCoinSimulation(next);
  }

  function handleSendWhatsappReminder(wallet: WalletSummary) {
    const nextEntries = simState.entries.map((e) =>
      e.userEmail.toLowerCase() === wallet.userEmail.toLowerCase() && e.coins > 0 && e.expiresAt
        ? { ...e, whatsappAlertSent: true }
        : e
    );
    const next = { ...simState, entries: nextEntries };
    setSimState(next);
    saveCoinSimulation(next);
    setWhatsappPreview({ wallet, sent: true });
  }

  return (
    <div className="space-y-6">
      <CoinsPreviewBanner
        onReset={() => {
          setSimState(resetCoinSimulation());
          setWhatsappPreview(null);
        }}
      />

      {/* 4 Liability & Cash Retention KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
              <Landmark size={18} />
            </div>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Cash Retained in Bank</p>
          </div>
          <p className="text-xl font-bold text-emerald-600">
            {formatCurrency(metrics.cashRetainedInBank)}
          </p>
          <p className="text-[10px] text-slate-400 mt-1">Refund outflows kept inside LetsLive</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600">
              <Coins size={18} />
            </div>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Circulating Coin Liability</p>
          </div>
          <p className="text-xl font-bold text-amber-600">
            {metrics.circulatingLiability.toLocaleString("en-IN")} Coins
          </p>
          <p className="text-[10px] text-slate-400 mt-1">
            ₹{metrics.circulatingLiability.toLocaleString("en-IN")} active across {metrics.activeWalletsCount} wallets
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 rounded-lg bg-cyan-50 flex items-center justify-center text-cyan-600">
              <Wallet size={18} />
            </div>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Issued vs Redeemed</p>
          </div>
          <p className="text-xl font-bold text-slate-800">
            {metrics.totalRedeemed.toLocaleString("en-IN")} / {metrics.totalIssued.toLocaleString("en-IN")}
          </p>
          <p className="text-[10px] text-slate-400 mt-1">
            {metrics.splitCoinBookings} split · {metrics.fullCoinBookings} 100% coin bookings
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
              <Sparkles size={18} />
            </div>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Gateway Fees Saved</p>
          </div>
          <p className="text-xl font-bold text-indigo-600">
            {formatCurrency(metrics.pgFeesSaved)}
          </p>
          <p className="text-[10px] text-slate-400 mt-1">~2% Razorpay fee avoided on coin spend</p>
        </div>
      </div>

      {/* Expiry Configuration + Automated WhatsApp Reminder Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Clock size={16} className="text-amber-600" />
              Coin Expiry Policy (Configurable)
            </h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
              1 Coin = ₹1
            </span>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Default Validity Period on New Refunds
              </label>
              <div className="grid grid-cols-3 gap-2">
                {([12, 18, 24] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => updateConfig({ defaultValidityMonths: m })}
                    className={`py-2 rounded-lg text-xs font-bold border cursor-pointer ${
                      simState.defaultValidityMonths === m
                        ? "bg-amber-50 border-amber-400 text-amber-900"
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {m} Months
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Auto WhatsApp Alert Lead Time
              </label>
              <select
                value={simState.whatsappAlertDaysBefore}
                onChange={(e) =>
                  updateConfig({ whatsappAlertDaysBefore: Number(e.target.value) as 7 | 15 | 30 })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-semibold bg-white"
              >
                <option value={30}>30 Days Before Expiry</option>
                <option value={15}>15 Days Before Expiry</option>
                <option value={7}>7 Days Before Expiry</option>
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowRefundModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold cursor-pointer"
            >
              <Plus size={14} /> Manual Refund-to-Coins Credit
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <MessageCircle size={16} className="text-emerald-600" />
              Expiring Coins &amp; WhatsApp Alert Queue ({metrics.expiringWallets.length})
            </h2>
            <span className="text-[11px] text-slate-400">
              Within {simState.whatsappAlertDaysBefore} days
            </span>
          </div>

          {metrics.expiringWallets.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-xl">
              No coins expiring within {simState.whatsappAlertDaysBefore} days.
            </div>
          ) : (
            <div className="space-y-2.5">
              {metrics.expiringWallets.map((w) => {
                const alreadySent = w.entries.some((e) => e.whatsappAlertSent);
                return (
                  <div
                    key={w.userEmail}
                    className="rounded-xl border border-amber-200 bg-amber-50/40 p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        {w.userName} ·{" "}
                        <span className="text-amber-700">
                          {w.expiringSoonAmount.toLocaleString("en-IN")} Coins expiring
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {w.userPhone || w.userEmail} · Expires{" "}
                        {w.nearestExpiry ? formatDate(w.nearestExpiry) : "Soon"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSendWhatsappReminder(w)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        alreadySent
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-emerald-600 text-white hover:bg-emerald-700"
                      }`}
                    >
                      <MessageCircle size={12} />
                      {alreadySent ? "WhatsApp Preview Sent" : "Trigger WhatsApp Alert (Sim)"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {whatsappPreview && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-950 space-y-1">
              <p className="font-bold text-emerald-800">
                Simulated WhatsApp Template to {whatsappPreview.wallet.userPhone || whatsappPreview.wallet.userEmail}:
              </p>
              <p className="italic text-emerald-900">
                &ldquo;Hi {whatsappPreview.wallet.userName}, your {whatsappPreview.wallet.expiringSoonAmount.toLocaleString("en-IN")} Let&apos;s Live Coins (worth ₹{whatsappPreview.wallet.expiringSoonAmount.toLocaleString("en-IN")}) expire on {whatsappPreview.wallet.nearestExpiry ? formatDate(whatsappPreview.wallet.nearestExpiry) : "soon"}! Apply them at checkout on letslivetours.com to save up to 100% on your next holiday.&rdquo;
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Customer Wallets Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-800">
            Customer Coin Wallets &amp; Liability Breakdown ({wallets.length})
          </h3>
          <span className="text-xs text-slate-400">
            Click &ldquo;Wallet &amp; Checkout Sim&rdquo; to preview customer portal
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Live Coin Balance</th>
                <th className="px-5 py-3">Issued / Redeemed</th>
                <th className="px-5 py-3">Cash Retained</th>
                <th className="px-5 py-3">Nearest Expiry</th>
                <th className="px-5 py-3 text-right">Simulator</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {wallets.map((w) => (
                <tr key={w.userEmail} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5">
                    <p className="font-bold text-slate-800">{w.userName}</p>
                    <p className="text-slate-400">{w.userEmail}</p>
                  </td>
                  <td className="px-5 py-3.5 font-extrabold text-amber-700">
                    {w.balance.toLocaleString("en-IN")} Coins ({formatCurrency(w.balance)})
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    +{w.totalIssued.toLocaleString("en-IN")} / -{w.totalRedeemed.toLocaleString("en-IN")}
                  </td>
                  <td className="px-5 py-3.5 font-bold text-emerald-700">
                    {formatCurrency(w.cashRetained)}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {w.nearestExpiry ? formatDate(w.nearestExpiry) : "—"}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedWallet(w)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-50 text-cyan-700 hover:bg-cyan-100 font-bold cursor-pointer"
                    >
                      <Wallet size={13} /> Wallet &amp; Checkout Sim
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Ledger Entries Feed */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-800">
            Admin Coin Transaction Ledger ({simState.entries.length})
          </h3>
        </div>
        <div className="divide-y divide-slate-100">
          {simState.entries.map((e) => (
            <div key={e.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-slate-500">{e.id}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      e.type === "refund_credit"
                        ? "bg-emerald-100 text-emerald-700"
                        : e.type === "checkout_full"
                        ? "bg-indigo-100 text-indigo-700"
                        : "bg-cyan-100 text-cyan-700"
                    }`}
                  >
                    {e.type.replace("_", " ")}
                  </span>
                  <span className="font-bold text-slate-800">{e.userName}</span>
                </div>
                <p className="text-slate-500 mt-0.5">{e.packageTitle || e.reason}</p>
              </div>
              <div className="text-right">
                <p className={`font-extrabold ${e.coins >= 0 ? "text-emerald-700" : "text-cyan-700"}`}>
                  {e.coins >= 0 ? "+" : ""}
                  {e.coins.toLocaleString("en-IN")} Coins
                </p>
                <p className="text-[10px] text-slate-400">{formatDate(e.createdAt)}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {selectedWallet && (
        <CoinsWalletAndCheckoutModal
          user={{
            _id: selectedWallet.userId,
            name: selectedWallet.userName,
            email: selectedWallet.userEmail,
            phone: selectedWallet.userPhone,
          }}
          onStateChange={(next) => setSimState(next)}
          onClose={() => setSelectedWallet(null)}
        />
      )}

      {showRefundModal && (
        <RefundToCoinsModal
          userId="sim-custom-guest"
          userName="Priya Sharma (Demo)"
          userEmail="priya.sharma@example.com"
          userPhone="+91 98112 55440"
          bookingRef="LLT-2026-00812"
          packageTitle="Thailand Island Hopper"
          defaultAmount={20000}
          onCredited={(next) => setSimState(next)}
          onClose={() => setShowRefundModal(false)}
        />
      )}
    </div>
  );
}
