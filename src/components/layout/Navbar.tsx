"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Mina Decks" },
  { href: "/cards", label: "Kortsök" },
] as const;

export function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === "/") {
      return pathname === "/" || pathname.startsWith("/decks");
    }
    return pathname.startsWith(href);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle bg-surface">
      <div className="mx-auto flex h-12 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex h-full items-center gap-7">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-bold tracking-tight text-foreground transition-colors hover:text-accent"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="h-4.5 w-4.5 shrink-0 text-accent"
            >
              <rect
                x="4.5"
                y="2.5"
                width="15"
                height="19"
                rx="2"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <path
                d="M12 7L15.75 12L12 17L8.25 12L12 7Z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="12" r="1.4" fill="currentColor" />
            </svg>
            <span>MTG-Planer</span>
          </Link>

          <nav
            aria-label="Huvudnavigering"
            className="hidden h-full items-center gap-5 sm:flex"
          >
            {NAV_ITEMS.map(({ href, label }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex h-full items-center border-b-2 px-0.5 text-sm font-medium transition-colors ${
                    active
                      ? "border-accent text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation"
          aria-label={mobileMenuOpen ? "Stäng meny" : "Öppna meny"}
          className="inline-flex items-center justify-center rounded p-1.5 text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-foreground sm:hidden"
        >
          {mobileMenuOpen ? (
            <X className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Menu className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileMenuOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Mobilnavigering"
          className="border-t border-border-subtle bg-surface px-4 py-2 sm:hidden"
        >
          <div className="flex flex-col">
            {NAV_ITEMS.map(({ href, label }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`border-l-2 py-2 pl-3 text-sm font-medium transition-colors ${
                    active
                      ? "border-accent text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
