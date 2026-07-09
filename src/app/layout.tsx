import type { Metadata } from "next";
import "./globals.css";
import { NavBar } from "@/components/NavBar";

export const metadata: Metadata = {
  title: "Save Me Money With Points",
  description:
    "Decide whether to book with cash or points, which transfer partner to use, and when to travel for the best value — all from the points you already have.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <NavBar />
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 py-8 text-center text-xs text-ink-muted">
          Save Me Money With Points · MVP running on mock data. No affiliation
          with any airline, hotel, or card issuer. Always verify award pricing
          before booking.
        </footer>
      </body>
    </html>
  );
}
