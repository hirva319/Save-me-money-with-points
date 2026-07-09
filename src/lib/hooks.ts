"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DEMO_BALANCES,
  deleteSavedSearch,
  loadBalances,
  loadSavedSearches,
  saveBalances,
  saveSearch,
} from "./storage";
import type { PointBalances, SavedSearch } from "./types";

// React bindings over the storage layer. Components read live data and never
// touch localStorage directly. `hydrated` guards against SSR/CSR mismatches:
// the server renders the demo defaults, then the client swaps in stored values.

export function useWallet() {
  const [balances, setBalancesState] = useState<PointBalances>(DEMO_BALANCES);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setBalancesState(loadBalances());
    setHydrated(true);
    const onChange = () => setBalancesState(loadBalances());
    window.addEventListener("smmwp:storage", onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener("smmwp:storage", onChange);
      window.removeEventListener("storage", onChange);
    };
  }, []);

  const update = useCallback((next: PointBalances) => {
    setBalancesState(next);
    saveBalances(next);
  }, []);

  return { balances, setBalances: update, hydrated };
}

export function useSavedSearches() {
  const [searches, setSearches] = useState<SavedSearch[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setSearches(loadSavedSearches());
    setHydrated(true);
    const onChange = () => setSearches(loadSavedSearches());
    window.addEventListener("smmwp:storage", onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener("smmwp:storage", onChange);
      window.removeEventListener("storage", onChange);
    };
  }, []);

  const add = useCallback((search: SavedSearch) => {
    setSearches(saveSearch(search));
  }, []);

  const remove = useCallback((id: string) => {
    setSearches(deleteSavedSearch(id));
  }, []);

  return { searches, add, remove, hydrated };
}
