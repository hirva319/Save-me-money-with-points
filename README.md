# Save Me Money With Points

Decide the **cheapest and smartest way to travel using the points you already
have.** This app compares cash vs. points, finds the best transfer partner,
tells you when to fly for maximum value, and scores every option with a friendly
**Save Me Money Score (0–100)** — all on mock data, with zero paid APIs.

Built with **Next.js (App Router) · TypeScript · Tailwind CSS · Supabase
(Postgres + Auth, optional)**.

---

## Highlights

- **Dashboard** – wallet snapshot, saved searches, best current opportunities,
  and "You could save money by…" cards.
- **Points Wallet** – manual balances for 15 programs (Chase, Amex, Capital One,
  Citi, Bilt, United, Aeroplan, BA/Qatar Avios, Flying Blue, Virgin Atlantic,
  Emirates, AAdvantage, Southwest, Hyatt). Saved to your browser automatically.
- **Flight Search + Results** – ranked booking options with Best Cash / Best
  Points / Best Transfer / Best Value / Best Low-fee picks, cents-per-point,
  shortfall warnings, difficulty, and a plain-English recommendation.
- **Best Time to Travel** – a color-coded calendar (Excellent → Pay cash) that
  highlights the dates where your points stretch furthest.
- **Dream Trip Finder** – "I have X points, I want a beach/city/nature/luxury
  trip in month M" → ranked destinations.
- **Transfer Partner Guide** – searchable database of card → travel-program
  transfers with ratios, speed, notes, and best uses.

## Architecture

The recommendation engine and UI depend only on **plain data types** and a
**provider interface** — never on the mock generator directly.

```
FlightDataProvider (interface)
  └─ MockFlightDataProvider   ← today (deterministic mock data)
  └─ <RealApiProvider>        ← drop in later, nothing else changes

Recommendation engine (pure functions)
  calculateCentsPerPoint · hasEnoughPoints · calculatePointShortfall
  rankBookingOptions · recommendCashOrPoints · findBestTransferPartner
  findBestTravelDates · generateRecommendationSummary · calculateSaveScore
```

Key files:

| Area | Path |
| --- | --- |
| Domain types | `src/lib/types.ts` |
| Programs & transfer partners | `src/lib/programs.ts` |
| Mock data generator | `src/lib/mockData.ts` |
| Provider interface + mock | `src/lib/providers/` |
| Recommendation engine | `src/lib/recommendation/engine.ts` |
| Save Me Money Score | `src/lib/recommendation/score.ts` |
| Page orchestration | `src/lib/search.ts` |
| Persistence (localStorage today) | `src/lib/storage.ts` |
| Supabase schema + seed | `supabase/` |

### Cents-per-point & rules

```
centsPerPoint = (cashPrice − taxesAndFees) / pointsRequired × 100
```

- `< 1.2¢` → usually **pay cash**
- `1.5–2.0¢` → **good**
- `> 2.0¢` → **excellent**
- Very high taxes/fees, or very cheap cash fares → **save your points**
- Short on points → shows exactly how many more you need

## Getting started

```bash
npm install
npm run dev      # http://localhost:3000
```

The app is **fully functional on mock data with no configuration.** Balances and
saved searches persist in your browser.

### Optional: Supabase

Copy `.env.example` → `.env.local` and set:

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

Then apply the schema (`supabase/migrations/0001_init.sql`) and reference seed
(`supabase/seed.sql`). Tables: `users`, `point_balances`, `loyalty_programs`,
`transfer_partners`, `saved_searches`, `mock_award_deals`, `mock_cash_fares`,
`recommendations` (with row-level security scoped per user). When credentials
are present, `src/lib/storage.ts` is the single place to swap localStorage for
Supabase queries — the shapes already match the tables.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |

## Seeded mock routes

AUS↔NRT (Tokyo), IAH↔AMD (Ahmedabad), AUS↔MAD (Spain), AUS↔SJO (Costa Rica),
AUS↔LIS (Portugal), IAH↔DXB (Dubai), AUS↔JFK (New York), AUS↔LHR (London).
Pricing varies by date, cabin, season, and program.

## Ideas for a v2

- Real award/cash data via Seats.aero / airline & fare APIs behind the existing
  provider interface.
- Transfer *bonuses* (e.g. 25% Amex→Virgin) as first-class engine inputs.
- Multi-currency "pooled" funding (combine two card balances for one award).
- Alerts / watchlists on saved searches when a route crosses your target score.

> Not affiliated with any airline, hotel, or card issuer. Always verify award
> pricing and availability before booking.
