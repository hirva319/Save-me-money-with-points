"use client";

import { useState } from "react";
import { AIRPORTS } from "@/lib/airports";
import { ALL_PROGRAM_IDS, getProgram } from "@/lib/programs";
import { CABIN_LABELS, MONTHS } from "@/lib/format";
import { PLANNING_YEAR } from "@/lib/search";
import type {
  CabinClass,
  FlightSearchParams,
  PointBalances,
  ProgramId,
  TripType,
} from "@/lib/types";

const CABINS: CabinClass[] = ["economy", "premium", "business", "first"];

export interface SearchFormValues {
  origin: string;
  destination: string;
  tripType: TripType;
  dateMode: "exact" | "flexible";
  date: string;
  flexibleMonth: number;
  travelers: number;
  cabin: CabinClass;
  preferredPrograms: ProgramId[];
}

export const DEFAULT_SEARCH: SearchFormValues = {
  origin: "AUS",
  destination: "NRT",
  tripType: "round-trip",
  dateMode: "flexible",
  date: `${PLANNING_YEAR}-11-05`,
  flexibleMonth: 11,
  travelers: 1,
  cabin: "business",
  preferredPrograms: [],
};

export function toSearchParams(
  values: SearchFormValues,
  balances: PointBalances,
): FlightSearchParams {
  return {
    origin: values.origin.trim().toUpperCase(),
    destination: values.destination.trim().toUpperCase(),
    tripType: values.tripType,
    date: values.dateMode === "exact" ? values.date : undefined,
    flexibleMonth: values.dateMode === "flexible" ? values.flexibleMonth : undefined,
    travelers: values.travelers,
    cabin: values.cabin,
    balances,
    preferredPrograms: values.preferredPrograms,
  };
}

function AirportField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <input
        className="input uppercase"
        list="airport-list"
        value={value}
        maxLength={3}
        onChange={(e) => onChange(e.target.value.toUpperCase())}
        placeholder="AUS"
      />
    </div>
  );
}

export function SearchForm({
  values,
  onChange,
  onSubmit,
  submitting,
}: {
  values: SearchFormValues;
  onChange: (v: SearchFormValues) => void;
  onSubmit: () => void;
  submitting?: boolean;
}) {
  const [showPrograms, setShowPrograms] = useState(false);
  const set = <K extends keyof SearchFormValues>(k: K, v: SearchFormValues[K]) =>
    onChange({ ...values, [k]: v });

  const toggleProgram = (id: ProgramId) => {
    const has = values.preferredPrograms.includes(id);
    set(
      "preferredPrograms",
      has
        ? values.preferredPrograms.filter((p) => p !== id)
        : [...values.preferredPrograms, id],
    );
  };

  return (
    <form
      className="card space-y-4 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <datalist id="airport-list">
        {AIRPORTS.map((a) => (
          <option key={a.code} value={a.code}>
            {a.city} — {a.name}
          </option>
        ))}
      </datalist>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AirportField
          label="From"
          value={values.origin}
          onChange={(v) => set("origin", v)}
        />
        <AirportField
          label="To (airport or region)"
          value={values.destination}
          onChange={(v) => set("destination", v)}
        />
        <div>
          <label className="label">Trip type</label>
          <select
            className="input"
            value={values.tripType}
            onChange={(e) => set("tripType", e.target.value as TripType)}
          >
            <option value="round-trip">Round trip</option>
            <option value="one-way">One way</option>
          </select>
        </div>
        <div>
          <label className="label">Travelers</label>
          <input
            type="number"
            min={1}
            max={9}
            className="input"
            value={values.travelers}
            onChange={(e) =>
              set("travelers", Math.min(9, Math.max(1, Number(e.target.value) || 1)))
            }
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="label">Dates</label>
          <select
            className="input"
            value={values.dateMode}
            onChange={(e) => set("dateMode", e.target.value as "exact" | "flexible")}
          >
            <option value="flexible">Flexible month</option>
            <option value="exact">Exact date</option>
          </select>
        </div>
        {values.dateMode === "flexible" ? (
          <div>
            <label className="label">Month</label>
            <select
              className="input"
              value={values.flexibleMonth}
              onChange={(e) => set("flexibleMonth", Number(e.target.value))}
            >
              {MONTHS.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m} {PLANNING_YEAR}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div>
            <label className="label">Departure date</label>
            <input
              type="date"
              className="input"
              value={values.date}
              onChange={(e) => set("date", e.target.value)}
            />
          </div>
        )}
        <div>
          <label className="label">Cabin</label>
          <select
            className="input"
            value={values.cabin}
            onChange={(e) => set("cabin", e.target.value as CabinClass)}
          >
            {CABINS.map((c) => (
              <option key={c} value={c}>
                {CABIN_LABELS[c]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <button type="submit" className="btn-primary w-full" disabled={submitting}>
            {submitting ? "Searching…" : "Find my best options"}
          </button>
        </div>
      </div>

      <div>
        <button
          type="button"
          className="text-sm font-semibold text-brand-700 hover:underline"
          onClick={() => setShowPrograms((v) => !v)}
        >
          {showPrograms ? "Hide" : "Filter by"} preferred programs
          {values.preferredPrograms.length > 0
            ? ` (${values.preferredPrograms.length})`
            : ""}
        </button>
        {showPrograms && (
          <div className="mt-2 flex flex-wrap gap-2">
            {ALL_PROGRAM_IDS.map((id) => {
              const active = values.preferredPrograms.includes(id);
              return (
                <button
                  type="button"
                  key={id}
                  onClick={() => toggleProgram(id)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    active
                      ? "border-brand-300 bg-brand-50 text-brand-700"
                      : "border-slate-200 bg-white text-ink-soft hover:bg-slate-50"
                  }`}
                >
                  {getProgram(id).shortName}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </form>
  );
}
