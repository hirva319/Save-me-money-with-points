"use client";

import type { PointBalances, SavedSearch } from "./types";

// -----------------------------------------------------------------------------
// Client-side persistence for the points wallet and saved searches.
//
// This layer is intentionally storage-agnostic. Today it reads/writes the
// browser's localStorage so the MVP is fully usable with zero backend setup.
// When Supabase credentials are configured, these functions are the single
// place to swap in Supabase queries (the shapes already match the Postgres
// tables in supabase/migrations), leaving every page untouched.
// -----------------------------------------------------------------------------

const WALLET_KEY = "smmwp:wallet";
const SEARCHES_KEY = "smmwp:saved-searches";

function readJSON<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    // Notify same-tab listeners (the native `storage` event only fires cross-tab).
    window.dispatchEvent(new CustomEvent("smmwp:storage", { detail: { key } }));
  } catch {
    /* ignore quota / privacy-mode errors */
  }
}

// A friendly, non-empty starter wallet so first-time users immediately see the
// engine at work. Users can edit or zero these out on the Wallet page.
export const DEMO_BALANCES: PointBalances = {
  "chase-ur": 145000,
  "amex-mr": 90000,
  "capital-one": 60000,
  bilt: 40000,
  united: 55000,
  aadvantage: 30000,
  hyatt: 25000,
};

export function loadBalances(): PointBalances {
  return readJSON<PointBalances>(WALLET_KEY, DEMO_BALANCES);
}

export function saveBalances(balances: PointBalances): void {
  writeJSON(WALLET_KEY, balances);
}

export function loadSavedSearches(): SavedSearch[] {
  return readJSON<SavedSearch[]>(SEARCHES_KEY, []);
}

export function saveSearch(search: SavedSearch): SavedSearch[] {
  const existing = loadSavedSearches();
  const next = [search, ...existing].slice(0, 30);
  writeJSON(SEARCHES_KEY, next);
  return next;
}

export function deleteSavedSearch(id: string): SavedSearch[] {
  const next = loadSavedSearches().filter((s) => s.id !== id);
  writeJSON(SEARCHES_KEY, next);
  return next;
}
