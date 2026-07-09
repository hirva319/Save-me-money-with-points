// Lightweight airport lookup used for friendly labels in the UI and to power
// the search autocomplete datalists. This is intentionally small (mock data
// scope) but structured so a real airport dataset can drop in later.

export interface Airport {
  code: string;
  city: string;
  country: string;
  name: string;
}

export const AIRPORTS: Airport[] = [
  { code: "AUS", city: "Austin", country: "USA", name: "Austin-Bergstrom" },
  { code: "IAH", city: "Houston", country: "USA", name: "Houston Intercontinental" },
  { code: "JFK", city: "New York", country: "USA", name: "John F. Kennedy" },
  { code: "NRT", city: "Tokyo", country: "Japan", name: "Tokyo Narita" },
  { code: "HND", city: "Tokyo", country: "Japan", name: "Tokyo Haneda" },
  { code: "AMD", city: "Ahmedabad", country: "India", name: "Sardar Vallabhbhai Patel" },
  { code: "MAD", city: "Madrid", country: "Spain", name: "Adolfo Suárez Madrid-Barajas" },
  { code: "BCN", city: "Barcelona", country: "Spain", name: "Josep Tarradellas Barcelona-El Prat" },
  { code: "SJO", city: "San José", country: "Costa Rica", name: "Juan Santamaría" },
  { code: "LIS", city: "Lisbon", country: "Portugal", name: "Humberto Delgado" },
  { code: "DXB", city: "Dubai", country: "UAE", name: "Dubai International" },
  { code: "LHR", city: "London", country: "UK", name: "London Heathrow" },
];

const byCode = new Map(AIRPORTS.map((a) => [a.code, a]));

export function airportLabel(code: string): string {
  const a = byCode.get(code.toUpperCase());
  return a ? `${a.city} (${a.code})` : code.toUpperCase();
}

export function getAirport(code: string): Airport | undefined {
  return byCode.get(code.toUpperCase());
}
