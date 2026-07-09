"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Badge, Card, EmptyState, ProgramTag, QualityBadge, ScoreRing } from "@/components/ui";
import { useWallet } from "@/lib/hooks";
import {
  CABIN_LABELS,
  MONTHS,
  formatCpp,
  formatPoints,
  formatUSD,
  monthName,
} from "@/lib/format";
import { findDreamTrips } from "@/lib/search";
import type { CabinClass, DreamTrip, TripVibe } from "@/lib/types";

const VIBES: { id: TripVibe | "any"; label: string; emoji: string }[] = [
  { id: "any", label: "Anywhere", emoji: "🌍" },
  { id: "beach", label: "Beach", emoji: "🏖️" },
  { id: "city", label: "City", emoji: "🏙️" },
  { id: "nature", label: "Nature", emoji: "🌿" },
  { id: "international", label: "International", emoji: "✈️" },
  { id: "luxury", label: "Luxury", emoji: "🥂" },
];

const DURATIONS = [5, 7, 10, 14];
const CABINS: CabinClass[] = ["economy", "premium", "business", "first"];

function TripCard({ trip, days }: { trip: DreamTrip; days: number }) {
  const opt = trip.bestOption;
  return (
    <Card hover className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-ink">
            {trip.destination.city}, {trip.destination.country}
          </h3>
          <p className="text-xs text-ink-muted">
            {trip.destination.region} · {days} days
          </p>
        </div>
        <ScoreRing score={opt.saveScore} showLabel={false} size={56} />
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <QualityBadge quality={opt.recommendCash ? "pay-cash" : opt.quality} />
        {trip.hasEnoughPoints ? (
          <Badge className="border-emerald-200 bg-emerald-50 text-emerald-700">
            Points available
          </Badge>
        ) : (
          <Badge className="border-rose-200 bg-rose-50 text-rose-700">
            Short {formatPoints(opt.pointShortfall)} pts
          </Badge>
        )}
        {trip.seasonalityScore >= 1 && (
          <Badge className="border-sky-200 bg-sky-50 text-sky-700">In season</Badge>
        )}
      </div>

      <p className="mt-3 text-sm text-ink-soft">{trip.summary}</p>

      <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
        <div>
          <p className="text-ink-muted">Points</p>
          <p className="font-bold">{formatPoints(opt.pointsRequired)}</p>
        </div>
        <div>
          <p className="text-ink-muted">Value</p>
          <p className="font-bold">{formatCpp(opt.centsPerPoint)}</p>
        </div>
        <div>
          <p className="text-ink-muted">Cash</p>
          <p className="font-bold">{formatUSD(opt.cashPrice)}</p>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <span className="flex items-center gap-1.5">
          {opt.transferFrom ? (
            <>
              <ProgramTag id={opt.transferFrom} />
              <span aria-hidden>→</span>
              <ProgramTag id={opt.program} />
            </>
          ) : (
            <ProgramTag id={opt.program} />
          )}
        </span>
        <Link
          href={`/search?origin=AUS&destination=${trip.destination.airport}&cabin=${opt.cabin}`}
          className="text-sm font-semibold text-brand-700 hover:underline"
        >
          Explore →
        </Link>
      </div>
    </Card>
  );
}

export default function DreamPage() {
  const { balances, hydrated } = useWallet();
  const [month, setMonth] = useState(11);
  const [vibe, setVibe] = useState<TripVibe | "any">("any");
  const [days, setDays] = useState(7);
  const [cabin, setCabin] = useState<CabinClass>("business");
  const [origin, setOrigin] = useState("AUS");
  const [trips, setTrips] = useState<DreamTrip[]>([]);
  const [loading, setLoading] = useState(false);

  const run = useCallback(async () => {
    setLoading(true);
    try {
      const r = await findDreamTrips({
        origin: origin.toUpperCase(),
        month,
        vibe: vibe === "any" ? undefined : vibe,
        days,
        cabin,
        balances,
      });
      setTrips(r);
    } finally {
      setLoading(false);
    }
  }, [origin, month, vibe, days, cabin, balances]);

  useEffect(() => {
    if (hydrated) run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, month, vibe, days, cabin]);

  const affordable = trips.filter((t) => t.hasEnoughPoints);
  const headline =
    affordable.length > 0
      ? `With your points in ${monthName(month)}, your best affordable trips are ${affordable
          .slice(0, 3)
          .map((t) => t.destination.city)
          .join(", ")}.`
      : "Add more balances in your wallet to unlock affordable trips.";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-ink">Dream Trip Finder</h1>
        <p className="text-sm text-ink-muted">
          Tell us your travel style and we&apos;ll rank where your points can
          take you.
        </p>
      </div>

      <Card className="space-y-4 p-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label">Departing from</label>
            <input
              className="input uppercase"
              maxLength={3}
              value={origin}
              onChange={(e) => setOrigin(e.target.value.toUpperCase())}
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
            <label className="label">Trip length</label>
            <select
              className="input"
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
            >
              {DURATIONS.map((d) => (
                <option key={d} value={d}>
                  {d} days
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
        </div>
        <div>
          <label className="label">Vibe</label>
          <div className="flex flex-wrap gap-2">
            {VIBES.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setVibe(v.id)}
                className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition ${
                  vibe === v.id
                    ? "border-brand-300 bg-brand-50 text-brand-700"
                    : "border-slate-200 bg-white text-ink-soft hover:bg-slate-50"
                }`}
              >
                {v.emoji} {v.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {hydrated && (
        <Card className="border-brand-100 bg-brand-50 p-4">
          <p className="text-sm font-semibold text-brand-900">{headline}</p>
        </Card>
      )}

      {trips.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {trips.map((t) => (
            <TripCard key={t.destination.id} trip={t} days={days} />
          ))}
        </div>
      ) : (
        <EmptyState
          title={loading ? "Finding your dream trips…" : "No matching destinations"}
          hint="Try a different vibe or month."
        />
      )}
    </div>
  );
}
