import { generateAwardDeals, generateCashFare } from "../mockData";
import type { AwardDeal, CashFare } from "../types";
import type { FlightDataProvider, FlightQuery } from "./FlightDataProvider";

// Mock implementation backed by the deterministic generator in mockData.ts.
// Async by design so that the real, network-backed providers added later are
// drop-in compatible.
export class MockFlightDataProvider implements FlightDataProvider {
  readonly name = "MockFlightDataProvider";

  async searchCashFares(params: FlightQuery): Promise<CashFare[]> {
    const fare = generateCashFare(
      params.origin,
      params.destination,
      params.date,
      params.cabin,
      params.tripType,
    );
    return fare ? [fare] : [];
  }

  async searchAwardDeals(params: FlightQuery): Promise<AwardDeal[]> {
    return generateAwardDeals(
      params.origin,
      params.destination,
      params.date,
      params.cabin,
      params.tripType,
    );
  }
}
