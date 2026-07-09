import type { Difficulty } from "../types";

// -----------------------------------------------------------------------------
// "Save Me Money Score" (0-100). A single friendly number that blends the
// factors a savvy points traveler weighs: redemption value, absolute cash
// saved, fees, whether you can actually afford it, and how hard it is to book.
// -----------------------------------------------------------------------------

export interface ScoreInputs {
  centsPerPoint: number;
  cashSaved: number;
  taxesAndFees: number;
  hasEnoughPoints: boolean;
  /** 0..1 — fraction of required points the user can cover. */
  fundedRatio: number;
  difficulty: Difficulty;
  recommendCash: boolean;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

const DIFFICULTY_BONUS: Record<Difficulty, number> = {
  Easy: 5,
  Medium: 2,
  Hard: 0,
};

export function calculateSaveScore(inputs: ScoreInputs): number {
  // Value of the redemption (cents per point): 1.0¢ = floor, 2.5¢ = ceiling.
  const valueComponent = clamp((inputs.centsPerPoint - 1.0) / (2.5 - 1.0), 0, 1) * 45;

  // Absolute cash kept in your pocket.
  const cashComponent = clamp(inputs.cashSaved / 2000, 0, 1) * 25;

  // Lower taxes & fees are better; $500+ in fees earns nothing here.
  const feeComponent = clamp(1 - inputs.taxesAndFees / 500, 0, 1) * 10;

  // Can you actually book it today?
  const fundingComponent = inputs.hasEnoughPoints
    ? 15
    : clamp(inputs.fundedRatio, 0, 1) * 15;

  const difficultyComponent = DIFFICULTY_BONUS[inputs.difficulty];

  let score =
    valueComponent + cashComponent + feeComponent + fundingComponent + difficultyComponent;

  // If cash is the smarter play, the points score should read "pay cash instead".
  if (inputs.recommendCash) {
    score = Math.min(score, 38);
  }

  return Math.round(clamp(score, 0, 100));
}

export function scoreLabel(score: number): string {
  if (score >= 90) return "Excellent deal";
  if (score >= 70) return "Good deal";
  if (score >= 50) return "Okay deal";
  if (score >= 40) return "Marginal";
  return "Pay cash instead";
}

/** Tailwind color token bucket for a score, used for consistent UI theming. */
export function scoreTone(score: number): "emerald" | "green" | "amber" | "rose" {
  if (score >= 90) return "emerald";
  if (score >= 70) return "green";
  if (score >= 50) return "amber";
  return "rose";
}
