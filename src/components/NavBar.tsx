"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const LINKS = [
  { href: "/", label: "Dashboard" },
  { href: "/wallet", label: "Points Wallet" },
  { href: "/search", label: "Flight Search" },
  { href: "/calendar", label: "Best Time" },
  { href: "/dream", label: "Dream Trips" },
  { href: "/partners", label: "Transfer Guide" },
];

export function NavBar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-lg font-black text-white shadow-sm">
            $
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-extrabold text-ink">
              Save Me Money
            </span>
            <span className="block text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              With Points
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                isActive(link.href)
                  ? "bg-brand-50 text-brand-700"
                  : "text-ink-soft hover:bg-slate-100"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <button
          type="button"
          aria-label="Toggle navigation"
          onClick={() => setOpen((v) => !v)}
          className="btn-ghost md:hidden"
        >
          Menu
        </button>
      </div>

      {open && (
        <nav className="grid gap-1 border-t border-slate-200 px-4 py-2 md:hidden">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                isActive(link.href)
                  ? "bg-brand-50 text-brand-700"
                  : "text-ink-soft hover:bg-slate-100"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
