import type { LoyaltyProgram, ProgramId, TransferPartner } from "./types";

// -----------------------------------------------------------------------------
// Loyalty program catalog. Mirrors the `loyalty_programs` Postgres table.
// -----------------------------------------------------------------------------

export const LOYALTY_PROGRAMS: Record<ProgramId, LoyaltyProgram> = {
  "chase-ur": {
    id: "chase-ur",
    name: "Chase Ultimate Rewards",
    shortName: "Chase UR",
    kind: "credit-card",
    issuer: "Chase",
    baselineCpp: 2.05,
    color: "#117ACA",
  },
  "amex-mr": {
    id: "amex-mr",
    name: "Amex Membership Rewards",
    shortName: "Amex MR",
    kind: "credit-card",
    issuer: "American Express",
    baselineCpp: 2.0,
    color: "#016FD0",
  },
  "capital-one": {
    id: "capital-one",
    name: "Capital One Miles",
    shortName: "Cap One",
    kind: "credit-card",
    issuer: "Capital One",
    baselineCpp: 1.85,
    color: "#004977",
  },
  "citi-typ": {
    id: "citi-typ",
    name: "Citi ThankYou Points",
    shortName: "Citi TYP",
    kind: "credit-card",
    issuer: "Citi",
    baselineCpp: 1.8,
    color: "#003B70",
  },
  bilt: {
    id: "bilt",
    name: "Bilt Rewards",
    shortName: "Bilt",
    kind: "credit-card",
    issuer: "Bilt",
    baselineCpp: 2.05,
    color: "#111827",
  },
  united: {
    id: "united",
    name: "United MileagePlus",
    shortName: "United",
    kind: "airline",
    issuer: "Star Alliance",
    baselineCpp: 1.35,
    color: "#003268",
  },
  aeroplan: {
    id: "aeroplan",
    name: "Air Canada Aeroplan",
    shortName: "Aeroplan",
    kind: "airline",
    issuer: "Star Alliance",
    baselineCpp: 1.5,
    color: "#D82E28",
  },
  "ba-avios": {
    id: "ba-avios",
    name: "British Airways Avios",
    shortName: "BA Avios",
    kind: "airline",
    issuer: "Oneworld",
    baselineCpp: 1.3,
    color: "#075AAA",
  },
  "qatar-avios": {
    id: "qatar-avios",
    name: "Qatar Airways Avios",
    shortName: "Qatar Avios",
    kind: "airline",
    issuer: "Oneworld",
    baselineCpp: 1.4,
    color: "#5C0632",
  },
  "flying-blue": {
    id: "flying-blue",
    name: "Air France-KLM Flying Blue",
    shortName: "Flying Blue",
    kind: "airline",
    issuer: "SkyTeam",
    baselineCpp: 1.3,
    color: "#001E62",
  },
  "virgin-atlantic": {
    id: "virgin-atlantic",
    name: "Virgin Atlantic Flying Club",
    shortName: "Virgin",
    kind: "airline",
    issuer: "SkyTeam",
    baselineCpp: 1.5,
    color: "#E10A0A",
  },
  emirates: {
    id: "emirates",
    name: "Emirates Skywards",
    shortName: "Emirates",
    kind: "airline",
    issuer: "Emirates",
    baselineCpp: 1.2,
    color: "#D71921",
  },
  aadvantage: {
    id: "aadvantage",
    name: "American Airlines AAdvantage",
    shortName: "AAdvantage",
    kind: "airline",
    issuer: "Oneworld",
    baselineCpp: 1.4,
    color: "#0078D2",
  },
  southwest: {
    id: "southwest",
    name: "Southwest Rapid Rewards",
    shortName: "Southwest",
    kind: "airline",
    issuer: "Southwest",
    baselineCpp: 1.35,
    color: "#F9B612",
  },
  hyatt: {
    id: "hyatt",
    name: "World of Hyatt",
    shortName: "Hyatt",
    kind: "hotel",
    issuer: "Hyatt",
    baselineCpp: 1.7,
    color: "#00274C",
  },
};

/** Ordered lists used to render the Points Wallet in a sensible grouping. */
export const CREDIT_CARD_PROGRAMS: ProgramId[] = [
  "chase-ur",
  "amex-mr",
  "capital-one",
  "citi-typ",
  "bilt",
];

export const TRAVEL_PROGRAMS: ProgramId[] = [
  "united",
  "aeroplan",
  "ba-avios",
  "qatar-avios",
  "flying-blue",
  "virgin-atlantic",
  "emirates",
  "aadvantage",
  "southwest",
  "hyatt",
];

export const ALL_PROGRAM_IDS: ProgramId[] = [
  ...CREDIT_CARD_PROGRAMS,
  ...TRAVEL_PROGRAMS,
];

export function getProgram(id: ProgramId): LoyaltyProgram {
  return LOYALTY_PROGRAMS[id];
}

// -----------------------------------------------------------------------------
// Transfer partner graph. Mirrors the `transfer_partners` Postgres table.
// -----------------------------------------------------------------------------

const speedScoreMap: Record<TransferPartner["speed"], number> = {
  Instant: 100,
  "Within an hour": 90,
  "A few hours": 70,
  "1-2 days": 45,
  "Up to a week": 20,
};

function tp(
  from: ProgramId,
  to: ProgramId,
  ratio: [number, number],
  speed: TransferPartner["speed"],
  bestUses: string[],
  notes?: string,
): TransferPartner {
  return {
    id: `${from}->${to}`,
    from,
    to,
    ratio,
    speed,
    speedScore: speedScoreMap[speed],
    notes,
    bestUses,
  };
}

export const TRANSFER_PARTNERS: TransferPartner[] = [
  // Chase Ultimate Rewards
  tp("chase-ur", "united", [1, 1], "Instant", ["Domestic saver awards", "Star Alliance business class"]),
  tp("chase-ur", "aeroplan", [1, 1], "Instant", ["Star Alliance sweet spots", "No fuel surcharges"], "Distance-based chart, great for long-haul business."),
  tp("chase-ur", "ba-avios", [1, 1], "Instant", ["Short-haul non-stops", "American Airlines flights"]),
  tp("chase-ur", "virgin-atlantic", [1, 1], "Instant", ["ANA & Delta business class", "Transatlantic economy"]),
  tp("chase-ur", "flying-blue", [1, 1], "Instant", ["Monthly Promo Rewards", "Europe redemptions"]),
  tp("chase-ur", "emirates", [1, 1], "Within an hour", ["Emirates first class"], "Fuel surcharges can be high."),
  tp("chase-ur", "hyatt", [1, 1], "Instant", ["Category 1-4 hotels", "All-inclusives"], "Often the single best use of Chase points."),

  // Amex Membership Rewards
  tp("amex-mr", "aeroplan", [1, 1], "Instant", ["Star Alliance business class"]),
  tp("amex-mr", "ba-avios", [1, 1], "Instant", ["Short-haul awards"]),
  tp("amex-mr", "flying-blue", [1, 1], "Instant", ["Promo Rewards to Europe"]),
  tp("amex-mr", "virgin-atlantic", [1, 1], "Instant", ["ANA first class", "Delta One"]),
  tp("amex-mr", "emirates", [1, 1], "Instant", ["Emirates premium cabins"]),
  tp("amex-mr", "qatar-avios", [1, 1], "Within an hour", ["Qsuite business class"], "Transfers to Qatar Avios (Oneworld)."),
  tp("amex-mr", "aadvantage", [1, 1], "1-2 days", ["Occasional transfer bonuses"], "Not a standing partner; availability varies."),

  // Capital One Miles
  tp("capital-one", "aeroplan", [1, 1], "A few hours", ["Star Alliance business class"]),
  tp("capital-one", "ba-avios", [1, 1], "A few hours", ["Short-haul non-stops"]),
  tp("capital-one", "flying-blue", [1, 1], "A few hours", ["Europe economy deals"]),
  tp("capital-one", "virgin-atlantic", [1, 1], "A few hours", ["ANA business class"]),
  tp("capital-one", "emirates", [1, 1], "A few hours", ["Emirates first class"]),
  tp("capital-one", "qatar-avios", [1, 1], "A few hours", ["Qsuite business class"]),

  // Citi ThankYou
  tp("citi-typ", "flying-blue", [1, 1], "Instant", ["Europe redemptions"]),
  tp("citi-typ", "virgin-atlantic", [1, 1], "Instant", ["ANA & Delta premium"]),
  tp("citi-typ", "qatar-avios", [1, 1], "Within an hour", ["Qsuite business class"]),
  tp("citi-typ", "emirates", [1, 1], "Within an hour", ["Emirates premium cabins"]),
  tp("citi-typ", "aadvantage", [1, 1], "Within an hour", ["American saver awards"], "Citi is a standing American Airlines partner."),

  // Bilt Rewards
  tp("bilt", "united", [1, 1], "Instant", ["Domestic saver awards"]),
  tp("bilt", "aeroplan", [1, 1], "Instant", ["Star Alliance long-haul"]),
  tp("bilt", "ba-avios", [1, 1], "Instant", ["Short-haul non-stops"]),
  tp("bilt", "flying-blue", [1, 1], "Instant", ["Europe deals"]),
  tp("bilt", "virgin-atlantic", [1, 1], "Instant", ["ANA business class"]),
  tp("bilt", "aadvantage", [1, 1], "Instant", ["American saver awards"], "One of the few transferable currencies feeding AAdvantage."),
  tp("bilt", "hyatt", [1, 1], "Instant", ["Category 1-4 hotels"]),
];

/** Every transfer partner that lands in a given travel program. */
export function partnersInto(to: ProgramId): TransferPartner[] {
  return TRANSFER_PARTNERS.filter((p) => p.to === to);
}

/** Every travel program a given credit-card currency can feed. */
export function partnersFrom(from: ProgramId): TransferPartner[] {
  return TRANSFER_PARTNERS.filter((p) => p.from === from);
}

export function findTransfer(from: ProgramId, to: ProgramId): TransferPartner | undefined {
  return TRANSFER_PARTNERS.find((p) => p.from === from && p.to === to);
}
