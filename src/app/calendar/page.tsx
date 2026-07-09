"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AIRPORTS, airportLabel } from "@/lib/airports";
import { Card, EmptyState, ProgramTag, QualityBadge, SectionHeading } from "@/components/ui";
import { useWallet } from "@/lib/hooks";
import {
  CABIN_LABELS,
  MONTHS,
  QUALITY_META,
  formatCpp,
  formatDate,
  formatPoints,
  formatUSD,
  monthName,
} from "@/lib/format";
import { buildTravelCalendar, PLANNING_YEAR, type CalendarResult } from "@/lib/search";
import type { CabinClass, CalendarDay } from "@/lib/types";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const CABINS: CabinClass[] = ["economy", "premium", "business", "first"];

function DayCell({
  day,
  selected,
  onSelect,
}: {
  day: CalendarDay;
  selected: boolean;
  onSelect: () => void;
}) {
  const meta = QUALITY_META[day.quality];
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`flex min-h-[68px] flex-col rounded-xl border p-1.5 text-left transition hover:shadow-card ${
        meta.tone
      } ${selected ? "ring-2 ring-brand-500" : ""}`}
    >
      <span className="text-xs font-bold">
        {Number(day.date.slice(-2))}
      </span>
      {day.pointsRequired > 0 ? (
        <span className="mt-auto text-[10px] font-semibold leading-tight">
          {formatPoints(day.pointsRequired)} pts
          <br />
          {formatCpp(day.centsPerPoint)}
        </span>
      ) : (
        <span className="mt-auto text-[10px] font-semibold">Cash</span>
      )}
    </button>
  );
}

function CalendarGrid({
  result,
  selected,
  onSelect,
}: {
  result: CalendarResult;
  selected: string | null;
  onSelect: (date: string) => void;
}) {
  const byDate = useMemo(
    () => new Map(result.days.map((d) => [d.date, d])),
    [result.days],
  );
  const firstDow = new Date(
    Date.UTC(result.year, result.month - 1, 1),
  ).getUTCDay();
  const daysInMonth = new Date(Date.UTC(result.year, result.month, 0)).getUTCDate();

  const cells: (CalendarDay | null)[] = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${result.year}-${String(result.month).padStart(2, "0")}-${String(
      d,
    ).padStart(2, "0")}`;
    cells.push(byDate.get(iso) ?? null);
  }

  return (
    <div>
      <div className="mb-1 grid grid-cols-7 gap-1.5">
        {WEEKDAYS.map((w) => (
          <div
            key={w}
            className="text-center text-[11px] font-bold uppercase tracking-wide text-ink-muted"
          >
            {w}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((day, i) =>
          day ? (
            <DayCell
              key={day.date}
              day={day}
              selected={selected === day.date}
              onSelect={() => onSelect(day.date)}
            />
          ) : (
            <div key={`blank-${i}`} />
          ),
        )}
      </div>
    </div>
  );
}

function Legend() {
  return (
    <div className="flex flex-wrap gap-3">
      {(["excellent", "good", "okay", "bad", "pay-cash"] as const).map((q) => (
        <span key={q} className="flex items-center gap-1.5 text-xs text-ink-soft">
          <span className={`h-3 w-3 rounded-full ${QUALITY_META[q].dot}`} />
          {QUALITY_META[q].label}
        </span>
      ))}
    </div>
  );
}

function DayDetail({ day }: { day: CalendarDay }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-ink">{formatDate(day.date)}</h3>
        <QualityBadge quality={day.quality} />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
        <div>
          <p className="text-ink-muted">Points needed</p>
          <p className="font-bold">{formatPoints(day.pointsRequired)}</p>
        </div>
        <div>
          <p className="text-ink-muted">Cash price</p>
          <p className="font-bold">{formatUSD(day.cashPrice)}</p>
        </div>
        <div>
          <p className="text-ink-muted">Taxes &amp; fees</p>
          <p className="font-bold">{formatUSD(day.taxesAndFees)}</p>
        </div>
        <div>
          <p className="text-ink-muted">Value</p>
          <p className="font-bold">{formatCpp(day.centsPerPoint)} / pt</p>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <span className="text-xs text-ink-muted">Best program:</span>
        <ProgramTag id={day.program} />
      </div>
      <p className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-ink-soft">
        {day.recommendation}
      </p>
    </Card>
  );
}

export default function CalendarPage() {
  const { balances, hydrated } = useWallet();
  const [origin, setOrigin] = useState("AUS");
  const [destination, setDestination] = useState("NRT");
  const [month, setMonth] = useState(11);
  const [cabin, setCabin] = useState<CabinClass>("business");
  const [travelers, setTravelers] = useState(1);

  const [result, setResult] = useState<CalendarResult | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const run = useCallback(async () => {
    setLoading(true);
    try {
      const r = await buildTravelCalendar({
        origin: origin.toUpperCase(),
        destination: destination.toUpperCase(),
        month,
        cabin,
        travelers,
        balances,
      });
      setResult(r);
      setSelected(r.bestDates[0]?.date ?? r.days[0]?.date ?? null);
    } finally {
      setLoading(false);
    }
  }, [origin, destination, month, cabin, travelers, balances]);

  useEffect(() => {
    if (hydrated) run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const selectedDay = result?.days.find((d) => d.date === selected) ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-ink">Best Time to Travel</h1>
        <p className="text-sm text-ink-muted">
          A month at a glance — find the dates where your points stretch the
          furthest.
        </p>
      </div>

      <form
        className="card grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-6"
        onSubmit={(e) => {
          e.preventDefault();
          run();
        }}
      >
        <datalist id="airport-list-cal">
          {AIRPORTS.map((a) => (
            <option key={a.code} value={a.code}>
              {a.city}
            </option>
          ))}
        </datalist>
        <div>
          <label className="label">From</label>
          <input
            className="input uppercase"
            list="airport-list-cal"
            maxLength={3}
            value={origin}
            onChange={(e) => setOrigin(e.target.value.toUpperCase())}
          />
        </div>
        <div>
          <label className="label">To</label>
          <input
            className="input uppercase"
            list="airport-list-cal"
            maxLength={3}
            value={destination}
            onChange={(e) => setDestination(e.target.value.toUpperCase())}
          />
        </div>
        <div>
          <label className="label">Month</label>
          <select
            className="input"
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
          >
            {MONTHS.map((m, i) => (
              <option key={m} value={i + 1}>
                {m}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Cabin</label>
          <select
            className="input"
            value={cabin}
            onChange={(e) => setCabin(e.target.value as CabinClass)}
          >
            {CABINS.map((c) => (
              <option key={c} value={c}>
                {CABIN_LABELS[c]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Travelers</label>
          <input
            type="number"
            min={1}
            max={9}
            className="input"
            value={travelers}
            onChange={(e) =>
              setTravelers(Math.min(9, Math.max(1, Number(e.target.value) || 1)))
            }
          />
        </div>
        <div className="flex items-end">
          <button className="btn-primary w-full" disabled={loading}>
            {loading ? "Loading…" : "Update"}
          </button>
        </div>
      </form>

      {result && result.days.length > 0 ? (
        <>
          {result.bestDates.length > 0 && (
            <Card className="border-emerald-200 bg-emerald-50 p-4">
              <p className="text-sm font-semibold text-emerald-900">
                Best dates in {monthName(month)}: {" "}
                {result.bestDates.map((d) => formatDate(d.date)).join(", ")} —{" "}
                {airportLabel(origin)} to {airportLabel(destination)}.
              </p>
            </Card>
          )}
          <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
            <Card className="space-y-4 p-5">
              <SectionHeading
                title={`${monthName(month)} ${PLANNING_YEAR}`}
                subtitle="Tap a date for the full breakdown."
              />
              <CalendarGrid
                result={result}
                selected={selected}
                onSelect={setSelected}
              />
              <Legend />
            </Card>
            {selectedDay && <DayDetail day={selectedDay} />}
          </div>
        </>
      ) : (
        <EmptyState
          title={loading ? "Crunching the calendar…" : "No data for this route"}
          hint="Try a seeded route like AUS→NRT, AUS→LHR, or IAH→DXB."
        />
      )}
    </div>
  );
}
