"use client";

import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { ManaSymbol } from "@/components/cards/ManaCost";
import { MANA_FILTER_OPTIONS } from "@/lib/mtg-colors";
import type { NormalizedMtgSet } from "@/lib/scryfall/normalizer";
import type {
  ColorFilterMode,
  ColorFilterValue,
} from "@/lib/scryfall/query-builder";
import { DECK_FORMAT_LABELS, type DeckFormat } from "@/types/mtg";

export interface SearchFilterState {
  query: string;
  colors: ColorFilterValue[];
  colorMode: ColorFilterMode;
  cmcMin: string;
  cmcMax: string;
  cardType: string;
  oracleText: string;
  setCode: string;
  format: DeckFormat | "";
}

interface CardSearchFiltersProps {
  filters: SearchFilterState;
  sets: NormalizedMtgSet[];
  showFilters: boolean;
  activeFilterCount: number;
  hasActiveCriteria: boolean;
  onToggleFilters: () => void;
  onChange: (patch: Partial<SearchFilterState>) => void;
  onReset: () => void;
}

const CARD_TYPES = [
  "Creature",
  "Instant",
  "Sorcery",
  "Artifact",
  "Enchantment",
  "Planeswalker",
  "Land",
  "Battle",
] as const;

const FORMAT_OPTIONS: Exclude<DeckFormat, "casual">[] = [
  "commander",
  "standard",
  "modern",
  "pioneer",
  "pauper",
  "legacy",
  "vintage",
];

const FIELD_CLASS =
  "rounded-lg border border-border-subtle bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none";

export function CardSearchFilters({
  filters,
  sets,
  showFilters,
  activeFilterCount,
  hasActiveCriteria,
  onToggleFilters,
  onChange,
  onReset,
}: CardSearchFiltersProps) {
  const toggleColor = (value: ColorFilterValue) => {
    const next = filters.colors.includes(value)
      ? filters.colors.filter((c) => c !== value)
      : [...filters.colors, value];
    onChange({ colors: next });
  };

  return (
    <div className="rounded-xl border border-border-subtle bg-surface p-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={filters.query}
            onChange={(e) => onChange({ query: e.target.value })}
            placeholder="Sök kortnamn eller Scryfall-syntax (t.ex. Sol Ring, Lightning Bolt)..."
            aria-label="Sök Magic-kort"
            className="w-full rounded-lg border border-border-subtle bg-background py-2.5 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleFilters}
            aria-expanded={showFilters}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-border-subtle bg-surface-elevated px-3.5 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-accent/50 sm:flex-none"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>Filter</span>
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-bold text-accent-foreground">
                {activeFilterCount}
              </span>
            )}
          </button>

          {hasActiveCriteria && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-background px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:border-red-500/40 hover:text-foreground"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Rensa filter</span>
            </button>
          )}
        </div>
      </div>

      {showFilters && (
        <div className="mt-4 space-y-4 border-t border-border-subtle pt-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Färger:
              </span>
              {MANA_FILTER_OPTIONS.map(({ value, label }) => {
                const selected = filters.colors.includes(value);
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => toggleColor(value)}
                    aria-pressed={selected}
                    aria-label={value}
                    title={label}
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-all ${
                      selected
                        ? "border-accent bg-surface-elevated opacity-100 ring-2 ring-accent/70"
                        : "border-border-subtle bg-background opacity-55 grayscale-[35%] hover:border-foreground/40 hover:opacity-100 hover:grayscale-0"
                    }`}
                  >
                    <ManaSymbol symbol={value} size="md" decorative />
                  </button>
                );
              })}
            </div>

            <div
              className="inline-flex rounded-lg border border-border-subtle bg-background p-0.5 text-xs"
              role="group"
              aria-label="Färgläge"
            >
              {(
                [
                  ["color", "Kortfärg"],
                  ["identity", "Color Identity"],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onChange({ colorMode: mode })}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                    filters.colorMode === mode
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <label className="flex flex-col gap-1 text-xs">
              <span className="font-medium text-muted-foreground">
                Format-legalitet
              </span>
              <select
                value={filters.format}
                onChange={(e) =>
                  onChange({ format: e.target.value as DeckFormat | "" })
                }
                aria-label="Format-legalitet"
                className={FIELD_CLASS}
              >
                <option value="">Alla format</option>
                {FORMAT_OPTIONS.map((fmt) => (
                  <option key={fmt} value={fmt}>
                    {DECK_FORMAT_LABELS[fmt]}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-xs">
              <span className="font-medium text-muted-foreground">Korttyp</span>
              <select
                value={filters.cardType}
                onChange={(e) => onChange({ cardType: e.target.value })}
                aria-label="Korttyp"
                className={FIELD_CLASS}
              >
                <option value="">Alla korttyper</option>
                {CARD_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex flex-col gap-1 text-xs">
              <span className="font-medium text-muted-foreground">
                Mana Value (CMC)
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={filters.cmcMin}
                  onChange={(e) => onChange({ cmcMin: e.target.value })}
                  placeholder="Min"
                  aria-label="Min Mana Value"
                  className={`w-full px-2.5 ${FIELD_CLASS}`}
                />
                <span className="text-muted-foreground">–</span>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={filters.cmcMax}
                  onChange={(e) => onChange({ cmcMax: e.target.value })}
                  placeholder="Max"
                  aria-label="Max Mana Value"
                  className={`w-full px-2.5 ${FIELD_CLASS}`}
                />
              </div>
            </div>

            <label className="flex flex-col gap-1 text-xs">
              <span className="font-medium text-muted-foreground">
                Regeltext (Oracle)
              </span>
              <input
                type="text"
                value={filters.oracleText}
                onChange={(e) => onChange({ oracleText: e.target.value })}
                placeholder="t.ex. draw a card, flying"
                aria-label="Regeltext"
                className={FIELD_CLASS}
              />
            </label>

            <label className="flex flex-col gap-1 text-xs">
              <span className="font-medium text-muted-foreground">Set</span>
              <select
                value={filters.setCode}
                onChange={(e) => onChange({ setCode: e.target.value })}
                aria-label="Set"
                className={FIELD_CLASS}
              >
                <option value="">Alla sets</option>
                {sets.map((set) => (
                  <option key={set.code} value={set.code}>
                    {set.name} ({set.code.toUpperCase()})
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
