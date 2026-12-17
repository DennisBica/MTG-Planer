"use client";

import { BarChart3 } from "lucide-react";
import {
  MANA_COLOR_STYLES,
  MANA_FILTER_OPTIONS,
  type ManaColorOrColorless,
} from "@/lib/mtg-colors";
import type { DeckStats } from "@/lib/stats/deck-stats";

interface DeckStatsPanelProps {
  stats: DeckStats;
}

const PIP_BAR_COLORS: Record<ManaColorOrColorless, string> = {
  W: "bg-amber-200",
  U: "bg-sky-500",
  B: "bg-zinc-400",
  R: "bg-red-500",
  G: "bg-emerald-500",
  C: "bg-slate-400",
};

export function DeckStatsPanel({ stats }: DeckStatsPanelProps) {
  if (stats.totalCards === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border-subtle bg-surface p-8 text-center">
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent">
          <BarChart3 className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="text-sm font-semibold text-foreground">
          Ingen statistik att visa ännu
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Lägg till kort i Mainboard eller Commander för att se mana curve,
          färgfördelning och korttyper.
        </p>
      </div>
    );
  }

  const maxCurveCount = Math.max(
    1,
    ...stats.manaCurve.map((entry) => entry.count)
  );
  const maxTypeCount = Math.max(
    1,
    ...stats.typeCounts.map((entry) => entry.count)
  );

  return (
    <div className="space-y-5">
      {/* Sammanfattningskort */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border-subtle bg-surface p-4">
          <p className="text-xs text-muted-foreground">Spells / Lands</p>
          <p className="mt-1 text-lg font-bold text-foreground">
            {stats.nonLandCount} / {stats.landCount}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Totalt {stats.totalCards} aktiva kort
          </p>
        </div>

        <div className="rounded-xl border border-border-subtle bg-surface p-4">
          <p className="text-xs text-muted-foreground">
            Snitt-CMC (exkl. länder)
          </p>
          <p className="mt-1 font-mono text-lg font-bold text-accent">
            {stats.averageCmcWithoutLands.toFixed(2)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Endast non-land kort
          </p>
        </div>

        <div className="rounded-xl border border-border-subtle bg-surface p-4">
          <p className="text-xs text-muted-foreground">
            Snitt-CMC (inkl. länder)
          </p>
          <p className="mt-1 font-mono text-lg font-bold text-foreground">
            {stats.averageCmcWithLands.toFixed(2)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Commander + Mainboard
          </p>
        </div>

        <div className="rounded-xl border border-border-subtle bg-surface p-4">
          <p className="text-xs text-muted-foreground">Mana-symboler (pips)</p>
          <p className="mt-1 font-mono text-lg font-bold text-foreground">
            {stats.totalPips}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Färgade & färglösa pips
          </p>
        </div>
      </div>

      {/* Mana Curve */}
      <section className="rounded-xl border border-border-subtle bg-surface p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
            Mana Curve (exkl. länder)
          </h2>
          <span className="text-xs text-muted-foreground">
            {stats.nonLandCount} spells
          </span>
        </div>

        <div
          className="grid h-44 grid-cols-8 items-end gap-2 sm:gap-3"
          role="img"
          aria-label="Stapeldiagram över deckets mana curve"
        >
          {stats.manaCurve.map(({ bucket, count }) => {
            const heightPct = count > 0 ? Math.max(8, (count / maxCurveCount) * 100) : 0;
            return (
              <div
                key={bucket}
                className="flex h-full flex-col items-center justify-end gap-1.5"
              >
                <span className="font-mono text-xs font-semibold text-foreground">
                  {count}
                </span>
                <div className="flex h-28 w-full items-end rounded-md bg-background/70 p-0.5">
                  <div
                    style={{ height: `${heightPct}%` }}
                    className="w-full rounded-sm bg-accent transition-all"
                  />
                </div>
                <span className="font-mono text-xs text-muted-foreground">
                  {bucket}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Färgfördelning & Korttyper */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-xl border border-border-subtle bg-surface p-5">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-foreground">
            Färgfördelning (Mana-pips)
          </h2>

          <div className="space-y-3">
            {MANA_FILTER_OPTIONS.map(({ value, label }) => {
              const count = stats.colorPips[value];
              const pct =
                stats.totalPips > 0
                  ? Math.round((count / stats.totalPips) * 100)
                  : 0;

              return (
                <div key={value} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 font-medium text-foreground">
                      <span
                        className={`inline-flex h-5 w-5 items-center justify-center rounded-full border font-mono text-[10px] font-bold ${MANA_COLOR_STYLES[value]}`}
                      >
                        {value}
                      </span>
                      <span>{label}</span>
                    </span>
                    <span className="font-mono text-muted-foreground">
                      <strong className="text-foreground">{count}</strong> (
                      {pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-background">
                    <div
                      style={{ width: `${pct}%` }}
                      className={`h-full rounded-full transition-all ${PIP_BAR_COLORS[value]}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-border-subtle bg-surface p-5">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-foreground">
            Korttypsfördelning
          </h2>

          <div className="space-y-2.5">
            {stats.typeCounts.map(({ type, count, percentage }) => {
              const widthPct = count > 0 ? Math.max(4, (count / maxTypeCount) * 100) : 0;
              return (
                <div key={type} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">{type}</span>
                    <span className="font-mono text-muted-foreground">
                      <strong className="text-foreground">{count}</strong> (
                      {percentage}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-background">
                    <div
                      style={{ width: `${widthPct}%` }}
                      className="h-full rounded-full bg-indigo-400/80 transition-all"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <p className="mt-4 text-[11px] text-muted-foreground">
            Baserat på Commander + Mainboard (Sideboard och Maybeboard
            exkluderas). Kort med flera typer (t.ex. Artifact Creature) räknas i
            varje matchande typ.
          </p>
        </section>
      </div>
    </div>
  );
}
