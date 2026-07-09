import { getProgram } from "@/lib/programs";
import {
  Badge,
  Card,
  DifficultyBadge,
  ProgramTag,
  QualityBadge,
  ScoreRing,
  ShortfallWarning,
  Stat,
} from "@/components/ui";
import {
  CABIN_LABELS,
  formatCpp,
  formatPoints,
  formatUSD,
} from "@/lib/format";
import type { BookingOption, OptionCategory } from "@/lib/types";

const CATEGORY_LABELS: Record<OptionCategory, string> = {
  "best-cash": "Best cash option",
  "best-points": "Best deal",
  "best-transfer": "Best transfer partner",
  "best-value": "Excellent redemption",
  "best-low-fee": "Best low-fee",
};

const CATEGORY_STYLES: Record<OptionCategory, string> = {
  "best-cash": "border-slate-300 bg-slate-100 text-slate-700",
  "best-points": "border-brand-200 bg-brand-50 text-brand-700",
  "best-transfer": "border-violet-200 bg-violet-50 text-violet-700",
  "best-value": "border-emerald-200 bg-emerald-50 text-emerald-700",
  "best-low-fee": "border-sky-200 bg-sky-50 text-sky-700",
};

export function CategoryBadges({ categories }: { categories: OptionCategory[] }) {
  if (categories.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {categories.map((c) => (
        <Badge key={c} className={CATEGORY_STYLES[c]}>
          {CATEGORY_LABELS[c]}
        </Badge>
      ))}
    </div>
  );
}

export function BookingOptionCard({
  option,
  highlight = false,
}: {
  option: BookingOption;
  highlight?: boolean;
}) {
  const program = getProgram(option.program);
  return (
    <Card
      hover
      className={`p-5 ${highlight ? "ring-2 ring-brand-400" : ""}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <CategoryBadges categories={option.categories} />
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-ink">
              Book with {program.name}
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <QualityBadge quality={option.quality} />
            <DifficultyBadge difficulty={option.difficulty} />
            {option.recommendCash && (
              <Badge className="border-rose-200 bg-rose-50 text-rose-700">
                Pay cash instead
              </Badge>
            )}
            <ShortfallWarning shortfall={option.pointShortfall} />
          </div>
        </div>
        <ScoreRing score={option.saveScore} showLabel={false} />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat
          label="Points needed"
          value={formatPoints(option.pointsRequired)}
          sub={option.transferFrom ? getProgram(option.transferFrom).shortName : program.shortName}
        />
        <Stat label="Taxes & fees" value={formatUSD(option.taxesAndFees)} />
        <Stat label="Cash price" value={formatUSD(option.cashPrice)} />
        <Stat
          label="Value"
          value={formatCpp(option.centsPerPoint)}
          sub="cents / point"
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        {option.transferFrom ? (
          <span className="flex items-center gap-1.5 text-ink-soft">
            <ProgramTag id={option.transferFrom} />
            <span aria-hidden>→</span>
            <ProgramTag id={option.program} />
            {option.transferPartner && (
              <span className="text-xs text-ink-muted">
                ({option.transferPartner.speed} transfer)
              </span>
            )}
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-ink-soft">
            <ProgramTag id={option.program} />
            <span className="text-xs text-ink-muted">no transfer needed</span>
          </span>
        )}
        <span className="ml-auto text-xs text-ink-muted">
          {CABIN_LABELS[option.cabin]} · {option.carrier} ·{" "}
          {option.travelers} traveler{option.travelers > 1 ? "s" : ""}
        </span>
      </div>

      <div
        className={`mt-4 rounded-xl border p-3 text-sm ${
          option.recommendCash
            ? "border-rose-200 bg-rose-50 text-rose-900"
            : "border-brand-100 bg-brand-50 text-brand-900"
        }`}
      >
        <p className="font-semibold">
          {option.hasEnoughPoints
            ? "You have enough points"
            : `You're ${formatPoints(option.pointShortfall)} points short`}
          {option.cashSaved > 0 && !option.recommendCash
            ? ` · saves about ${formatUSD(option.cashSaved)}`
            : ""}
        </p>
        <p className="mt-1 text-ink-soft">{option.summary}</p>
      </div>
    </Card>
  );
}
