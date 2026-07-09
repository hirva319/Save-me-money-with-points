// -----------------------------------------------------------------------------
// Core domain types for "Save Me Money With Points".
// These types are shared across the mock data layer, the recommendation engine
// and the UI, so that swapping the mock provider for a real API later never
// requires touching the engine or the pages.
// -----------------------------------------------------------------------------

/** Stable identifiers for every loyalty currency the MVP supports. */
export type ProgramId =
  // Transferable credit-card currencies
  | "chase-ur"
  | "amex-mr"
  | "capital-one"
  | "citi-typ"
  | "bilt"
  // Airline / hotel programs
  | "united"
  | "aeroplan"
  | "ba-avios"
  | "qatar-avios"
  | "flying-blue"
  | "virgin-atlantic"
  | "emirates"
  | "aadvantage"
  | "southwest"
  | "hyatt";

export type ProgramKind = "credit-card" | "airline" | "hotel";

export interface LoyaltyProgram {
  id: ProgramId;
  name: string;
  /** Short label used on compact badges/cards. */
  shortName: string;
  kind: ProgramKind;
  /** Which financial institution / alliance the program belongs to. */
  issuer?: string;
  /** A baseline "reasonable" value in cents per point, used for sanity checks. */
  baselineCpp: number;
  /** Tailwind-friendly accent color (hex) for consistent branding. */
  color: string;
}

/** A transfer relationship between a credit-card currency and a travel partner. */
export interface TransferPartner {
  id: string;
  /** Source credit-card currency (e.g. chase-ur). */
  from: ProgramId;
  /** Destination travel program (e.g. aeroplan). */
  to: ProgramId;
  /** Transfer ratio expressed as [fromPoints, toPoints], usually [1, 1]. */
  ratio: [number, number];
  /** Human readable transfer speed. */
  speed: "Instant" | "Within an hour" | "A few hours" | "1-2 days" | "Up to a week";
  /** Numeric speed score (higher = faster) used by the ranking engine. */
  speedScore: number;
  notes?: string;
  bestUses: string[];
}

export type CabinClass = "economy" | "premium" | "business" | "first";

export type TripType = "one-way" | "round-trip";

/** A cash fare quote returned by a FlightDataProvider. */
export interface CashFare {
  id: string;
  origin: string;
  destination: string;
  /** ISO date (YYYY-MM-DD) of the outbound flight. */
  date: string;
  /** ISO date of the return flight (round trips only). */
  returnDate?: string;
  cabin: CabinClass;
  tripType: TripType;
  /** Total cash price for one traveler, in USD. */
  price: number;
  carrier: string;
}

/** An award (points) redemption option returned by a FlightDataProvider. */
export interface AwardDeal {
  id: string;
  origin: string;
  destination: string;
  date: string;
  returnDate?: string;
  cabin: CabinClass;
  tripType: TripType;
  /** The travel program you actually book through. */
  program: ProgramId;
  /** Points required per traveler. */
  pointsRequired: number;
  /** Taxes and fees paid in cash (USD) per traveler. */
  taxesAndFees: number;
  carrier: string;
  /** Optional marketing/context note surfaced in the UI. */
  note?: string;
}

/** How much of each currency the user holds. */
export type PointBalances = Partial<Record<ProgramId, number>>;

/** A destination used by the Dream Trip Finder. */
export type TripVibe = "beach" | "city" | "nature" | "international" | "luxury";

export interface Destination {
  id: string;
  city: string;
  country: string;
  region: string;
  /** Representative airport code. */
  airport: string;
  vibes: TripVibe[];
  /** Months (1-12) that are considered great to visit. */
  bestMonths: number[];
  summary: string;
}

// -----------------------------------------------------------------------------
// Search parameters
// -----------------------------------------------------------------------------

export interface FlightSearchParams {
  origin: string;
  destination: string;
  tripType: TripType;
  /** Exact outbound date (YYYY-MM-DD) when not using a flexible month. */
  date?: string;
  returnDate?: string;
  /** Flexible search: 1-12. When set, exact dates are ignored. */
  flexibleMonth?: number;
  travelers: number;
  cabin: CabinClass;
  balances: PointBalances;
  /** Restrict award options to these programs (empty = all). */
  preferredPrograms?: ProgramId[];
}

// -----------------------------------------------------------------------------
// Recommendation engine outputs
// -----------------------------------------------------------------------------

export type Difficulty = "Easy" | "Medium" | "Hard";

export type RedemptionQuality =
  | "excellent"
  | "good"
  | "okay"
  | "bad"
  | "pay-cash";

export type OptionCategory =
  | "best-cash"
  | "best-points"
  | "best-transfer"
  | "best-value"
  | "best-low-fee";

/** A fully-costed booking option, ready to render on the Results page. */
export interface BookingOption {
  id: string;
  /** Program the user ultimately books the award with. */
  program: ProgramId;
  /** If the points must be transferred in, the source currency + partner used. */
  transferFrom?: ProgramId;
  transferPartner?: TransferPartner;
  /** Points needed for the whole party (travelers included). */
  pointsRequired: number;
  taxesAndFees: number;
  cashPrice: number;
  centsPerPoint: number;
  hasEnoughPoints: boolean;
  pointShortfall: number;
  difficulty: Difficulty;
  quality: RedemptionQuality;
  /** Out-of-pocket cost if booking with points (taxes + cash value of shortfall). */
  outOfPocket: number;
  cashSaved: number;
  saveScore: number;
  cabin: CabinClass;
  carrier: string;
  travelers: number;
  recommendCash: boolean;
  summary: string;
  /** Category badges the ranking assigns to this option. */
  categories: OptionCategory[];
  date: string;
  returnDate?: string;
}

/** A single day in the "Best Time to Travel" calendar. */
export interface CalendarDay {
  date: string;
  quality: RedemptionQuality;
  pointsRequired: number;
  cashPrice: number;
  taxesAndFees: number;
  centsPerPoint: number;
  program: ProgramId;
  hasEnoughPoints: boolean;
  saveScore: number;
  recommendation: string;
}

/** A ranked destination suggestion for the Dream Trip Finder. */
export interface DreamTrip {
  destination: Destination;
  bestOption: BookingOption;
  hasEnoughPoints: boolean;
  seasonalityScore: number;
  summary: string;
}

export interface SavedSearch {
  id: string;
  createdAt: string;
  label: string;
  params: FlightSearchParams;
}
