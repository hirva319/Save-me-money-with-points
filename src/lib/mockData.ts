import type {
  AwardDeal,
  CabinClass,
  CashFare,
  ProgramId,
  TripType,
} from "./types";

// -----------------------------------------------------------------------------
// Deterministic mock data generator.
//
// Real award/cash pricing is spiky and date-dependent, which is exactly what
// makes the "best time to travel" calendar interesting. Rather than hand-write
// thousands of rows, we seed a deterministic pseudo-random generator per
// (route + date + cabin) so the same query always returns the same numbers —
// critical for stable server/client rendering — while still producing lifelike
// day-to-day variation. Mirrors the `mock_award_deals` / `mock_cash_fares`
// tables, which can be seeded from this generator (see supabase/seed.sql).
// -----------------------------------------------------------------------------

interface AwardTemplate {
  program: ProgramId;
  carrier: string;
  /** Economy one-way points baseline; scaled by cabin + seasonality. */
  basePoints: number;
  /** Cash taxes & fees baseline (USD) for economy; scaled by cabin. */
  baseTaxes: number;
  note?: string;
}

interface RouteConfig {
  origin: string;
  destination: string;
  /** Economy one-way cash baseline in USD; scaled by cabin + seasonality. */
  baseCash: number;
  awards: AwardTemplate[];
}

// Cabin multipliers applied on top of the economy baselines.
const CASH_CABIN_MULT: Record<CabinClass, number> = {
  economy: 1,
  premium: 1.9,
  business: 3.4,
  first: 6.0,
};

const POINTS_CABIN_MULT: Record<CabinClass, number> = {
  economy: 1,
  premium: 1.55,
  business: 2.25,
  first: 3.4,
};

// -----------------------------------------------------------------------------
// Route catalog for the 8 seeded markets (both directions supported).
// -----------------------------------------------------------------------------
const ROUTES: RouteConfig[] = [
  {
    origin: "AUS",
    destination: "NRT",
    baseCash: 1150,
    awards: [
      { program: "aeroplan", carrier: "ANA", basePoints: 42000, baseTaxes: 42, note: "No fuel surcharges via Aeroplan." },
      { program: "united", carrier: "United", basePoints: 40000, baseTaxes: 40 },
      { program: "virgin-atlantic", carrier: "ANA", basePoints: 47500, baseTaxes: 200, note: "ANA sweet spot in premium cabins." },
      { program: "flying-blue", carrier: "Air France", basePoints: 55000, baseTaxes: 120 },
    ],
  },
  {
    origin: "IAH",
    destination: "AMD",
    baseCash: 1320,
    awards: [
      { program: "qatar-avios", carrier: "Qatar Airways", basePoints: 47500, baseTaxes: 180, note: "Qsuite business class via Doha." },
      { program: "emirates", carrier: "Emirates", basePoints: 52500, baseTaxes: 380, note: "High fuel surcharges on Emirates." },
      { program: "united", carrier: "United", basePoints: 45000, baseTaxes: 60 },
      { program: "flying-blue", carrier: "KLM", basePoints: 50000, baseTaxes: 210 },
    ],
  },
  {
    origin: "AUS",
    destination: "MAD",
    baseCash: 620,
    awards: [
      { program: "flying-blue", carrier: "Air France", basePoints: 25000, baseTaxes: 120, note: "Frequent Promo Rewards to Spain." },
      { program: "aeroplan", carrier: "Lufthansa", basePoints: 35000, baseTaxes: 90 },
      { program: "united", carrier: "United", basePoints: 33000, baseTaxes: 45 },
      { program: "ba-avios", carrier: "Iberia", basePoints: 34000, baseTaxes: 150, note: "Off-peak Iberia awards can be very cheap." },
    ],
  },
  {
    origin: "AUS",
    destination: "SJO",
    baseCash: 340,
    awards: [
      { program: "united", carrier: "United", basePoints: 17500, baseTaxes: 40 },
      { program: "aeroplan", carrier: "United", basePoints: 20000, baseTaxes: 38 },
      { program: "ba-avios", carrier: "American", basePoints: 15000, baseTaxes: 30, note: "Short-haul Avios sweet spot." },
      { program: "aadvantage", carrier: "American", basePoints: 17500, baseTaxes: 25 },
    ],
  },
  {
    origin: "AUS",
    destination: "LIS",
    baseCash: 560,
    awards: [
      { program: "flying-blue", carrier: "TAP / Air France", basePoints: 25000, baseTaxes: 110, note: "Watch for TAP & Flying Blue promos." },
      { program: "united", carrier: "United", basePoints: 33000, baseTaxes: 45 },
      { program: "aeroplan", carrier: "Lufthansa", basePoints: 35000, baseTaxes: 95 },
      { program: "virgin-atlantic", carrier: "Virgin", basePoints: 30000, baseTaxes: 260 },
    ],
  },
  {
    origin: "IAH",
    destination: "DXB",
    baseCash: 980,
    awards: [
      { program: "aeroplan", carrier: "United / Lufthansa", basePoints: 45000, baseTaxes: 80 },
      { program: "emirates", carrier: "Emirates", basePoints: 50000, baseTaxes: 420, note: "Fly Emirates metal but high surcharges." },
      { program: "qatar-avios", carrier: "Qatar Airways", basePoints: 47500, baseTaxes: 160, note: "Qsuite via Doha." },
      { program: "united", carrier: "United", basePoints: 42500, baseTaxes: 55 },
    ],
  },
  {
    origin: "AUS",
    destination: "JFK",
    baseCash: 210,
    awards: [
      { program: "southwest", carrier: "Southwest", basePoints: 14000, baseTaxes: 6, note: "Cash-based, no change fees." },
      { program: "united", carrier: "United", basePoints: 12500, baseTaxes: 6 },
      { program: "ba-avios", carrier: "American", basePoints: 11000, baseTaxes: 6, note: "Avios short-haul sweet spot." },
      { program: "aadvantage", carrier: "American", basePoints: 12500, baseTaxes: 6 },
    ],
  },
  {
    origin: "AUS",
    destination: "LHR",
    baseCash: 680,
    awards: [
      { program: "aeroplan", carrier: "Lufthansa / United", basePoints: 35000, baseTaxes: 90, note: "Avoids UK departure taxes on the return." },
      { program: "virgin-atlantic", carrier: "Virgin Atlantic", basePoints: 32500, baseTaxes: 290, note: "High UK Air Passenger Duty." },
      { program: "ba-avios", carrier: "British Airways", basePoints: 33000, baseTaxes: 350, note: "Notoriously high surcharges out of LHR." },
      { program: "united", carrier: "United", basePoints: 34000, baseTaxes: 45 },
    ],
  },
];

function findRoute(origin: string, destination: string): RouteConfig | undefined {
  const o = origin.toUpperCase();
  const d = destination.toUpperCase();
  return ROUTES.find(
    (r) =>
      (r.origin === o && r.destination === d) ||
      (r.origin === d && r.destination === o),
  );
}

/** Cheap, stable string hash -> unsigned 32-bit int. */
function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministic float in [0, 1) seeded by an arbitrary string. */
function seededUnit(seed: string): number {
  return (hashString(seed) % 100000) / 100000;
}

/**
 * Seasonal + weekday demand factor. Summer and the winter holidays are pricier;
 * mid-week is cheaper than weekends. Returns a multiplier around ~1.0.
 */
function seasonalityFactor(date: Date): number {
  const month = date.getMonth() + 1; // 1-12
  const dow = date.getDay(); // 0 Sun ... 6 Sat
  const peakMonths: Record<number, number> = {
    6: 1.28,
    7: 1.35,
    8: 1.3,
    12: 1.32,
    1: 1.05,
    3: 1.12, // spring break
  };
  const seasonal = peakMonths[month] ?? 0.92 + (month % 3) * 0.03;
  const weekend = dow === 5 || dow === 0 ? 1.12 : dow === 6 ? 1.08 : 0.97;
  return seasonal * weekend;
}

function round(n: number, step: number): number {
  return Math.round(n / step) * step;
}

function toISO(date: Date): string {
  return date.toISOString().slice(0, 10);
}

// -----------------------------------------------------------------------------
// Public generators
// -----------------------------------------------------------------------------

export function generateCashFare(
  origin: string,
  destination: string,
  date: string,
  cabin: CabinClass,
  tripType: TripType,
): CashFare | null {
  const route = findRoute(origin, destination);
  if (!route) return null;
  const d = new Date(`${date}T00:00:00Z`);
  const season = seasonalityFactor(d);
  const jitter = 0.85 + seededUnit(`cash:${route.origin}${route.destination}${date}${cabin}`) * 0.4;
  const legMult = tripType === "round-trip" ? 2 : 1;
  const price = round(route.baseCash * CASH_CABIN_MULT[cabin] * season * jitter * legMult, 5);
  const carrier = route.awards[0]?.carrier ?? "Multiple";
  return {
    id: `cash:${route.origin}-${route.destination}:${date}:${cabin}:${tripType}`,
    origin: origin.toUpperCase(),
    destination: destination.toUpperCase(),
    date,
    returnDate: tripType === "round-trip" ? addDaysISO(date, 9) : undefined,
    cabin,
    tripType,
    price,
    carrier,
  };
}

export function generateAwardDeals(
  origin: string,
  destination: string,
  date: string,
  cabin: CabinClass,
  tripType: TripType,
): AwardDeal[] {
  const route = findRoute(origin, destination);
  if (!route) return [];
  const d = new Date(`${date}T00:00:00Z`);
  const season = seasonalityFactor(d);
  const legMult = tripType === "round-trip" ? 2 : 1;

  return route.awards
    .map((tpl): AwardDeal | null => {
      const seed = `award:${route.origin}${route.destination}${date}${cabin}${tpl.program}`;
      const u = seededUnit(seed);
      // Award saver space is either available or not. Simulate ~20% of program
      // /date combos having no saver space so the calendar has "pay cash" days.
      const available = u > 0.2;
      if (!available) return null;
      // Points move less than cash but still flex with demand/availability.
      const pointsJitter = 0.9 + seededUnit(`p${seed}`) * 0.35;
      const pointsSeason = 0.9 + (season - 0.92) * 0.5;
      const points = round(
        tpl.basePoints * POINTS_CABIN_MULT[cabin] * pointsSeason * pointsJitter * legMult,
        500,
      );
      const taxes = round(tpl.baseTaxes * (cabin === "economy" ? 1 : 1.4) * legMult, 1);
      return {
        id: `award:${route.origin}-${route.destination}:${date}:${cabin}:${tpl.program}:${tripType}`,
        origin: origin.toUpperCase(),
        destination: destination.toUpperCase(),
        date,
        returnDate: tripType === "round-trip" ? addDaysISO(date, 9) : undefined,
        cabin,
        tripType,
        program: tpl.program,
        pointsRequired: points,
        taxesAndFees: taxes,
        carrier: tpl.carrier,
        note: tpl.note,
      };
    })
    .filter((x): x is AwardDeal => x !== null);
}

export function addDaysISO(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return toISO(d);
}

/** All dates (YYYY-MM-DD) in a given month, e.g. month=11 -> November of `year`. */
export function datesInMonth(year: number, month: number): string[] {
  const out: string[] = [];
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  for (let day = 1; day <= days; day++) {
    out.push(`${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`);
  }
  return out;
}

/** A handful of representative outbound dates spread across a month. */
export function sampleDatesInMonth(year: number, month: number, count = 6): string[] {
  const all = datesInMonth(year, month);
  const step = Math.max(1, Math.floor(all.length / count));
  const out: string[] = [];
  for (let i = 3; i < all.length && out.length < count; i += step) {
    out.push(all[i]);
  }
  return out;
}

export { ROUTES, findRoute };
