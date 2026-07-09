import { getProgram, partnersInto } from "../programs";
import type {
  AwardDeal,
  BookingOption,
  CabinClass,
  CalendarDay,
  Difficulty,
  OptionCategory,
  PointBalances,
  ProgramId,
  RedemptionQuality,
  TransferPartner,
} from "../types";
import { calculateSaveScore } from "./score";

// -----------------------------------------------------------------------------
// Recommendation engine. Pure, provider-agnostic functions that turn raw
// AwardDeals + CashFares + a user's balances into ranked, human-readable advice.
// Nothing here imports the mock provider — it operates only on plain data, so
// real data sources plug in unchanged.
// -----------------------------------------------------------------------------

/** Cents-per-point: (cashPrice - taxesAndFees) / pointsRequired * 100. */
export function calculateCentsPerPoint(
  cashPrice: number,
  taxesAndFees: number,
  pointsRequired: number,
): number {
  if (pointsRequired <= 0) return 0;
  const value = ((cashPrice - taxesAndFees) / pointsRequired) * 100;
  return Math.max(0, Math.round(value * 100) / 100);
}

/** True when `balance` covers the required points. */
export function hasEnoughPoints(balance: number, pointsRequired: number): boolean {
  return balance >= pointsRequired;
}

/** How many additional points are needed (0 when already covered). */
export function calculatePointShortfall(balance: number, pointsRequired: number): number {
  return Math.max(0, pointsRequired - balance);
}

// -----------------------------------------------------------------------------
// Quality + cash-vs-points rules
// -----------------------------------------------------------------------------

export function redemptionQuality(centsPerPoint: number): RedemptionQuality {
  if (centsPerPoint >= 2.0) return "excellent";
  if (centsPerPoint >= 1.5) return "good";
  if (centsPerPoint >= 1.2) return "okay";
  if (centsPerPoint >= 1.0) return "bad";
  return "pay-cash";
}

export interface CashOrPoints {
  recommendCash: boolean;
  reason: string;
}

/**
 * Decides whether cash beats points for a single option.
 * Rules:
 *  - Under 1.2 cents per point → usually pay cash.
 *  - Very cheap cash fares → save your points.
 *  - Taxes/fees eating most of the cash price → points aren't worth it.
 */
export function recommendCashOrPoints(
  centsPerPoint: number,
  cashPrice: number,
  taxesAndFees: number,
): CashOrPoints {
  if (cashPrice <= 250) {
    return {
      recommendCash: true,
      reason: `The cash fare is only $${Math.round(cashPrice)} — save your points for a pricier trip.`,
    };
  }
  if (taxesAndFees > cashPrice * 0.6) {
    return {
      recommendCash: true,
      reason: `Taxes & fees ($${Math.round(taxesAndFees)}) eat most of the cash price — cash is cleaner.`,
    };
  }
  if (centsPerPoint < 1.2) {
    return {
      recommendCash: true,
      reason: `At ${centsPerPoint.toFixed(1)}¢ per point this is below the 1.2¢ threshold — cash wins.`,
    };
  }
  return {
    recommendCash: false,
    reason: `At ${centsPerPoint.toFixed(1)}¢ per point, points beat cash here.`,
  };
}

// -----------------------------------------------------------------------------
// Difficulty
// -----------------------------------------------------------------------------

function difficultyFor(
  transfer: TransferPartner | undefined,
  hasEnough: boolean,
  cabin: CabinClass,
): Difficulty {
  let level = 0; // 0 Easy, 1 Medium, 2 Hard
  if (transfer) {
    if (transfer.speedScore >= 90) level += 0;
    else if (transfer.speedScore >= 60) level += 1;
    else level += 2;
  }
  // Premium cabins have scarcer award space.
  if (cabin === "business") level += 1;
  if (cabin === "first") level += 2;
  if (!hasEnough) level += 1;
  if (level <= 0) return "Easy";
  if (level === 1) return "Medium";
  return "Hard";
}

// -----------------------------------------------------------------------------
// Transfer partner selection
// -----------------------------------------------------------------------------

export interface TransferChoice {
  partner: TransferPartner;
  from: ProgramId;
  /** Points required in the source currency. */
  sourcePointsRequired: number;
  hasEnough: boolean;
  shortfall: number;
}

/**
 * Given a travel program + required points, find the best credit-card currency
 * to transfer from, preferring paths the user can actually fund and, among
 * those, the fastest/simplest transfer.
 */
export function findBestTransferPartner(
  program: ProgramId,
  pointsRequired: number,
  balances: PointBalances,
): TransferChoice | undefined {
  const options = partnersInto(program).map((partner) => {
    const sourcePointsRequired = Math.ceil(
      (pointsRequired * partner.ratio[0]) / partner.ratio[1],
    );
    const balance = balances[partner.from] ?? 0;
    return {
      partner,
      from: partner.from,
      sourcePointsRequired,
      hasEnough: hasEnoughPoints(balance, sourcePointsRequired),
      shortfall: calculatePointShortfall(balance, sourcePointsRequired),
    } satisfies TransferChoice;
  });
  if (options.length === 0) return undefined;

  options.sort((a, b) => {
    // Affordable paths first.
    if (a.hasEnough !== b.hasEnough) return a.hasEnough ? -1 : 1;
    // Then smaller shortfall.
    if (a.shortfall !== b.shortfall) return a.shortfall - b.shortfall;
    // Then faster/simpler transfer.
    return b.partner.speedScore - a.partner.speedScore;
  });
  return options[0];
}

// -----------------------------------------------------------------------------
// Building booking options
// -----------------------------------------------------------------------------

/** Turn one AwardDeal into every viable funding path for the whole party. */
export function buildBookingOptions(
  deal: AwardDeal,
  cashPricePerTraveler: number,
  balances: PointBalances,
  travelers: number,
): BookingOption[] {
  const points = deal.pointsRequired * travelers;
  const taxes = deal.taxesAndFees * travelers;
  const cashPrice = cashPricePerTraveler * travelers;
  const centsPerPoint = calculateCentsPerPoint(cashPrice, taxes, points);
  const quality = redemptionQuality(centsPerPoint);
  const { recommendCash } = recommendCashOrPoints(centsPerPoint, cashPrice, taxes);
  const cashSaved = Math.max(0, Math.round(cashPrice - taxes));

  const options: BookingOption[] = [];

  const makeOption = (
    transfer: TransferPartner | undefined,
    sourceProgram: ProgramId,
    sourcePointsRequired: number,
  ): BookingOption => {
    const balance = balances[sourceProgram] ?? 0;
    const enough = hasEnoughPoints(balance, sourcePointsRequired);
    const shortfall = calculatePointShortfall(balance, sourcePointsRequired);
    const difficulty = difficultyFor(transfer, enough, deal.cabin);
    const fundedRatio = sourcePointsRequired > 0 ? balance / sourcePointsRequired : 1;
    const saveScore = calculateSaveScore({
      centsPerPoint,
      cashSaved,
      taxesAndFees: taxes,
      hasEnoughPoints: enough,
      fundedRatio,
      difficulty,
      recommendCash,
    });
    const option: BookingOption = {
      id: `${deal.id}:${sourceProgram}`,
      program: deal.program,
      transferFrom: transfer ? sourceProgram : undefined,
      transferPartner: transfer,
      pointsRequired: sourcePointsRequired,
      taxesAndFees: taxes,
      cashPrice,
      centsPerPoint,
      hasEnoughPoints: enough,
      pointShortfall: shortfall,
      difficulty,
      quality,
      outOfPocket: taxes,
      cashSaved,
      saveScore,
      cabin: deal.cabin,
      carrier: deal.carrier,
      travelers,
      recommendCash,
      summary: "",
      categories: [],
      date: deal.date,
      returnDate: deal.returnDate,
    };
    option.summary = generateRecommendationSummary(option);
    return option;
  };

  // Path 1: book directly with points held in the travel program itself.
  options.push(makeOption(undefined, deal.program, points));

  // Path 2: transfer in from each credit-card currency that partners with it.
  for (const partner of partnersInto(deal.program)) {
    const sourcePointsRequired = Math.ceil((points * partner.ratio[0]) / partner.ratio[1]);
    options.push(makeOption(partner, partner.from, sourcePointsRequired));
  }

  return options;
}

// -----------------------------------------------------------------------------
// Ranking
// -----------------------------------------------------------------------------

export interface RankingResult {
  options: BookingOption[];
  cashPrice: number;
  bestByCategory: Partial<Record<OptionCategory, BookingOption>>;
}

/**
 * Rank every funding path across every award deal. Sort primarily by the Save
 * Me Money Score, then by lowest out-of-pocket cost, then by highest value.
 * Also flags the single best option in each headline category.
 */
export function rankBookingOptions(
  deals: AwardDeal[],
  cashPricePerTraveler: number,
  balances: PointBalances,
  travelers: number,
  preferredPrograms: ProgramId[] = [],
): RankingResult {
  let options = deals.flatMap((deal) =>
    buildBookingOptions(deal, cashPricePerTraveler, balances, travelers),
  );

  if (preferredPrograms.length > 0) {
    const preferred = new Set(preferredPrograms);
    const filtered = options.filter(
      (o) => preferred.has(o.program) || (o.transferFrom && preferred.has(o.transferFrom)),
    );
    // Only apply the filter if it doesn't wipe out every option.
    if (filtered.length > 0) options = filtered;
  }

  options.sort((a, b) => {
    if (b.saveScore !== a.saveScore) return b.saveScore - a.saveScore;
    if (a.outOfPocket !== b.outOfPocket) return a.outOfPocket - b.outOfPocket;
    return b.centsPerPoint - a.centsPerPoint;
  });

  const affordable = options.filter((o) => o.hasEnoughPoints);
  const pool = affordable.length > 0 ? affordable : options;

  const bestPoints = pool[0];
  const bestValue = [...pool].sort((a, b) => b.centsPerPoint - a.centsPerPoint)[0];
  const bestLowFee = [...pool].sort((a, b) => a.taxesAndFees - b.taxesAndFees)[0];
  const bestTransfer = [...pool]
    .filter((o) => o.transferPartner)
    .sort((a, b) => {
      if (b.saveScore !== a.saveScore) return b.saveScore - a.saveScore;
      return (b.transferPartner?.speedScore ?? 0) - (a.transferPartner?.speedScore ?? 0);
    })[0];

  const bestByCategory: Partial<Record<OptionCategory, BookingOption>> = {};
  const tag = (cat: OptionCategory, opt?: BookingOption) => {
    if (!opt) return;
    bestByCategory[cat] = opt;
    if (!opt.categories.includes(cat)) opt.categories.push(cat);
  };
  tag("best-points", bestPoints);
  tag("best-value", bestValue);
  tag("best-low-fee", bestLowFee);
  tag("best-transfer", bestTransfer);

  return {
    options,
    cashPrice: cashPricePerTraveler * travelers,
    bestByCategory,
  };
}

// -----------------------------------------------------------------------------
// Human-readable summaries
// -----------------------------------------------------------------------------

function formatPoints(n: number): string {
  return n.toLocaleString("en-US");
}

export function generateRecommendationSummary(option: BookingOption): string {
  const program = getProgram(option.program);
  const cpp = option.centsPerPoint.toFixed(1);
  const saved = `$${option.cashSaved.toLocaleString("en-US")}`;

  if (option.recommendCash) {
    return `Pay cash on this one. At ${cpp}¢ per point the redemption is weak — the $${Math.round(
      option.cashPrice,
    ).toLocaleString("en-US")} fare is the smarter buy, so keep your points.`;
  }

  const shortfallNote =
    option.pointShortfall > 0
      ? ` You're ${formatPoints(option.pointShortfall)} points short — earn or transfer a few more to lock it in.`
      : "";

  if (option.transferPartner) {
    const from = getProgram(option.transferPartner.from);
    return `Transfer ${formatPoints(option.pointsRequired)} ${from.name} points to ${
      program.name
    } and book through ${program.shortName}. This gets you ${cpp}¢ per point and saves about ${saved} vs paying cash (${option.transferPartner.speed.toLowerCase()} transfer).${shortfallNote}`;
  }

  return `Book directly through ${program.name} for ${formatPoints(
    option.pointsRequired,
  )} points plus $${Math.round(option.taxesAndFees)} in taxes. That's ${cpp}¢ per point, saving about ${saved} vs cash.${shortfallNote}`;
}

// -----------------------------------------------------------------------------
// Calendar + date helpers
// -----------------------------------------------------------------------------

/**
 * Collapse a day's deals + cash fare into one calendar cell, picking the best
 * affordable option (or best overall) for that date.
 */
export function buildCalendarDay(
  date: string,
  deals: AwardDeal[],
  cashPricePerTraveler: number,
  balances: PointBalances,
  travelers: number,
): CalendarDay | null {
  if (deals.length === 0 && cashPricePerTraveler <= 0) return null;
  const ranking = rankBookingOptions(deals, cashPricePerTraveler, balances, travelers);
  const best = ranking.bestByCategory["best-points"] ?? ranking.options[0];
  const cashPrice = cashPricePerTraveler * travelers;

  if (!best) {
    return {
      date,
      quality: "pay-cash",
      pointsRequired: 0,
      cashPrice,
      taxesAndFees: 0,
      centsPerPoint: 0,
      program: "united",
      hasEnoughPoints: false,
      saveScore: 0,
      recommendation: "No award space found — pay cash for this date.",
    };
  }

  const quality: RedemptionQuality = best.recommendCash ? "pay-cash" : best.quality;
  return {
    date,
    quality,
    pointsRequired: best.pointsRequired,
    cashPrice: best.cashPrice,
    taxesAndFees: best.taxesAndFees,
    centsPerPoint: best.centsPerPoint,
    program: best.transferFrom ?? best.program,
    hasEnoughPoints: best.hasEnoughPoints,
    saveScore: best.saveScore,
    recommendation: best.summary,
  };
}

/** Pick the standout dates from a set of calendar days, best value first. */
export function findBestTravelDates(days: CalendarDay[], limit = 3): CalendarDay[] {
  return [...days]
    .filter((d) => d.pointsRequired > 0)
    .sort((a, b) => b.saveScore - a.saveScore)
    .slice(0, limit);
}
