import type { ReactNode } from "react";
import { getProgram } from "@/lib/programs";
import { scoreLabel, scoreTone } from "@/lib/recommendation/score";
import {
  DIFFICULTY_META,
  QUALITY_META,
  formatPoints,
} from "@/lib/format";
import type { Difficulty, ProgramId, RedemptionQuality } from "@/lib/types";

export function Card({
  children,
  className = "",
  hover = false,
}: {
  children: ReactNode;
  className?: string;
  hover?: boolean;
}) {
  return (
    <div className={`card ${hover ? "card-hover" : ""} ${className}`}>{children}</div>
  );
}

export function SectionHeading({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <div>
        <h2 className="text-lg font-bold text-ink">{title}</h2>
        {subtitle && <p className="text-sm text-ink-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Badge({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <span className={`badge ${className}`}>{children}</span>;
}

export function QualityBadge({ quality }: { quality: RedemptionQuality }) {
  const meta = QUALITY_META[quality];
  return (
    <Badge className={meta.tone}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </Badge>
  );
}

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return <Badge className={DIFFICULTY_META[difficulty]}>{difficulty} to book</Badge>;
}

export function ProgramTag({
  id,
  className = "",
}: {
  id: ProgramId;
  className?: string;
}) {
  const program = getProgram(id);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-ink-soft ${className}`}
    >
      <span
        className="h-2.5 w-2.5 rounded-full"
        style={{ backgroundColor: program.color }}
      />
      {program.shortName}
    </span>
  );
}

export function ShortfallWarning({ shortfall }: { shortfall: number }) {
  if (shortfall <= 0) return null;
  return (
    <Badge className="border-rose-200 bg-rose-50 text-rose-700">
      You&apos;re short {formatPoints(shortfall)} points
    </Badge>
  );
}

const TONE_CLASSES: Record<
  ReturnType<typeof scoreTone>,
  { ring: string; text: string; bg: string }
> = {
  emerald: { ring: "#10b981", text: "text-emerald-700", bg: "bg-emerald-50" },
  green: { ring: "#22c55e", text: "text-green-700", bg: "bg-green-50" },
  amber: { ring: "#f59e0b", text: "text-amber-700", bg: "bg-amber-50" },
  rose: { ring: "#f43f5e", text: "text-rose-700", bg: "bg-rose-50" },
};

/** The "Save Me Money Score" dial. */
export function ScoreRing({
  score,
  size = 72,
  showLabel = true,
}: {
  score: number;
  size?: number;
  showLabel?: boolean;
}) {
  const tone = TONE_CLASSES[scoreTone(score)];
  const angle = Math.round((score / 100) * 360);
  return (
    <div className="flex items-center gap-3">
      <div
        className="relative grid place-items-center rounded-full"
        style={{
          width: size,
          height: size,
          background: `conic-gradient(${tone.ring} ${angle}deg, #e2e8f0 0deg)`,
        }}
      >
        <div
          className="grid place-items-center rounded-full bg-white"
          style={{ width: size - 12, height: size - 12 }}
        >
          <span className={`text-lg font-extrabold ${tone.text}`}>{score}</span>
        </div>
      </div>
      {showLabel && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Save Me Money Score
          </p>
          <p className={`text-sm font-bold ${tone.text}`}>{scoreLabel(score)}</p>
        </div>
      )}
    </div>
  );
}

export function Stat({
  label,
  value,
  sub,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
}) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
        {label}
      </p>
      <p className="text-base font-bold text-ink">{value}</p>
      {sub && <p className="text-xs text-ink-muted">{sub}</p>}
    </div>
  );
}

export function EmptyState({
  title,
  hint,
}: {
  title: string;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-8 text-center">
      <p className="font-semibold text-ink-soft">{title}</p>
      {hint && <p className="mt-1 text-sm text-ink-muted">{hint}</p>}
    </div>
  );
}
