"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import { CardDetailModal } from "@/components/cards/CardDetailModal";
import {
  CardSearchFilters,
  type SearchFilterState,
} from "@/components/cards/CardSearchFilters";
import { ManaCost } from "@/components/cards/ManaCost";
import type { NormalizedMtgSet } from "@/lib/scryfall/normalizer";
import type { DeckFormat, MtgCard } from "@/types/mtg";

export interface CardSearchPanelProps {
  onAddCard?: (card: MtgCard) => void;
  addButtonLabel?: string;
  defaultFormat?: DeckFormat | "";
  compact?: boolean;
}

interface SearchState {
  cards: MtgCard[];
  totalCards: number;
  hasMore: boolean;
  page: number;
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  searched: boolean;
}

const INITIAL_SEARCH_STATE: SearchState = {
  cards: [],
  totalCards: 0,
  hasMore: false,
  page: 1,
  loading: false,
  loadingMore: false,
  error: null,
  searched: false,
};

const QUICK_EXAMPLES = [
  "Sol Ring",
  "Lightning Bolt",
  "Atraxa",
  "Fable of the Mirror-Breaker",
] as const;

const DEBOUNCE_MS = 320;

function createInitialFilters(
  defaultFormat: DeckFormat | ""
): SearchFilterState {
  return {
    query: "",
    colors: [],
    colorMode: "color",
    cmcMin: "",
    cmcMax: "",
    cardType: "",
    oracleText: "",
    setCode: "",
    format: defaultFormat,
  };
}

function countActiveFilters(filters: SearchFilterState): number {
  return [
    filters.colors.length > 0,
    filters.cmcMin.trim() !== "",
    filters.cmcMax.trim() !== "",
    filters.cardType !== "",
    filters.oracleText.trim() !== "",
    filters.setCode !== "",
    filters.format !== "" && filters.format !== "casual",
  ].filter(Boolean).length;
}

function toSearchParams(
  filters: SearchFilterState,
  targetPage: number
): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.query.trim()) params.set("q", filters.query.trim());
  if (filters.colors.length > 0) {
    params.set("colors", filters.colors.join(","));
    params.set("colorMode", filters.colorMode);
  }
  if (filters.cmcMin.trim()) params.set("cmcMin", filters.cmcMin.trim());
  if (filters.cmcMax.trim()) params.set("cmcMax", filters.cmcMax.trim());
  if (filters.cardType) params.set("type", filters.cardType);
  if (filters.oracleText.trim()) params.set("oracle", filters.oracleText.trim());
  if (filters.setCode) params.set("set", filters.setCode);
  if (filters.format && filters.format !== "casual") {
    params.set("format", filters.format);
  }
  params.set("page", String(targetPage));
  return params;
}

export function CardSearchPanel({
  onAddCard,
  addButtonLabel = "Lägg till",
  defaultFormat = "",
  compact = false,
}: CardSearchPanelProps) {
  const [filters, setFilters] = useState<SearchFilterState>(() =>
    createInitialFilters(defaultFormat)
  );
  const [showFilters, setShowFilters] = useState(!compact);
  const [sets, setSets] = useState<NormalizedMtgSet[]>([]);
  const [searchState, setSearchState] =
    useState<SearchState>(INITIAL_SEARCH_STATE);
  const [selectedCard, setSelectedCard] = useState<MtgCard | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const abortRef = useRef<AbortController | null>(null);

  const activeFilterCount = countActiveFilters(filters);
  const hasActiveCriteria =
    filters.query.trim().length > 0 || activeFilterCount > 0;

  useEffect(() => {
    let cancelled = false;
    fetch("/api/sets")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { sets?: NormalizedMtgSet[] } | null) => {
        if (!cancelled && data?.sets) setSets(data.sets);
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hasActiveCriteria) {
      abortRef.current?.abort();
      return;
    }

    const timer = setTimeout(() => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setSearchState((prev) => ({
        ...prev,
        loading: true,
        error: null,
        page: 1,
      }));

      fetch(`/api/cards/search?${toSearchParams(filters, 1).toString()}`, {
        signal: controller.signal,
      })
        .then(async (res) => {
          const data = (await res.json()) as {
            cards: MtgCard[];
            totalCards: number;
            hasMore: boolean;
            page: number;
            error?: string;
          };
          if (!res.ok) {
            throw new Error(
              data.error ?? "Något gick fel vid sökning mot Scryfall."
            );
          }
          setSearchState({
            cards: data.cards,
            totalCards: data.totalCards,
            hasMore: data.hasMore,
            page: data.page,
            loading: false,
            loadingMore: false,
            error: null,
            searched: true,
          });
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === "AbortError") return;
          setSearchState((prev) => ({
            ...prev,
            loading: false,
            error:
              err instanceof Error
                ? err.message
                : "Kunde inte hämta sökresultat.",
            searched: true,
          }));
        });
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [filters, hasActiveCriteria, retryCount]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const updateFilters = useCallback((patch: Partial<SearchFilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetFilters = useCallback(() => {
    abortRef.current?.abort();
    setFilters(createInitialFilters(""));
    setSearchState(INITIAL_SEARCH_STATE);
  }, []);

  const handleLoadMore = async () => {
    if (searchState.loadingMore || !searchState.hasMore) return;
    const nextPage = searchState.page + 1;
    setSearchState((prev) => ({ ...prev, loadingMore: true, error: null }));

    try {
      const res = await fetch(
        `/api/cards/search?${toSearchParams(filters, nextPage).toString()}`
      );
      const data = (await res.json()) as {
        cards: MtgCard[];
        totalCards: number;
        hasMore: boolean;
        page: number;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error ?? "Kunde inte ladda fler kort.");
      }
      setSearchState((prev) => ({
        ...prev,
        cards: [...prev.cards, ...data.cards],
        totalCards: data.totalCards,
        hasMore: data.hasMore,
        page: data.page,
        loadingMore: false,
      }));
    } catch (err: unknown) {
      setSearchState((prev) => ({
        ...prev,
        loadingMore: false,
        error:
          err instanceof Error ? err.message : "Kunde inte ladda fler kort.",
      }));
    }
  };

  const visible = hasActiveCriteria ? searchState : INITIAL_SEARCH_STATE;
  const gridClass = compact
    ? "grid grid-cols-2 gap-3 sm:grid-cols-3"
    : "grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5";

  return (
    <div className="space-y-5">
      <CardSearchFilters
        filters={filters}
        sets={sets}
        showFilters={showFilters}
        activeFilterCount={activeFilterCount}
        hasActiveCriteria={hasActiveCriteria}
        onToggleFilters={() => setShowFilters((prev) => !prev)}
        onChange={updateFilters}
        onReset={resetFilters}
      />

      {visible.error && (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-3 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200 sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-5 w-5 shrink-0 text-red-400" />
            <span>{visible.error}</span>
          </div>
          <button
            type="button"
            onClick={() => setRetryCount((c) => c + 1)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-red-400/40 bg-red-500/20 px-3 py-1.5 text-xs font-semibold text-red-100 transition-colors hover:bg-red-500/30"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Försök igen</span>
          </button>
        </div>
      )}

      {!hasActiveCriteria && (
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
                onClick={() => updateFilters({ query: example })}
                className="rounded-full border border-border-subtle bg-surface-elevated px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-accent/50 hover:text-accent"
              >
                {example}
              </button>
            ))}
          </div>
        </div>
      )}

      {visible.loading && (
        <div aria-label="Laddar sökresultat" className={gridClass}>
          {Array.from({ length: compact ? 6 : 10 }).map((_, idx) => (
            <div
              key={idx}
              className="aspect-[488/680] animate-pulse rounded-xl border border-border-subtle bg-surface-elevated"
            />
          ))}
        </div>
      )}

      {!visible.loading &&
        !visible.error &&
        visible.searched &&
        visible.cards.length === 0 && (
          <div className="rounded-xl border border-border-subtle bg-surface p-8 text-center">
            <p className="text-base font-semibold text-foreground">
              Inga kort matchade dina filter
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Prova att ändra sökordet eller ta bort något filter.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-surface-elevated px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-accent/50 hover:text-accent"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Rensa filter</span>
            </button>
          </div>
        )}

      {!visible.loading && visible.cards.length > 0 && (
        <div className="space-y-4">
          <p className="text-xs text-muted-foreground">
            Visar{" "}
            <strong className="text-foreground">{visible.cards.length}</strong>{" "}
            av <strong className="text-foreground">{visible.totalCards}</strong>{" "}
            kort
          </p>

          <div className={gridClass}>
            {visible.cards.map((card) => {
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

          {visible.hasMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={handleLoadMore}
                disabled={visible.loadingMore}
                className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-surface-elevated px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-accent/50 hover:text-accent disabled:opacity-60"
              >
                {visible.loadingMore && (
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                )}
                <span>
                  {visible.loadingMore ? "Laddar fler..." : "Ladda fler kort"}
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
