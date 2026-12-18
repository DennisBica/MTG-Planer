"use client";

import { ManaSymbol } from "@/components/cards/ManaCost";
import {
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
  C: "bg-zinc-500",
};

export function DeckStatsPanel({ stats }: DeckStatsPanelProps) {
  if (stats.totalCards === 0) {
    return (
      <div className="py-10 text-center">
        <p className="text-sm font-medium text-foreground">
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
    <div className="space-y-7">
      {/* Sammanhållen nyckeltalsrad */}
      <dl className="flex flex-wrap items-baseline gap-x-8 gap-y-3 border-b border-border-subtle pb-4">
        <div>
          <dt className="text-xs text-muted-foreground">Spells / Lands</dt>
          <dd className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-foreground">
            {stats.nonLandCount} / {stats.landCount}
            <span className="ml-1.5 font-sans text-xs font-normal text-muted-foreground">
              ({stats.totalCards} aktiva)
            </span>
          </dd>
        </div>

        <div>
          <dt className="text-xs text-muted-foreground">
            Snitt-CMC (exkl. länder)
          </dt>
          <dd className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-accent">
            {stats.averageCmcWithoutLands.toFixed(2)}
          </dd>
        </div>

        <div>
          <dt className="text-xs text-muted-foreground">
            Snitt-CMC (inkl. länder)
          </dt>
          <dd className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-foreground">
            {stats.averageCmcWithLands.toFixed(2)}
          </dd>
        </div>

        <div>
          <dt className="text-xs text-muted-foreground">Mana-symboler (pips)</dt>
          <dd className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-foreground">
            {stats.totalPips}
          </dd>
        </div>
      </dl>

      {/* Mana Curve */}
      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-xs font-semibold text-foreground">
            Mana Curve (exkl. länder)
          </h2>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {stats.nonLandCount} spells
          </span>
        </div>

        <div
          className="grid h-44 grid-cols-8 items-end gap-2 sm:gap-3"
          role="img"
          aria-label="Stapeldiagram över deckets mana curve"
        >
          {stats.manaCurve.map(({ bucket, count }) => {
            const heightPct =
              count > 0 ? Math.max(6, (count / maxCurveCount) * 100) : 0;
            return (
              <div
                key={bucket}
                className="flex h-full flex-col items-center justify-end gap-1.5"
              >
                <span className="font-mono text-xs tabular-nums text-foreground">
                  {count}
                </span>
                <div className="flex h-28 w-full items-end border-b border-border-subtle">
                  <div
                    style={{ height: `${heightPct}%` }}
                    className="w-full rounded-t-sm bg-accent/85 transition-all"
                  />
                </div>
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  {bucket}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Färgfördelning & Korttyper */}
      <div className="grid grid-cols-1 gap-8 border-t border-border-subtle pt-5 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 text-xs font-semibold text-foreground">
            Färgfördelning (Mana-pips)
          </h2>

          <div className="space-y-2.5">
            {MANA_FILTER_OPTIONS.map(({ value, label }) => {
              const count = stats.colorPips[value];
              const pct =
                stats.totalPips > 0
                  ? Math.round((count / stats.totalPips) * 100)
                  : 0;

              return (
                <div key={value} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 text-foreground">
                      <ManaSymbol symbol={value} size="sm" decorative />
                      <span>{label}</span>
                    </span>
                    <span className="font-mono tabular-nums text-muted-foreground">
                      <strong className="font-medium text-foreground">
                        {count}
                      </strong>{" "}
                      ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-elevated">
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

        <section>
          <h2 className="mb-3 text-xs font-semibold text-foreground">
            Korttypsfördelning
          </h2>

          <div className="space-y-2">
            {stats.typeCounts.map(({ type, count, percentage }) => {
              const widthPct =
                count > 0 ? Math.max(4, (count / maxTypeCount) * 100) : 0;
              return (
                <div key={type} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-foreground">{type}</span>
                    <span className="font-mono tabular-nums text-muted-foreground">
                      <strong className="font-medium text-foreground">
                        {count}
                      </strong>{" "}
                      ({percentage}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-elevated">
                    <div
                      style={{ width: `${widthPct}%` }}
                      className="h-full rounded-full bg-accent/70 transition-all"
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
