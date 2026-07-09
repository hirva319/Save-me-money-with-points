import { MockFlightDataProvider } from "./MockFlightDataProvider";
import type { FlightDataProvider } from "./FlightDataProvider";

// Single place that decides which data provider the app uses. Swap or extend
// this (e.g. read an env flag to pick a real provider) without touching callers.
let provider: FlightDataProvider = new MockFlightDataProvider();

export function getFlightDataProvider(): FlightDataProvider {
  return provider;
}

/** Allows tests or future real integrations to inject a different provider. */
export function setFlightDataProvider(next: FlightDataProvider): void {
  provider = next;
}

export type { FlightDataProvider, FlightQuery } from "./FlightDataProvider";
