"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { CardDetailModal } from "@/components/cards/CardDetailModal";
import { ManaCost } from "@/components/cards/ManaCost";
import type { NormalizedMtgSet } from "@/lib/scryfall/normalizer";
import type {
  ColorFilterMode,
  ColorFilterValue,
} from "@/lib/scryfall/query-builder";
import {
  DECK_FORMAT_LABELS,
  type DeckFormat,
  type MtgCard,
} from "@/types/mtg";

export interface CardSearchPanelProps {
  onAddCard?: (card: MtgCard) => void;
  addButtonLabel?: string;
  defaultFormat?: DeckFormat | "";
  compact?: boolean;
}

interface SearchApiResponse {
  cards: MtgCard[];
  totalCards: number;
  hasMore: boolean;
  page: number;
  query: string;
  error?: string;
}

const COLOR_OPTIONS: Array<{
  value: ColorFilterValue;
  label: string;
  activeClass: string;
}> = [
  {
    value: "W",
    label: "Vit (W)",
    activeClass: "bg-amber-100 text-stone-900 border-amber-300",
  },
  {
    value: "U",
    label: "Blå (U)",
    activeClass: "bg-sky-500 text-slate-950 border-sky-300",
  },
  {
    value: "B",
    label: "Svart (B)",
    activeClass: "bg-zinc-700 text-white border-zinc-400",
  },
  {
    value: "R",
    label: "Röd (R)",
    activeClass: "bg-red-500 text-white border-red-300",
  },
  {
    value: "G",
    label: "Grön (G)",
    activeClass: "bg-emerald-600 text-white border-emerald-400",
  },
  {
    value: "C",
    label: "Färglös (C)",
    activeClass: "bg-slate-400 text-slate-950 border-slate-200",
  },
];

const CARD_TYPE_OPTIONS = [
  "Creature",
  "Instant",
  "Sorcery",
  "Artifact",
  "Enchantment",
  "Planeswalker",
  "Land",
  "Battle",
] as const;

const SEARCH_FORMAT_OPTIONS: Exclude<DeckFormat, "casual">[] = [
  "commander",
  "standard",
  "modern",
  "pioneer",
  "pauper",
  "legacy",
  "vintage",
];

const QUICK_EXAMPLES = [
  "Sol Ring",
  "Lightning Bolt",
  "Atraxa",
  "Fable of the Mirror-Breaker",
] as const;

const DEBOUNCE_MS = 320;

export function CardSearchPanel({
  onAddCard,
  addButtonLabel = "Lägg till",
  defaultFormat = "",
  compact = false,
}: CardSearchPanelProps) {
  const [query, setQuery] = useState("");
  const [colors, setColors] = useState<ColorFilterValue[]>([]);
  const [colorMode, setColorMode] = useState<ColorFilterMode>("color");
  const [cmcMin, setCmcMin] = useState("");
  const [cmcMax, setCmcMax] = useState("");
  const [cardType, setCardType] = useState("");
  const [oracleText, setOracleText] = useState("");
  const [setCode, setSetCode] = useState("");
  const [format, setFormat] = useState<DeckFormat | "">(defaultFormat);
  const [showFilters, setShowFilters] = useState(!compact);

  const [sets, setSets] = useState<NormalizedMtgSet[]>([]);
  const [cards, setCards] = useState<MtgCard[]>([]);
  const [totalCards, setTotalCards] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedCard, setSelectedCard] = useState<MtgCard | null>(null);
  const [retryCounter, setRetryCounter] = useState(0);

  const abortControllerRef = useRef<AbortController | null>(null);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (colors.length > 0) count += 1;
    if (cmcMin.trim() !== "") count += 1;
    if (cmcMax.trim() !== "") count += 1;
    if (cardType !== "") count += 1;
    if (oracleText.trim() !== "") count += 1;
    if (setCode !== "") count += 1;
    if (format !== "" && format !== "casual") count += 1;
    return count;
  }, [colors, cmcMin, cmcMax, cardType, oracleText, setCode, format]);

  const hasActiveSearchCriteria =
    query.trim().length > 0 || activeFilterCount > 0;

  // Hämta lista över sets en gång för set-filtret
  useEffect(() => {
    let cancelled = false;
    fetch("/api/sets")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { sets?: NormalizedMtgSet[] } | null) => {
        if (!cancelled && data?.sets) {
          setSets(data.sets);
        }
      })
      .catch(() => {
        // Set-listan är valfri för sökning; ignorera tyst om den inte kan laddas
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const buildSearchParams = useCallback(
    (targetPage: number) => {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (colors.length > 0) {
        params.set("colors", colors.join(","));
        params.set("colorMode", colorMode);
      }
      if (cmcMin.trim() !== "") params.set("cmcMin", cmcMin.trim());
      if (cmcMax.trim() !== "") params.set("cmcMax", cmcMax.trim());
      if (cardType) params.set("type", cardType);
      if (oracleText.trim()) params.set("oracle", oracleText.trim());
      if (setCode) params.set("set", setCode);
      if (format && format !== "casual") params.set("format", format);
      params.set("page", String(targetPage));
      return params;
    },
    [
      query,
      colors,
      colorMode,
      cmcMin,
      cmcMax,
      cardType,
      oracleText,
      setCode,
      format,
    ]
  );

  // Debounced sökning när sökord eller filter ändras
  useEffect(() => {
    if (!hasActiveSearchCriteria) {
      abortControllerRef.current?.abort();
      return;
    }

    const timer = setTimeout(() => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setIsLoading(true);
      setError(null);
      setPage(1);

      const params = buildSearchParams(1);
      fetch(`/api/cards/search?${params.toString()}`, {
        signal: controller.signal,
      })
        .then(async (res) => {
          const data = (await res.json()) as SearchApiResponse;
          if (!res.ok) {
            throw new Error(
              data.error ?? "Något gick fel vid sökning mot Scryfall."
            );
          }
          return data;
        })
        .then((data) => {
          setCards(data.cards);
          setTotalCards(data.totalCards);
          setHasMore(data.hasMore);
          setPage(data.page);
          setHasSearched(true);
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === "AbortError") {
            return;
          }
          setError(
            err instanceof Error
              ? err.message
              : "Kunde inte hämta sökresultat."
          );
          setHasSearched(true);
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setIsLoading(false);
          }
        });
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [hasActiveSearchCriteria, buildSearchParams, retryCounter]);

  // Avbryt pågående anrop vid unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const handleLoadMore = async () => {
    if (isLoadingMore || !hasMore) {
      return;
    }

    const nextPage = page + 1;
    setIsLoadingMore(true);
    setError(null);

    try {
      const params = buildSearchParams(nextPage);
      const res = await fetch(`/api/cards/search?${params.toString()}`);
      const data = (await res.json()) as SearchApiResponse;
      if (!res.ok) {
        throw new Error(data.error ?? "Kunde inte ladda fler kort.");
      }
      setCards((prev) => [...prev, ...data.cards]);
      setTotalCards(data.totalCards);
      setHasMore(data.hasMore);
      setPage(data.page);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Kunde inte ladda fler kort."
      );
    } finally {
      setIsLoadingMore(false);
    }
  };

  const toggleColor = (value: ColorFilterValue) => {
    setColors((prev) =>
      prev.includes(value) ? prev.filter((c) => c !== value) : [...prev, value]
    );
  };

  const handleResetFilters = () => {
    abortControllerRef.current?.abort();
    setQuery("");
    setColors([]);
    setColorMode("color");
    setCmcMin("");
    setCmcMax("");
    setCardType("");
    setOracleText("");
    setSetCode("");
    setFormat("");
    setCards([]);
    setTotalCards(0);
    setHasMore(false);
    setPage(1);
    setError(null);
    setIsLoading(false);
    setHasSearched(false);
  };

  const displayedCards = hasActiveSearchCriteria ? cards : [];
  const displayedTotalCards = hasActiveSearchCriteria ? totalCards : 0;
  const displayedHasMore = hasActiveSearchCriteria && hasMore;
  const displayedLoading = hasActiveSearchCriteria && isLoading;
  const displayedError = hasActiveSearchCriteria ? error : null;
  const displayedHasSearched = hasActiveSearchCriteria && hasSearched;

  const gridClass = compact
    ? "grid grid-cols-2 gap-3 sm:grid-cols-3"
    : "grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5";

  return (
    <div className="space-y-5">
      {/* Sökfält & Filter-knapp */}
      <div className="rounded-xl border border-border-subtle bg-surface p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Sök kortnamn eller Scryfall-syntax (t.ex. Sol Ring, Lightning Bolt)..."
              aria-label="Sök Magic-kort"
              className="w-full rounded-lg border border-border-subtle bg-background py-2.5 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFilters((prev) => !prev)}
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

            {hasActiveSearchCriteria && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-background px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:border-red-500/40 hover:text-foreground"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Rensa filter</span>
              </button>
            )}
          </div>
        </div>

        {/* Avancerade filter */}
        {showFilters && (
          <div className="mt-4 space-y-4 border-t border-border-subtle pt-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Färger:
                </span>
                {COLOR_OPTIONS.map((opt) => {
                  const selected = colors.includes(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => toggleColor(opt.value)}
                      aria-pressed={selected}
                      title={opt.label}
                      className={`h-8 min-w-8 rounded-full border px-2 font-mono text-xs font-bold transition-all ${
                        selected
                          ? `${opt.activeClass} ring-2 ring-accent/70`
                          : "border-border-subtle bg-background text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                      }`}
                    >
                      {opt.value}
                    </button>
                  );
                })}
              </div>

              <div
                className="inline-flex rounded-lg border border-border-subtle bg-background p-0.5 text-xs"
                role="group"
                aria-label="Färgläge"
              >
                <button
                  type="button"
                  onClick={() => setColorMode("color")}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                    colorMode === "color"
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Kortfärg
                </button>
                <button
                  type="button"
                  onClick={() => setColorMode("identity")}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                    colorMode === "identity"
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Color Identity
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {/* Format */}
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-muted-foreground">
                  Format-legalitet
                </span>
                <select
                  value={format}
                  onChange={(e) =>
                    setFormat(e.target.value as DeckFormat | "")
                  }
                  aria-label="Format-legalitet"
                  className="rounded-lg border border-border-subtle bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none"
                >
                  <option value="">Alla format</option>
                  {SEARCH_FORMAT_OPTIONS.map((fmt) => (
                    <option key={fmt} value={fmt}>
                      {DECK_FORMAT_LABELS[fmt]}
                    </option>
                  ))}
                </select>
              </label>

              {/* Korttyp */}
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-muted-foreground">
                  Korttyp
                </span>
                <select
                  value={cardType}
                  onChange={(e) => setCardType(e.target.value)}
                  aria-label="Korttyp"
                  className="rounded-lg border border-border-subtle bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none"
                >
                  <option value="">Alla korttyper</option>
                  {CARD_TYPE_OPTIONS.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </label>

              {/* Mana Value Min/Max */}
              <div className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-muted-foreground">
                  Mana Value (CMC)
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={cmcMin}
                    onChange={(e) => setCmcMin(e.target.value)}
                    placeholder="Min"
                    aria-label="Min Mana Value"
                    className="w-full rounded-lg border border-border-subtle bg-background px-2.5 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none"
                  />
                  <span className="text-muted-foreground">–</span>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={cmcMax}
                    onChange={(e) => setCmcMax(e.target.value)}
                    placeholder="Max"
                    aria-label="Max Mana Value"
                    className="w-full rounded-lg border border-border-subtle bg-background px-2.5 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none"
                  />
                </div>
              </div>

              {/* Regeltext */}
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-muted-foreground">
                  Regeltext (Oracle)
                </span>
                <input
                  type="text"
                  value={oracleText}
                  onChange={(e) => setOracleText(e.target.value)}
                  placeholder="t.ex. draw a card, flying"
                  aria-label="Regeltext"
                  className="rounded-lg border border-border-subtle bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none"
                />
              </label>

              {/* Set */}
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-muted-foreground">Set</span>
                <select
                  value={setCode}
                  onChange={(e) => setSetCode(e.target.value)}
                  aria-label="Set"
                  className="rounded-lg border border-border-subtle bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none"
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

      {/* Felmeddelande */}
      {displayedError && (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-3 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200 sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-5 w-5 shrink-0 text-red-400" />
            <span>{displayedError}</span>
          </div>
          <button
            type="button"
            onClick={() => setRetryCounter((c) => c + 1)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-red-400/40 bg-red-500/20 px-3 py-1.5 text-xs font-semibold text-red-100 transition-colors hover:bg-red-500/30"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Försök igen</span>
          </button>
        </div>
      )}

      {/* Startläge innan sökning */}
      {!hasActiveSearchCriteria && !displayedLoading && (
        <div className="rounded-xl border border-dashed border-border-subtle bg-surface/60 p-8 text-center">
          <p className="text-sm font-medium text-foreground">
            Skriv ett kortnamn eller välj filter ovan för att söka bland alla
            Magic: The Gathering-kort.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs text-muted-foreground">Snabbtest:</span>
            {QUICK_EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => setQuery(example)}
                className="rounded-full border border-border-subtle bg-surface-elevated px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-accent/50 hover:text-accent"
              >
                {example}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Laddningsskelett */}
      {displayedLoading && (
        <div
          aria-label="Laddar sökresultat"
          className={gridClass}
        >
          {Array.from({ length: compact ? 6 : 10 }).map((_, idx) => (
            <div
              key={idx}
              className="aspect-[488/680] animate-pulse rounded-xl border border-border-subtle bg-surface-elevated"
            />
          ))}
        </div>
      )}

      {/* Tomt sökresultat */}
      {!displayedLoading &&
        !displayedError &&
        displayedHasSearched &&
        displayedCards.length === 0 && (
        <div className="rounded-xl border border-border-subtle bg-surface p-8 text-center">
          <p className="text-base font-semibold text-foreground">
            Inga kort matchade dina filter
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Prova att ändra sökordet eller ta bort något filter.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-4 inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-surface-elevated px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-accent/50 hover:text-accent"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Rensa filter</span>
          </button>
        </div>
      )}

      {/* Resultatantal & kortrutnät */}
      {!displayedLoading && displayedCards.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Visar{" "}
              <strong className="text-foreground">
                {displayedCards.length}
              </strong>{" "}
              av{" "}
              <strong className="text-foreground">{displayedTotalCards}</strong>{" "}
              kort
            </span>
          </div>

          <div className={gridClass}>
            {displayedCards.map((card) => {
              const imageUrl =
                card.imageUris?.normal ?? card.imageUris?.small ?? null;
              const isDoubleFaced = Boolean(
                card.cardFaces && card.cardFaces.length > 1
              );

              return (
                <div
                  key={card.scryfallId}
                  className="group relative flex flex-col overflow-hidden rounded-xl border border-border-subtle bg-surface transition-all hover:-translate-y-0.5 hover:border-accent/60 hover:shadow-lg"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedCard(card)}
                    className="flex flex-1 flex-col text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <div className="relative aspect-[488/680] w-full bg-surface-elevated">
                      {imageUrl ? (
                        <Image
                          src={imageUrl}
                          alt={card.name}
                          fill
                          unoptimized
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 20vw"
                          className="object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                        />
                      ) : (
                        <div className="flex h-full flex-col items-center justify-center p-3 text-center">
                          <span className="text-sm font-semibold text-foreground">
                            {card.name}
                          </span>
                          <span className="mt-1 text-xs text-muted-foreground">
                            {card.typeLine}
                          </span>
                        </div>
                      )}

                      {isDoubleFaced && (
                        <span
                          title="Dubbelsidigt kort"
                          className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-amber-300 backdrop-blur-xs"
                        >
                          <RefreshCw className="h-3 w-3" aria-hidden="true" />
                          <span>DFC</span>
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between gap-1.5 p-2.5">
                      <p className="line-clamp-1 text-xs font-semibold text-foreground group-hover:text-accent">
                        {card.name}
                      </p>
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[11px] text-muted-foreground">
                          {card.setCode.toUpperCase()}
                        </span>
                        <ManaCost manaCost={card.manaCost} size="sm" />
                      </div>
                    </div>
                  </button>

                  {onAddCard && (
                    <div className="border-t border-border-subtle p-2">
                      <button
                        type="button"
                        onClick={() => onAddCard(card)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-accent px-2.5 py-1.5 text-xs font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{addButtonLabel}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {displayedHasMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={handleLoadMore}
                disabled={isLoadingMore}
                className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-surface-elevated px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-accent/50 hover:text-accent disabled:opacity-60"
              >
                {isLoadingMore && (
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                )}
                <span>
                  {isLoadingMore ? "Laddar fler..." : "Ladda fler kort"}
                </span>
              </button>
            </div>
          )}
        </div>
      )}

      <CardDetailModal
        card={selectedCard}
        onClose={() => setSelectedCard(null)}
        onAddCard={onAddCard}
        addButtonLabel={addButtonLabel}
      />
    </div>
  );
}
