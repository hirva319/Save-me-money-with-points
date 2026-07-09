-- Save Me Money With Points — initial schema
-- Postgres / Supabase. Run with the Supabase CLI (`supabase db push`) or paste
-- into the SQL editor. Row Level Security is enabled so each user only sees
-- their own rows once Supabase Auth is wired up.

-- ---------------------------------------------------------------------------
-- Reference tables (public read): loyalty programs & transfer partners.
-- ---------------------------------------------------------------------------
create table if not exists public.loyalty_programs (
  id           text primary key,
  name         text not null,
  short_name   text not null,
  kind         text not null check (kind in ('credit-card', 'airline', 'hotel')),
  issuer       text,
  baseline_cpp numeric(4,2) not null default 1.5,
  color        text
);

create table if not exists public.transfer_partners (
  id          text primary key,
  from_program text not null references public.loyalty_programs (id),
  to_program   text not null references public.loyalty_programs (id),
  ratio_from  integer not null default 1,
  ratio_to    integer not null default 1,
  speed       text not null,
  speed_score integer not null default 50,
  notes       text,
  best_uses   text[] not null default '{}'
);

-- ---------------------------------------------------------------------------
-- User-scoped tables.
-- ---------------------------------------------------------------------------
-- `users` mirrors auth.users with app-specific profile fields.
create table if not exists public.users (
  id           uuid primary key references auth.users (id) on delete cascade,
  email        text,
  display_name text,
  created_at   timestamptz not null default now()
);

create table if not exists public.point_balances (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.users (id) on delete cascade,
  program_id text not null references public.loyalty_programs (id),
  balance    integer not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now(),
  unique (user_id, program_id)
);

create table if not exists public.saved_searches (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.users (id) on delete cascade,
  label      text not null,
  params     jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.recommendations (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.users (id) on delete cascade,
  search_id   uuid references public.saved_searches (id) on delete set null,
  program_id  text references public.loyalty_programs (id),
  save_score  integer,
  payload     jsonb not null,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Mock market data (public read). A real integration can replace/augment these
-- via the FlightDataProvider interface without schema changes.
-- ---------------------------------------------------------------------------
create table if not exists public.mock_cash_fares (
  id          text primary key,
  origin      text not null,
  destination text not null,
  travel_date date not null,
  return_date date,
  cabin       text not null,
  trip_type   text not null,
  price       numeric(10,2) not null,
  carrier     text
);

create table if not exists public.mock_award_deals (
  id            text primary key,
  origin        text not null,
  destination   text not null,
  travel_date   date not null,
  return_date   date,
  cabin         text not null,
  trip_type     text not null,
  program_id    text not null references public.loyalty_programs (id),
  points_required integer not null,
  taxes_and_fees  numeric(10,2) not null default 0,
  carrier       text,
  note          text
);

-- ---------------------------------------------------------------------------
-- Row Level Security.
-- ---------------------------------------------------------------------------
alter table public.users            enable row level security;
alter table public.point_balances   enable row level security;
alter table public.saved_searches   enable row level security;
alter table public.recommendations  enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where policyname = 'users_self') then
    create policy users_self on public.users
      for all using (auth.uid() = id) with check (auth.uid() = id);
  end if;

  if not exists (select 1 from pg_policies where policyname = 'balances_owner') then
    create policy balances_owner on public.point_balances
      for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;

  if not exists (select 1 from pg_policies where policyname = 'searches_owner') then
    create policy searches_owner on public.saved_searches
      for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;

  if not exists (select 1 from pg_policies where policyname = 'recs_owner') then
    create policy recs_owner on public.recommendations
      for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;
end $$;

-- Reference + mock tables are world-readable.
alter table public.loyalty_programs enable row level security;
alter table public.transfer_partners enable row level security;
alter table public.mock_cash_fares  enable row level security;
alter table public.mock_award_deals enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where policyname = 'programs_read') then
    create policy programs_read on public.loyalty_programs for select using (true);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'partners_read') then
    create policy partners_read on public.transfer_partners for select using (true);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'cash_read') then
    create policy cash_read on public.mock_cash_fares for select using (true);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'awards_read') then
    create policy awards_read on public.mock_award_deals for select using (true);
  end if;
end $$;

-- Auto-create a public.users row when someone signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.users (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
