export type CoinTxType = "refund_credit" | "manual_credit" | "checkout_split" | "checkout_full";

export interface CoinLedgerEntry {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone?: string;
  type: CoinTxType;
  coins: number; // positive = issued/credited, negative = redeemed
  rupeeValue: number; // always 1 Coin = ₹1
  cashRetainedDelta: number; // real cash kept in bank on refunds
  pgFeeSavedDelta: number; // ~2% Razorpay fee saved on coin portion
  bookingRef?: string;
  packageTitle?: string;
  reason: string;
  validityMonths?: number;
  expiresAt?: string;
  whatsappAlertSent?: boolean;
  createdAt: string;
}

export interface CoinSimulationState {
  defaultValidityMonths: 12 | 18 | 24;
  whatsappAlertDaysBefore: 7 | 15 | 30;
  entries: CoinLedgerEntry[];
}

const STORAGE_KEY = "letslive_coins_simulation_v1";

function addMonthsIso(months: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return d.toISOString().split("T")[0];
}

function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

export function getInitialCoinSimulationState(): CoinSimulationState {
  return {
    defaultValidityMonths: 18,
    whatsappAlertDaysBefore: 30,
    entries: [
      {
        id: "COIN-TX-901",
        userId: "sim-user-1",
        userName: "Arjun Mehta",
        userEmail: "arjun.mehta@example.com",
        userPhone: "+91 98201 44110",
        type: "refund_credit",
        coins: 24500,
        rupeeValue: 24500,
        cashRetainedDelta: 24500,
        pgFeeSavedDelta: 0,
        bookingRef: "LLT-2026-00412",
        packageTitle: "Bali Tropical Escape (Cancelled Trip Credit)",
        reason: "Full trip credit instead of cash refund (Flight + Land rescheduling)",
        validityMonths: 12,
        expiresAt: addDaysIso(19), // Expiring soon to demo WhatsApp alert
        whatsappAlertSent: false,
        createdAt: daysAgoIso(340),
      },
      {
        id: "COIN-TX-902",
        userId: "sim-user-2",
        userName: "Sneha Kapoor",
        userEmail: "sneha.kapoor@example.com",
        userPhone: "+91 99104 77218",
        type: "refund_credit",
        coins: 28000,
        rupeeValue: 28000,
        cashRetainedDelta: 28000,
        pgFeeSavedDelta: 0,
        bookingRef: "LLT-2026-00509",
        packageTitle: "Dubai Luxury Family Package",
        reason: "Date cancellation refund converted 1:1 to Let's Live Coins",
        validityMonths: 18,
        expiresAt: addMonthsIso(14),
        whatsappAlertSent: false,
        createdAt: daysAgoIso(110),
      },
      {
        id: "COIN-TX-903",
        userId: "sim-user-2",
        userName: "Sneha Kapoor",
        userEmail: "sneha.kapoor@example.com",
        userPhone: "+91 99104 77218",
        type: "checkout_split",
        coins: -12000,
        rupeeValue: 12000,
        cashRetainedDelta: 0,
        pgFeeSavedDelta: 240,
        bookingRef: "LLT-2026-00618",
        packageTitle: "Vietnam Highlights 5N/6D (₹42,000 · Split ₹12k Coins + ₹30k Razorpay)",
        reason: "Applied ₹12,000 coins at checkout; paid ₹30,000 balance via Razorpay UPI",
        createdAt: daysAgoIso(18),
      },
      {
        id: "COIN-TX-904",
        userId: "sim-user-3",
        userName: "Rohan Kulkarni",
        userEmail: "rohan.k@example.com",
        userPhone: "+91 97650 33102",
        type: "refund_credit",
        coins: 35000,
        rupeeValue: 35000,
        cashRetainedDelta: 35000,
        pgFeeSavedDelta: 0,
        bookingRef: "LLT-2026-00388",
        packageTitle: "Kashmir Winter Honeymoon",
        reason: "Refund-to-Coins credit (Customer retained for future Kashmir trip)",
        validityMonths: 24,
        expiresAt: addMonthsIso(20),
        whatsappAlertSent: false,
        createdAt: daysAgoIso(85),
      },
      {
        id: "COIN-TX-905",
        userId: "sim-user-3",
        userName: "Rohan Kulkarni",
        userEmail: "rohan.k@example.com",
        userPhone: "+91 97650 33102",
        type: "checkout_full",
        coins: -29999,
        rupeeValue: 29999,
        cashRetainedDelta: 0,
        pgFeeSavedDelta: 600,
        bookingRef: "LLT-2026-00704",
        packageTitle: "Kerala Backwaters Express (100% Coin Payment)",
        reason: "Booked completely via Let's Live Coins · ₹0 Razorpay due · Zero PG Fee",
        createdAt: daysAgoIso(5),
      },
    ],
  };
}

export function loadCoinSimulation(): CoinSimulationState {
  if (typeof window === "undefined") return getInitialCoinSimulationState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getInitialCoinSimulationState();
    const parsed = JSON.parse(raw) as CoinSimulationState;
    if (!parsed || !Array.isArray(parsed.entries)) return getInitialCoinSimulationState();
    return parsed;
  } catch {
    return getInitialCoinSimulationState();
  }
}

export function saveCoinSimulation(state: CoinSimulationState): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function resetCoinSimulation(): CoinSimulationState {
  const initial = getInitialCoinSimulationState();
  saveCoinSimulation(initial);
  return initial;
}

export interface WalletSummary {
  userId: string;
  userName: string;
  userEmail: string;
  userPhone?: string;
  balance: number;
  totalIssued: number;
  totalRedeemed: number;
  cashRetained: number;
  nearestExpiry?: string;
  expiringSoonAmount: number;
  entries: CoinLedgerEntry[];
}

export function summarizeWallets(state: CoinSimulationState): WalletSummary[] {
  const byKey = new Map<string, WalletSummary>();

  for (const entry of state.entries) {
    const key = (entry.userEmail || entry.userId).toLowerCase();
    let cur = byKey.get(key);
    if (!cur) {
      cur = {
        userId: entry.userId,
        userName: entry.userName,
        userEmail: entry.userEmail,
        userPhone: entry.userPhone,
        balance: 0,
        totalIssued: 0,
        totalRedeemed: 0,
        cashRetained: 0,
        expiringSoonAmount: 0,
        entries: [],
      };
      byKey.set(key, cur);
    }
    cur.entries.push(entry);
    cur.balance += entry.coins;
    if (entry.coins > 0) cur.totalIssued += entry.coins;
    if (entry.coins < 0) cur.totalRedeemed += Math.abs(entry.coins);
    cur.cashRetained += entry.cashRetainedDelta || 0;
  }

  const soonCutoff = new Date();
  soonCutoff.setDate(soonCutoff.getDate() + state.whatsappAlertDaysBefore);

  for (const wallet of byKey.values()) {
    wallet.entries.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const activeCredits = wallet.entries
      .filter((e) => e.coins > 0 && e.expiresAt)
      .sort((a, b) => new Date(a.expiresAt!).getTime() - new Date(b.expiresAt!).getTime());

    if (activeCredits.length > 0 && wallet.balance > 0) {
      wallet.nearestExpiry = activeCredits[0].expiresAt;
      if (new Date(activeCredits[0].expiresAt!).getTime() <= soonCutoff.getTime()) {
        wallet.expiringSoonAmount = Math.min(wallet.balance, activeCredits[0].coins);
      }
    }
  }

  return Array.from(byKey.values()).sort((a, b) => b.balance - a.balance);
}

export function getWalletForUser(
  state: CoinSimulationState,
  user: { _id?: string; email?: string; name?: string; phone?: string }
): WalletSummary {
  const wallets = summarizeWallets(state);
  const emailLower = (user.email || "").toLowerCase();
  const matched = wallets.find(
    (w) =>
      (emailLower && w.userEmail.toLowerCase() === emailLower) ||
      (user._id && w.userId === user._id)
  );
  if (matched) return matched;
  return {
    userId: user._id || `sim-${Date.now()}`,
    userName: user.name || "Customer",
    userEmail: user.email || "customer@example.com",
    userPhone: user.phone,
    balance: 0,
    totalIssued: 0,
    totalRedeemed: 0,
    cashRetained: 0,
    expiringSoonAmount: 0,
    entries: [],
  };
}

export function computeGlobalCoinMetrics(state: CoinSimulationState) {
  let totalIssued = 0;
  let totalRedeemed = 0;
  let cashRetainedInBank = 0;
  let pgFeesSaved = 0;
  let fullCoinBookings = 0;
  let splitCoinBookings = 0;

  for (const e of state.entries) {
    if (e.coins > 0) totalIssued += e.coins;
    if (e.coins < 0) totalRedeemed += Math.abs(e.coins);
    cashRetainedInBank += e.cashRetainedDelta || 0;
    pgFeesSaved += e.pgFeeSavedDelta || 0;
    if (e.type === "checkout_full") fullCoinBookings += 1;
    if (e.type === "checkout_split") splitCoinBookings += 1;
  }

  const circulatingLiability = Math.max(0, totalIssued - totalRedeemed);
  const wallets = summarizeWallets(state);
  const expiringWallets = wallets.filter((w) => w.expiringSoonAmount > 0);

  return {
    totalIssued,
    totalRedeemed,
    circulatingLiability,
    cashRetainedInBank,
    pgFeesSaved,
    fullCoinBookings,
    splitCoinBookings,
    activeWalletsCount: wallets.filter((w) => w.balance > 0).length,
    expiringWallets,
  };
}

export function issueSimulatedCoins(
  current: CoinSimulationState,
  payload: {
    userId: string;
    userName: string;
    userEmail: string;
    userPhone?: string;
    coins: number;
    bookingRef?: string;
    packageTitle?: string;
    reason: string;
    type?: "refund_credit" | "manual_credit";
    validityMonths?: number;
  }
): CoinSimulationState {
  const months = payload.validityMonths || current.defaultValidityMonths;
  const entry: CoinLedgerEntry = {
    id: `COIN-TX-${Math.floor(1000 + Math.random() * 9000)}`,
    userId: payload.userId,
    userName: payload.userName,
    userEmail: payload.userEmail,
    userPhone: payload.userPhone,
    type: payload.type || "refund_credit",
    coins: Math.round(payload.coins),
    rupeeValue: Math.round(payload.coins),
    cashRetainedDelta: payload.type === "manual_credit" ? 0 : Math.round(payload.coins),
    pgFeeSavedDelta: 0,
    bookingRef: payload.bookingRef,
    packageTitle: payload.packageTitle,
    reason: payload.reason,
    validityMonths: months,
    expiresAt: addMonthsIso(months),
    whatsappAlertSent: false,
    createdAt: new Date().toISOString(),
  };

  const next: CoinSimulationState = {
    ...current,
    entries: [entry, ...current.entries],
  };
  saveCoinSimulation(next);
  return next;
}

export function redeemSimulatedCoins(
  current: CoinSimulationState,
  payload: {
    userId: string;
    userName: string;
    userEmail: string;
    userPhone?: string;
    coinsToUse: number;
    tripTotal: number;
    packageTitle: string;
  }
): CoinSimulationState {
  const used = Math.max(0, Math.round(payload.coinsToUse));
  const isFullCoin = used >= Math.round(payload.tripTotal);
  const pgFeeSaved = Math.round(used * 0.02); // ~2% Razorpay gateway fee avoided
  const cashPaid = Math.max(0, Math.round(payload.tripTotal) - used);

  const entry: CoinLedgerEntry = {
    id: `COIN-TX-${Math.floor(1000 + Math.random() * 9000)}`,
    userId: payload.userId,
    userName: payload.userName,
    userEmail: payload.userEmail,
    userPhone: payload.userPhone,
    type: isFullCoin ? "checkout_full" : "checkout_split",
    coins: -used,
    rupeeValue: used,
    cashRetainedDelta: 0,
    pgFeeSavedDelta: pgFeeSaved,
    bookingRef: `LLT-SIM-${Math.floor(10000 + Math.random() * 89999)}`,
    packageTitle: `${payload.packageTitle} (${isFullCoin ? "100% Coin Payment" : `Split ₹${used.toLocaleString("en-IN")} Coins + ₹${cashPaid.toLocaleString("en-IN")} Razorpay`})`,
    reason: isFullCoin
      ? "100% Coin Payment · ₹0 Razorpay due · Zero Payment Gateway Fees"
      : `Split-Payment · ₹${used.toLocaleString("en-IN")} Coins + ₹${cashPaid.toLocaleString("en-IN")} via Razorpay/UPI`,
    createdAt: new Date().toISOString(),
  };

  const next: CoinSimulationState = {
    ...current,
    entries: [entry, ...current.entries],
  };
  saveCoinSimulation(next);
  return next;
}
