import type { Destination } from "./types";

// Destinations used by the Dream Trip Finder. Airports here line up with the
// mock award/cash data so a suggested trip always has bookable options.

export const DESTINATIONS: Destination[] = [
  {
    id: "tokyo",
    city: "Tokyo",
    country: "Japan",
    region: "Asia",
    airport: "NRT",
    vibes: ["city", "international", "luxury"],
    bestMonths: [3, 4, 10, 11],
    summary:
      "World-class food and culture. Star Alliance business class here is one of the best points values anywhere.",
  },
  {
    id: "madrid",
    city: "Madrid",
    country: "Spain",
    region: "Europe",
    airport: "MAD",
    vibes: ["city", "international"],
    bestMonths: [4, 5, 6, 9, 10],
    summary:
      "Vibrant European capital with famously cheap cash fares — often better to save your points here.",
  },
  {
    id: "lisbon",
    city: "Lisbon",
    country: "Portugal",
    region: "Europe",
    airport: "LIS",
    vibes: ["city", "beach", "international"],
    bestMonths: [4, 5, 6, 9, 10],
    summary:
      "Sunny, walkable, and affordable. Flying Blue promo awards frequently pop up for Portugal.",
  },
  {
    id: "costa-rica",
    city: "San José",
    country: "Costa Rica",
    region: "Central America",
    airport: "SJO",
    vibes: ["nature", "beach"],
    bestMonths: [12, 1, 2, 3, 4],
    summary:
      "Rainforests, beaches, and wildlife. Short award distances keep points prices low.",
  },
  {
    id: "dubai",
    city: "Dubai",
    country: "UAE",
    region: "Middle East",
    airport: "DXB",
    vibes: ["city", "luxury", "international"],
    bestMonths: [11, 12, 1, 2, 3],
    summary:
      "Ultra-modern city and a gateway to premium-cabin sweet spots on Emirates and Qatar.",
  },
  {
    id: "london",
    city: "London",
    country: "UK",
    region: "Europe",
    airport: "LHR",
    vibes: ["city", "international"],
    bestMonths: [5, 6, 7, 8, 9],
    summary:
      "Iconic and easy to reach — but watch the sky-high UK departure taxes on award tickets.",
  },
  {
    id: "new-york",
    city: "New York",
    country: "USA",
    region: "North America",
    airport: "JFK",
    vibes: ["city"],
    bestMonths: [4, 5, 6, 9, 10, 12],
    summary:
      "A quick domestic hop. Great for burning smaller balances or transferable-point promos.",
  },
  {
    id: "ahmedabad",
    city: "Ahmedabad",
    country: "India",
    region: "Asia",
    airport: "AMD",
    vibes: ["city", "international"],
    bestMonths: [11, 12, 1, 2],
    summary:
      "Long-haul route to India where business-class points redemptions dramatically beat cash.",
  },
];

export function getDestination(id: string): Destination | undefined {
  return DESTINATIONS.find((d) => d.id === id);
}
