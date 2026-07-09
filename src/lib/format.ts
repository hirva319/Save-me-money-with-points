import type { CabinClass, Difficulty, RedemptionQuality } from "./types";

export function formatPoints(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}

export function formatUSD(n: number, cents = false): string {
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: cents ? 2 : 0,
  });
}

export function formatCpp(n: number): string {
  return `${n.toFixed(1)}¢`;
}

export function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatDateShort(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

export const CABIN_LABELS: Record<CabinClass, string> = {
  economy: "Economy",
  premium: "Premium Economy",
  business: "Business",
  first: "First",
};

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function monthName(month: number): string {
  return MONTHS[month - 1] ?? "";
}

export const QUALITY_META: Record<
  RedemptionQuality,
  { label: string; tone: string; dot: string }
> = {
  excellent: {
    label: "Excellent points deal",
    tone: "bg-emerald-100 text-emerald-800 border-emerald-200",
    dot: "bg-emerald-500",
  },
  good: {
    label: "Good points deal",
    tone: "bg-green-100 text-green-800 border-green-200",
    dot: "bg-green-500",
  },
  okay: {
    label: "Okay redemption",
    tone: "bg-amber-100 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
  },
  bad: {
    label: "Bad redemption",
    tone: "bg-orange-100 text-orange-800 border-orange-200",
    dot: "bg-orange-500",
  },
  "pay-cash": {
    label: "Pay cash instead",
    tone: "bg-rose-100 text-rose-800 border-rose-200",
    dot: "bg-rose-500",
  },
};

export const DIFFICULTY_META: Record<Difficulty, string> = {
  Easy: "bg-emerald-100 text-emerald-800 border-emerald-200",
  Medium: "bg-amber-100 text-amber-800 border-amber-200",
  Hard: "bg-rose-100 text-rose-800 border-rose-200",
};
