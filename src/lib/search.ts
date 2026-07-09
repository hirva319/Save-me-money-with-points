import { getDestination, DESTINATIONS } from "./destinations";
import { addDaysISO, sampleDatesInMonth } from "./mockData";
import { getFlightDataProvider } from "./providers";
import {
  buildCalendarDay,
  findBestTravelDates,
  rankBookingOptions,
} from "./recommendation/engine";
import type {
  BookingOption,
  CabinClass,
  CalendarDay,
  CashFare,
  Destination,
  DreamTrip,
  FlightSearchParams,
  PointBalances,
  TripType,
  TripVibe,
} from "./types";

// -----------------------------------------------------------------------------
// Orchestration layer: combines the data provider with the recommendation
// engine to power each page. Pages call these functions and never touch the
// provider or engine internals directly.
// -----------------------------------------------------------------------------

/** The app operates against a fixed "current" year for stable mock data. */
export const PLANNING_YEAR = 2026;

export interface FlightSearchResult {
  params: FlightSearchParams;
  chosenDate: string;
  returnDate?: string;
  cashFare?: CashFare;
  options: BookingOption[];
  bestByCategory: ReturnType<typeof rankBookingOptions>["bestByCategory"];
  cashPrice: number;
  /** Populated for flexible-month searches to compare best vs worst dates. */
  flexNote?: string;
}

async function priceOneDate(
  origin: string,
  destination: string,
  date: string,
  cabin: CabinClass,
  tripType: TripType,
  balances: PointBalances,
  travelers: number,
  preferredPrograms: FlightSearchParams["preferredPrograms"],
) {
  const provider = getFlightDataProvider();
  const query = { origin, destination, date, cabin, tripType };
  const [cashFares, deals] = await Promise.all([
    provider.searchCashFares(query),
    provider.searchAwardDeals(query),
  ]);
  const cashFare = cashFares[0];
  const cashPerTraveler = cashFare?.price ?? 0;
  const ranking = rankBookingOptions(
    deals,
    cashPerTraveler,
    balances,
    travelers,
    preferredPrograms ?? [],
  );
  return { cashFare, ranking };
}

export async function runFlightSearch(
  params: FlightSearchParams,
): Promise<FlightSearchResult> {
  const {
    origin,
    destination,
    cabin,
    tripType,
    travelers,
    balances,
    preferredPrograms,
  } = params;

  // Flexible month: score several candidate dates and keep the best one.
  if (params.flexibleMonth) {
    const dates = sampleDatesInMonth(PLANNING_YEAR, params.flexibleMonth, 8);
    const scored = await Promise.all(
      dates.map(async (date) => {
        const { cashFare, ranking } = await priceOneDate(
          origin,
          destination,
          date,
          cabin,
          tripType,
          balances,
          travelers,
          preferredPrograms,
        );
        const best = ranking.bestByCategory["best-points"] ?? ranking.options[0];
        return { date, cashFare, ranking, best };
      }),
    );
    const usable = scored.filter((s) => s.best);
    usable.sort((a, b) => (b.best?.saveScore ?? 0) - (a.best?.saveScore ?? 0));
    const winner = usable[0] ?? scored[0];

    let flexNote: string | undefined;
    if (usable.length > 1) {
      const best = usable[0];
      const worst = usable[usable.length - 1];
      const ptsDiff = (worst.best?.pointsRequired ?? 0) - (best.best?.pointsRequired ?? 0);
      if (ptsDiff > 0) {
        flexNote = `Traveling around ${best.date} instead of ${worst.date} saves about ${ptsDiff.toLocaleString(
          "en-US",
        )} points.`;
      }
    }

    return {
      params,
      chosenDate: winner.date,
      returnDate: tripType === "round-trip" ? addDaysISO(winner.date, 9) : undefined,
      cashFare: winner.cashFare,
      options: winner.ranking.options,
      bestByCategory: winner.ranking.bestByCategory,
      cashPrice: winner.ranking.cashPrice,
      flexNote,
    };
  }

  // Exact date.
  const date = params.date ?? defaultOutboundDate();
  const { cashFare, ranking } = await priceOneDate(
    origin,
    destination,
    date,
    cabin,
    tripType,
    balances,
    travelers,
    preferredPrograms,
  );
  return {
    params,
    chosenDate: date,
    returnDate: tripType === "round-trip" ? addDaysISO(date, 9) : params.returnDate,
    cashFare,
    options: ranking.options,
    bestByCategory: ranking.bestByCategory,
    cashPrice: ranking.cashPrice,
  };
}

// -----------------------------------------------------------------------------
// Calendar (Best Time to Travel)
// -----------------------------------------------------------------------------

export interface CalendarResult {
  days: CalendarDay[];
  bestDates: CalendarDay[];
  month: number;
  year: number;
}

export async function buildTravelCalendar(params: {
  origin: string;
  destination: string;
  month: number;
  cabin: CabinClass;
  travelers: number;
  balances: PointBalances;
  tripType?: TripType;
}): Promise<CalendarResult> {
  const provider = getFlightDataProvider();
  const tripType = params.tripType ?? "round-trip";
  const dates = enumerateMonth(PLANNING_YEAR, params.month);

  const days = await Promise.all(
    dates.map(async (date) => {
      const query = {
        origin: params.origin,
        destination: params.destination,
        date,
        cabin: params.cabin,
        tripType,
      };
      const [cashFares, deals] = await Promise.all([
        provider.searchCashFares(query),
        provider.searchAwardDeals(query),
      ]);
      const cashPerTraveler = cashFares[0]?.price ?? 0;
      return buildCalendarDay(date, deals, cashPerTraveler, params.balances, params.travelers);
    }),
  );

  const validDays = days.filter((d): d is CalendarDay => d !== null);
  return {
    days: validDays,
    bestDates: findBestTravelDates(validDays, 3),
    month: params.month,
    year: PLANNING_YEAR,
  };
}

// -----------------------------------------------------------------------------
// Dream Trip Finder
// -----------------------------------------------------------------------------

export interface DreamTripParams {
  origin: string;
  month: number;
  vibe?: TripVibe;
  days: number;
  balances: PointBalances;
  cabin?: CabinClass;
  travelers?: number;
}

export async function findDreamTrips(params: DreamTripParams): Promise<DreamTrip[]> {
  const cabin = params.cabin ?? "economy";
  const travelers = params.travelers ?? 1;
  const date = sampleDatesInMonth(PLANNING_YEAR, params.month, 3)[1];

  const candidates = DESTINATIONS.filter((d) => {
    if (params.vibe && !d.vibes.includes(params.vibe)) return false;
    return true;
  });

  const trips = await Promise.all(
    candidates.map(async (destination) => {
      const { ranking } = await priceOneDate(
        params.origin,
        destination.airport,
        date,
        cabin,
        "round-trip",
        params.balances,
        travelers,
        [],
      );
      const best = ranking.bestByCategory["best-points"] ?? ranking.options[0];
      if (!best) return null;
      const seasonalityScore = destination.bestMonths.includes(params.month) ? 1 : 0.4;
      return {
        destination,
        bestOption: best,
        hasEnoughPoints: best.hasEnoughPoints,
        seasonalityScore,
        summary: buildDreamSummary(destination, best, params.month),
      } satisfies DreamTrip;
    }),
  );

  const valid = trips.filter((t): t is DreamTrip => t !== null);
  valid.sort((a, b) => {
    // Enough points first, then value, then seasonality.
    if (a.hasEnoughPoints !== b.hasEnoughPoints) return a.hasEnoughPoints ? -1 : 1;
    const scoreDiff = b.bestOption.saveScore - a.bestOption.saveScore;
    if (Math.abs(scoreDiff) > 4) return scoreDiff;
    return b.seasonalityScore - a.seasonalityScore;
  });
  return valid;
}

function buildDreamSummary(
  destination: Destination,
  option: BookingOption,
  month: number,
): string {
  const inSeason = destination.bestMonths.includes(month);
  const seasonNote = inSeason
    ? "It's a great time of year to visit."
    : "Note this is outside the ideal season, so weather and crowds may vary.";
  if (option.recommendCash) {
    return `${destination.city} has affordable cash fares right now — save your points and pay cash. ${seasonNote}`;
  }
  return `${destination.city}, ${destination.country}: ${option.centsPerPoint.toFixed(
    1,
  )}¢ per point using ${option.transferFrom ? "a transfer to " : ""}${
    option.carrier
  }. ${seasonNote}`;
}

// -----------------------------------------------------------------------------
// Date utilities
// -----------------------------------------------------------------------------

function enumerateMonth(year: number, month: number): string[] {
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const out: string[] = [];
  for (let d = 1; d <= days; d++) {
    out.push(`${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
  }
  return out;
}

export function defaultOutboundDate(): string {
  // A comfortable ~2 months out, within the planning year.
  return `${PLANNING_YEAR}-11-05`;
}

// -----------------------------------------------------------------------------
// Dashboard opportunities: a curated set of featured searches surfaced on the
// home page as "best current opportunities" and "you could save money by…".
// -----------------------------------------------------------------------------

export interface Opportunity {
  origin: string;
  destination: string;
  cabin: CabinClass;
  month: number;
  chosenDate: string;
  option: BookingOption;
  cashPrice: number;
}

const FEATURED: { origin: string; destination: string; cabin: CabinClass; month: number }[] = [
  { origin: "AUS", destination: "NRT", cabin: "business", month: 11 },
  { origin: "IAH", destination: "DXB", cabin: "business", month: 11 },
  { origin: "AUS", destination: "LIS", cabin: "economy", month: 5 },
  { origin: "AUS", destination: "MAD", cabin: "economy", month: 5 },
  { origin: "IAH", destination: "AMD", cabin: "business", month: 12 },
  { origin: "AUS", destination: "SJO", cabin: "economy", month: 2 },
  { origin: "AUS", destination: "LHR", cabin: "business", month: 9 },
  { origin: "AUS", destination: "JFK", cabin: "economy", month: 10 },
];

export async function getBestOpportunities(
  balances: PointBalances,
  travelers = 1,
): Promise<Opportunity[]> {
  const results = await Promise.all(
    FEATURED.map(async (f) => {
      const date = sampleDatesInMonth(PLANNING_YEAR, f.month, 3)[1];
      const { ranking } = await priceOneDate(
        f.origin,
        f.destination,
        date,
        f.cabin,
        "round-trip",
        balances,
        travelers,
        [],
      );
      const option = ranking.bestByCategory["best-points"] ?? ranking.options[0];
      if (!option) return null;
      return {
        origin: f.origin,
        destination: f.destination,
        cabin: f.cabin,
        month: f.month,
        chosenDate: date,
        option,
        cashPrice: ranking.cashPrice,
      } satisfies Opportunity;
    }),
  );
  return results
    .filter((r): r is Opportunity => r !== null)
    .sort((a, b) => b.option.saveScore - a.option.saveScore);
}

export { getDestination };
