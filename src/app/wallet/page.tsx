"use client";

import { useMemo } from "react";
import { Card, SectionHeading, Stat } from "@/components/ui";
import { useWallet } from "@/lib/hooks";
import { DEMO_BALANCES } from "@/lib/storage";
import {
  CREDIT_CARD_PROGRAMS,
  TRAVEL_PROGRAMS,
  getProgram,
} from "@/lib/programs";
import { formatPoints, formatUSD } from "@/lib/format";
import type { PointBalances, ProgramId } from "@/lib/types";

function ProgramInput({
  id,
  value,
  onChange,
}: {
  id: ProgramId;
  value: number;
  onChange: (n: number) => void;
}) {
  const program = getProgram(id);
  const estValue = (value * program.baselineCpp) / 100;
  return (
    <Card className="p-4">
      <div className="mb-2 flex items-center gap-2">
        <span
          className="h-3 w-3 rounded-full"
          style={{ backgroundColor: program.color }}
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-ink">{program.name}</p>
          <p className="text-[11px] text-ink-muted">
            {program.issuer} · ~{program.baselineCpp.toFixed(1)}¢/pt
          </p>
        </div>
      </div>
      <input
        type="number"
        min={0}
        step={1000}
        inputMode="numeric"
        className="input"
        value={value === 0 ? "" : value}
        placeholder="0"
        onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
      />
      <p className="mt-1 text-right text-xs text-ink-muted">
        ≈ {formatUSD(estValue)} of value
      </p>
    </Card>
  );
}

export default function WalletPage() {
  const { balances, setBalances, hydrated } = useWallet();

  const setOne = (id: ProgramId, n: number) =>
    setBalances({ ...balances, [id]: n });

  const totals = useMemo(() => {
    let points = 0;
    let value = 0;
    for (const id of [...CREDIT_CARD_PROGRAMS, ...TRAVEL_PROGRAMS]) {
      const bal = balances[id] ?? 0;
      points += bal;
      value += (bal * getProgram(id).baselineCpp) / 100;
    }
    return { points, value };
  }, [balances]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-ink">Points Wallet</h1>
          <p className="text-sm text-ink-muted">
            Enter what you actually have. Everything else in the app runs off
            these balances.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            className="btn-ghost"
            onClick={() => setBalances({ ...DEMO_BALANCES })}
          >
            Load demo
          </button>
          <button
            className="btn-ghost"
            onClick={() => setBalances({} as PointBalances)}
          >
            Clear all
          </button>
        </div>
      </div>

      <Card className="p-5">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Stat label="Total points" value={formatPoints(totals.points)} />
          <Stat
            label="Estimated value"
            value={formatUSD(totals.value)}
            sub="at baseline redemption rates"
          />
          <Stat
            label="Programs funded"
            value={
              [...CREDIT_CARD_PROGRAMS, ...TRAVEL_PROGRAMS].filter(
                (id) => (balances[id] ?? 0) > 0,
              ).length
            }
          />
        </div>
      </Card>

      <section>
        <SectionHeading
          title="Transferable credit-card points"
          subtitle="The most flexible currencies — they feed multiple airline & hotel partners."
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CREDIT_CARD_PROGRAMS.map((id) => (
            <ProgramInput
              key={id}
              id={id}
              value={hydrated ? balances[id] ?? 0 : 0}
              onChange={(n) => setOne(id, n)}
            />
          ))}
        </div>
      </section>

      <section>
        <SectionHeading
          title="Airline & hotel programs"
          subtitle="Points sitting directly with a travel program."
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TRAVEL_PROGRAMS.map((id) => (
            <ProgramInput
              key={id}
              id={id}
              value={hydrated ? balances[id] ?? 0 : 0}
              onChange={(n) => setOne(id, n)}
            />
          ))}
        </div>
      </section>

      <p className="text-center text-xs text-ink-muted">
        Balances are saved to this browser automatically. Connect Supabase to
        sync them to your account.
      </p>
    </div>
  );
}
