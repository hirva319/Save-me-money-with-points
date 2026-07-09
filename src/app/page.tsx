"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Badge,
  Card,
  EmptyState,
  ProgramTag,
  QualityBadge,
  ScoreRing,
  SectionHeading,
  Stat,
} from "@/components/ui";
import { useSavedSearches, useWallet } from "@/lib/hooks";
import { airportLabel } from "@/lib/airports";
import {
  ALL_PROGRAM_IDS,
  getProgram,
} from "@/lib/programs";
import {
  CABIN_LABELS,
  formatCpp,
  formatDate,
  formatPoints,
  formatUSD,
  monthName,
} from "@/lib/format";
import { getBestOpportunities, type Opportunity } from "@/lib/search";

function OpportunityCard({ op }: { op: Opportunity }) {
  const opt = op.option;
  return (
    <Card hover className="flex flex-col p-5">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-base font-bold text-ink">
            {airportLabel(op.origin)} → {airportLabel(op.destination)}
          </h3>
          <p className="text-xs text-ink-muted">
            {monthName(op.month)} · {CABIN_LABELS[op.cabin]}
          </p>
        </div>
        <ScoreRing score={opt.saveScore} showLabel={false} size={52} />
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <QualityBadge quality={opt.recommendCash ? "pay-cash" : opt.quality} />
        {opt.hasEnoughPoints ? (
          <Badge className="border-emerald-200 bg-emerald-50 text-emerald-700">
            You can book this
          </Badge>
        ) : (
          <Badge className="border-rose-200 bg-rose-50 text-rose-700">
            Short {formatPoints(opt.pointShortfall)} pts
          </Badge>
        )}
      </div>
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
          <p className="text-ink-muted">Saves</p>
          <p className="font-bold">{formatUSD(opt.cashSaved)}</p>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between">
        {opt.transferFrom ? (
          <span className="flex items-center gap-1.5">
            <ProgramTag id={opt.transferFrom} />
            <span aria-hidden>→</span>
            <ProgramTag id={opt.program} />
          </span>
        ) : (
          <ProgramTag id={opt.program} />
        )}
        <Link
          href={`/search?origin=${op.origin}&destination=${op.destination}&month=${op.month}&cabin=${op.cabin}`}
          className="text-sm font-semibold text-brand-700 hover:underline"
        >
          View →
        </Link>
      </div>
    </Card>
  );
}

export default function DashboardPage() {
  const { balances, hydrated } = useWallet();
  const { searches, remove } = useSavedSearches();
  const [ops, setOps] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!hydrated) return;
    let active = true;
    setLoading(true);
    getBestOpportunities(balances).then((r) => {
      if (active) {
        setOps(r);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [hydrated, balances]);

  const totals = useMemo(() => {
    let points = 0;
    let value = 0;
    for (const id of ALL_PROGRAM_IDS) {
      const bal = balances[id] ?? 0;
      points += bal;
      value += (bal * getProgram(id).baselineCpp) / 100;
    }
    return { points, value };
  }, [balances]);

  const topBalances = useMemo(
    () =>
      ALL_PROGRAM_IDS.map((id) => ({ id, bal: balances[id] ?? 0 }))
        .filter((b) => b.bal > 0)
        .sort((a, b) => b.bal - a.bal)
        .slice(0, 6),
    [balances],
  );

  const savings = ops.filter((o) => !o.option.recommendCash && o.option.cashSaved > 0).slice(0, 3);
  const totalPossibleSavings = savings.reduce((sum, o) => sum + o.option.cashSaved, 0);

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="overflow-hidden rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-600 to-brand-800 p-6 text-white shadow-lift">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-xl">
            <h1 className="text-2xl font-black sm:text-3xl">
              What&apos;s the smartest way to travel on the points you already
              have?
            </h1>
            <p className="mt-2 text-sm text-brand-50">
              We compare cash vs points, find the best transfer partner, and tell
              you exactly when to go — all from your wallet.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/search" className="btn bg-white text-brand-700 hover:bg-brand-50">
                Find my best options
              </Link>
              <Link
                href="/wallet"
                className="btn border border-white/40 text-white hover:bg-white/10"
              >
                Update my wallet
              </Link>
            </div>
          </div>
          <div className="rounded-2xl bg-white/10 p-4 backdrop-blur">
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-100">
              Your points
            </p>
            <p className="text-3xl font-black">{formatPoints(totals.points)}</p>
            <p className="text-sm text-brand-50">
              ≈ {formatUSD(totals.value)} in travel value
            </p>
          </div>
        </div>
      </section>

      {/* You could save money by… */}
      <section>
        <SectionHeading
          title="You could save money by…"
          subtitle={
            totalPossibleSavings > 0
              ? `Up to ${formatUSD(totalPossibleSavings)} across these picks.`
              : "Top ways your points beat cash right now."
          }
        />
        {loading ? (
          <EmptyState title="Scanning opportunities…" />
        ) : savings.length === 0 ? (
          <EmptyState
            title="No standout points deals right now"
            hint="Add balances in your wallet to unlock more."
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            {savings.map((o) => (
              <Card key={o.option.id} className="border-emerald-100 bg-emerald-50 p-4">
                <p className="text-sm font-bold text-emerald-900">
                  {airportLabel(o.origin)} → {airportLabel(o.destination)}
                </p>
                <p className="mt-1 text-2xl font-black text-emerald-700">
                  Save {formatUSD(o.option.cashSaved)}
                </p>
                <p className="mt-1 text-xs text-emerald-800">
                  {o.option.transferFrom
                    ? `Transfer to ${getProgram(o.option.program).shortName}`
                    : `Book ${getProgram(o.option.program).shortName}`}{" "}
                  · {formatCpp(o.option.centsPerPoint)}/pt · {monthName(o.month)}
                </p>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Best current opportunities */}
      <section>
        <SectionHeading
          title="Best current opportunities"
          subtitle="Featured routes ranked by your Save Me Money Score."
          action={
            <Link href="/dream" className="text-sm font-semibold text-brand-700 hover:underline">
              More trip ideas →
            </Link>
          }
        />
        {loading ? (
          <EmptyState title="Loading opportunities…" />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {ops.slice(0, 6).map((o) => (
              <OpportunityCard key={`${o.origin}-${o.destination}`} op={o} />
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Wallet snapshot */}
        <section>
          <SectionHeading
            title="Your points balances"
            action={
              <Link href="/wallet" className="text-sm font-semibold text-brand-700 hover:underline">
                Edit →
              </Link>
            }
          />
          <Card className="p-5">
            {topBalances.length === 0 ? (
              <EmptyState
                title="No balances yet"
                hint="Add your points in the wallet to get personalized advice."
              />
            ) : (
              <div className="space-y-3">
                {topBalances.map(({ id, bal }) => {
                  const p = getProgram(id);
                  const pct = totals.points > 0 ? (bal / (topBalances[0]?.bal || 1)) * 100 : 0;
                  return (
                    <div key={id}>
                      <div className="mb-1 flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 font-semibold text-ink-soft">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: p.color }}
                          />
                          {p.name}
                        </span>
                        <span className="font-bold">{formatPoints(bal)}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, backgroundColor: p.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </section>

        {/* Saved searches */}
        <section>
          <SectionHeading
            title="Saved searches"
            action={
              <Link href="/search" className="text-sm font-semibold text-brand-700 hover:underline">
                New search →
              </Link>
            }
          />
          <Card className="p-5">
            {searches.length === 0 ? (
              <EmptyState
                title="No saved searches"
                hint="Run a flight search and hit “Save this search” to pin it here."
              />
            ) : (
              <ul className="space-y-2">
                {searches.map((s) => (
                  <li
                    key={s.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {s.label}
                      </p>
                      <p className="text-xs text-ink-muted">
                        Saved {formatDate(s.createdAt.slice(0, 10))}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Link
                        href={`/search?origin=${s.params.origin}&destination=${
                          s.params.destination
                        }${s.params.flexibleMonth ? `&month=${s.params.flexibleMonth}` : ""}&cabin=${
                          s.params.cabin
                        }`}
                        className="text-sm font-semibold text-brand-700 hover:underline"
                      >
                        Open
                      </Link>
                      <button
                        onClick={() => remove(s.id)}
                        className="text-sm font-semibold text-ink-muted hover:text-rose-600"
                      >
                        Remove
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>
      </div>
    </div>
  );
}
