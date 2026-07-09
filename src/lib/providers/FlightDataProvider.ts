import type { AwardDeal, CabinClass, CashFare, TripType } from "../types";

// -----------------------------------------------------------------------------
// The data-source abstraction. The recommendation engine and every page depend
// ONLY on this interface — never on the mock generator directly. To add a real
// data source later (Seats.aero, award search APIs, cash fare APIs, etc.),
// implement this interface and register it in providers/index.ts. Nothing in
// the engine or UI needs to change.
// -----------------------------------------------------------------------------

export interface FlightQuery {
  origin: string;
  destination: string;
  date: string;
  returnDate?: string;
  cabin: CabinClass;
  tripType: TripType;
}

export interface FlightDataProvider {
  readonly name: string;
  searchCashFares(params: FlightQuery): Promise<CashFare[]>;
  searchAwardDeals(params: FlightQuery): Promise<AwardDeal[]>;
}
