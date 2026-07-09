"use client";

import { useMemo, useState } from "react";
import { Badge, Card, ProgramTag, SectionHeading } from "@/components/ui";
import {
  CREDIT_CARD_PROGRAMS,
  TRANSFER_PARTNERS,
  getProgram,
} from "@/lib/programs";
import type { ProgramId, TransferPartner } from "@/lib/types";

function speedTone(score: number): string {
  if (score >= 90) return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (score >= 60) return "border-amber-200 bg-amber-50 text-amber-700";
  return "border-rose-200 bg-rose-50 text-rose-700";
}

function PartnerRow({ partner }: { partner: TransferPartner }) {
  return (
    <div className="flex flex-col gap-2 border-t border-slate-100 py-3 first:border-t-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2">
        <ProgramTag id={partner.to} />
        <span className="text-xs text-ink-muted">
          {partner.ratio[0]}:{partner.ratio[1]} ratio
        </span>
      </div>
      <div className="flex flex-1 flex-wrap items-center gap-2 sm:justify-end">
        <Badge className={speedTone(partner.speedScore)}>{partner.speed}</Badge>
        {partner.bestUses.slice(0, 2).map((use) => (
          <Badge key={use} className="border-slate-200 bg-slate-50 text-ink-soft">
            {use}
          </Badge>
        ))}
      </div>
      {partner.notes && (
        <p className="text-xs text-ink-muted sm:w-full sm:text-right">
          {partner.notes}
        </p>
      )}
    </div>
  );
}

export default function PartnersPage() {
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState<ProgramId | "all">("all");

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CREDIT_CARD_PROGRAMS.filter((cardId) => from === "all" || from === cardId)
      .map((cardId) => {
        const card = getProgram(cardId);
        const partners = TRANSFER_PARTNERS.filter((p) => p.from === cardId).filter(
          (p) => {
            if (!q) return true;
            const dest = getProgram(p.to);
            return (
              card.name.toLowerCase().includes(q) ||
              dest.name.toLowerCase().includes(q) ||
              p.bestUses.some((u) => u.toLowerCase().includes(q)) ||
              (p.notes ?? "").toLowerCase().includes(q)
            );
          },
        );
        return { card, partners };
      })
      .filter((g) => g.partners.length > 0);
  }, [query, from]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-ink">Transfer Partner Guide</h1>
        <p className="text-sm text-ink-muted">
          Which airline or hotel program each credit-card currency feeds, how
          fast the transfer is, and what it&apos;s best for.
        </p>
      </div>

      <Card className="grid gap-4 p-5 sm:grid-cols-[1fr_auto]">
        <div>
          <label className="label">Search partners &amp; uses</label>
          <input
            className="input"
            placeholder="e.g. Aeroplan, business class, Hyatt"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div>
          <label className="label">Credit-card program</label>
          <select
            className="input"
            value={from}
            onChange={(e) => setFrom(e.target.value as ProgramId | "all")}
          >
            <option value="all">All programs</option>
            {CREDIT_CARD_PROGRAMS.map((id) => (
              <option key={id} value={id}>
                {getProgram(id).name}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {groups.length === 0 ? (
        <p className="text-center text-sm text-ink-muted">
          No partners match your search.
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {groups.map(({ card, partners }) => (
            <Card key={card.id} className="p-5">
              <SectionHeading
                title={card.name}
                subtitle={`${partners.length} transfer partner${
                  partners.length > 1 ? "s" : ""
                }`}
                action={
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: card.color }}
                  />
                }
              />
              <div>
                {partners.map((p) => (
                  <PartnerRow key={p.id} partner={p} />
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
