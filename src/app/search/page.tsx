"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  DEFAULT_SEARCH,
  SearchForm,
  SearchFormValues,
  toSearchParams,
} from "@/components/SearchForm";
import { BookingOptionCard } from "@/components/BookingOptionCard";
import { Card, EmptyState, SectionHeading, Stat } from "@/components/ui";
import { useSavedSearches, useWallet } from "@/lib/hooks";
import { airportLabel } from "@/lib/airports";
import { CABIN_LABELS, formatDate, formatUSD, monthName } from "@/lib/format";
import { runFlightSearch, type FlightSearchResult } from "@/lib/search";
import type { FlightSearchParams } from "@/lib/types";

function CashOptionCard({ result }: { result: FlightSearchResult }) {
  if (!result.cashFare) return null;
  return (
    <Card className="border-slate-300 bg-slate-50 p-5">
      <div className="flex items-center justify-between">
        <div>
          <span className="badge border-slate-300 bg-white text-slate-700">
            Best cash option
          </span>
          <h3 className="mt-2 text-base font-bold text-ink">
            Pay cash on {result.cashFare.carrier}
          </h3>
          <p className="text-sm text-ink-muted">
            {CABIN_LABELS[result.cashFare.cabin]} ·{" "}
            {result.params.travelers} traveler
            {result.params.travelers > 1 ? "s" : ""}
          </p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-black text-ink">
            {formatUSD(result.cashPrice)}
          </p>
          <p className="text-xs text-ink-muted">total, no points used</p>
        </div>
      </div>
    </Card>
  );
}

function Results({ result }: { result: FlightSearchResult }) {
  const options = result.options;
  const top = options.slice(0, 8);

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Stat
            label="Route"
            value={`${result.params.origin} → ${result.params.destination}`}
            sub={`${airportLabel(result.params.origin)} to ${airportLabel(
              result.params.destination,
            )}`}
          />
          <Stat
            label="Travel date"
            value={formatDate(result.chosenDate)}
            sub={result.returnDate ? `Return ${formatDate(result.returnDate)}` : "One way"}
          />
          <Stat label="Cabin" value={CABIN_LABELS[result.params.cabin]} />
          <Stat label="Cash price" value={formatUSD(result.cashPrice)} />
        </div>
        {result.flexNote && (
          <p className="mt-3 rounded-xl border border-brand-100 bg-brand-50 p-3 text-sm font-medium text-brand-800">
            {result.flexNote}
          </p>
        )}
      </Card>

      <CashOptionCard result={result} />

      {top.length === 0 ? (
        <EmptyState
          title="No award options for this route yet"
          hint="Try one of the seeded routes (e.g. AUS→NRT, IAH→DXB, AUS→LHR)."
        />
      ) : (
        <div className="space-y-3">
          {top.map((option, i) => (
            <BookingOptionCard key={option.id} option={option} highlight={i === 0} />
          ))}
        </div>
      )}
    </div>
  );
}

function SearchPageInner() {
  const searchParams = useSearchParams();
  const { balances, hydrated } = useWallet();
  const { add } = useSavedSearches();

  const [values, setValues] = useState<SearchFormValues>(DEFAULT_SEARCH);
  const [result, setResult] = useState<FlightSearchResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);

  // Prefill from query string (e.g. deep links from the dashboard / calendar).
  useEffect(() => {
    const origin = searchParams.get("origin");
    const destination = searchParams.get("destination");
    const month = searchParams.get("month");
    const cabin = searchParams.get("cabin");
    if (origin || destination || month || cabin) {
      setValues((v) => ({
        ...v,
        origin: origin?.toUpperCase() ?? v.origin,
        destination: destination?.toUpperCase() ?? v.destination,
        flexibleMonth: month ? Number(month) : v.flexibleMonth,
        dateMode: month ? "flexible" : v.dateMode,
        cabin: (cabin as SearchFormValues["cabin"]) ?? v.cabin,
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runSearch = useCallback(
    async (params: FlightSearchParams) => {
      setSubmitting(true);
      setSaved(false);
      try {
        const r = await runFlightSearch(params);
        setResult(r);
      } finally {
        setSubmitting(false);
      }
    },
    [],
  );

  const handleSubmit = () => {
    runSearch(toSearchParams(values, balances));
  };

  const handleSave = () => {
    if (!result) return;
    add({
      id: `s-${Date.now()}`,
      createdAt: new Date().toISOString(),
      label: `${result.params.origin} → ${result.params.destination} · ${
        result.params.flexibleMonth
          ? monthName(result.params.flexibleMonth)
          : formatDate(result.chosenDate)
      } · ${CABIN_LABELS[result.params.cabin]}`,
      params: result.params,
    });
    setSaved(true);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-ink">Flight Search</h1>
        <p className="text-sm text-ink-muted">
          Compare cash vs points, transfer partners, and value — ranked for your
          wallet.
        </p>
      </div>

      <SearchForm
        values={values}
        onChange={setValues}
        onSubmit={handleSubmit}
        submitting={submitting || !hydrated}
      />

      {result && (
        <div>
          <SectionHeading
            title="Ranked booking options"
            subtitle="Sorted by your Save Me Money Score."
            action={
              <button className="btn-ghost" onClick={handleSave} disabled={saved}>
                {saved ? "Saved ✓" : "Save this search"}
              </button>
            }
          />
          <Results result={result} />
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="p-6 text-ink-muted">Loading…</div>}>
      <SearchPageInner />
    </Suspense>
  );
}
