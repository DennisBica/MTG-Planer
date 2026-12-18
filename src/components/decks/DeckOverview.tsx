"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Copy, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { ManaSymbol } from "@/components/cards/ManaCost";
import {
  DeckFormModal,
  type DeckFormValues,
} from "@/components/decks/DeckFormModal";
import { DeleteDeckModal } from "@/components/decks/DeleteDeckModal";
import { useDecks } from "@/lib/storage/use-decks";
import {
  DECK_FORMATS,
  DECK_FORMAT_LABELS,
  MANA_COLORS,
  MANA_COLOR_LABELS,
  type Deck,
  type DeckCard,
  type DeckFormat,
  type ManaColor,
} from "@/types/mtg";

function pickCardArtCrop(entry?: DeckCard): string | null {
  if (!entry) return null;
  return (
    entry.card.imageUris?.artCrop ??
    entry.card.cardFaces?.[0]?.imageUris?.artCrop ??
    null
  );
}

function summarizeDeck(deck: Deck) {
  const presentColors = new Set<ManaColor>();
  let mainAndCommander = 0;
  let sideboard = 0;
  let commanderArt: string | null = null;
  let mainArt: string | null = null;

  for (const item of deck.cards) {
    if (item.board === "maybe") continue;
    if (item.board === "side") {
      sideboard += item.quantity;
    } else {
      mainAndCommander += item.quantity;
    }

    if (item.board === "commander" && !commanderArt) {
      commanderArt = pickCardArtCrop(item);
    } else if (item.board === "main" && !mainArt) {
      mainArt = pickCardArtCrop(item);
    }

    const colors =
      item.card.colorIdentity.length > 0
        ? item.card.colorIdentity
        : item.card.colors;
    for (const color of colors) presentColors.add(color);
  }

  return {
    colors: MANA_COLORS.filter((c) => presentColors.has(c)),
    mainAndCommander,
    sideboard,
    artCrop: commanderArt ?? mainArt,
  };
}

function formatUpdatedAt(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("sv-SE", {
    dateStyle: "medium",
  }).format(date);
}

export function DeckOverview() {
  const { decks, createDeck, updateDeck, duplicateDeck, deleteDeck } =
    useDecks();

  const [searchTerm, setSearchTerm] = useState("");
  const [formatFilter, setFormatFilter] = useState<DeckFormat | "">("");
  const [formState, setFormState] = useState<
    { mode: "closed" } | { mode: "create" } | { mode: "edit"; deck: Deck }
  >({ mode: "closed" });
  const [deckToDelete, setDeckToDelete] = useState<Deck | null>(null);

  const filteredDecks = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return decks.filter((deck) => {
      if (formatFilter && deck.format !== formatFilter) return false;
      if (!query) return true;
      return (
        deck.name.toLowerCase().includes(query) ||
        deck.description.toLowerCase().includes(query)
      );
    });
  }, [decks, searchTerm, formatFilter]);

  const clearFilters = () => {
    setSearchTerm("");
    setFormatFilter("");
  };

  const handleFormSubmit = (values: DeckFormValues) => {
    if (formState.mode === "edit") {
      updateDeck(formState.deck.id, values);
    } else {
      createDeck(values);
    }
    setFormState({ mode: "closed" });
  };

  const hasFilters = searchTerm.trim().length > 0 || formatFilter !== "";

  return (
    <section className="space-y-5">
      {/* Kompakt verktygshuvud med integrerat sök & formatfilter */}
      <div className="flex flex-col gap-3 border-b border-border-subtle pb-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-baseline gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Mina Decks
          </h1>
          {decks.length > 0 && (
            <span className="font-mono text-xs text-muted-foreground">
              {filteredDecks.length === decks.length
                ? `${decks.length}`
                : `${filteredDecks.length}/${decks.length}`}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {decks.length > 0 && (
            <>
              <div className="relative flex-1 sm:w-56 sm:flex-none">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Sök decks..."
                  aria-label="Sök bland dina decks"
                  className="w-full rounded-md border border-border-subtle bg-surface py-1.5 pl-8 pr-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none"
                />
              </div>

              <select
                value={formatFilter}
                onChange={(e) =>
                  setFormatFilter(e.target.value as DeckFormat | "")
                }
                aria-label="Filtrera på format"
                className="rounded-md border border-border-subtle bg-surface px-2.5 py-1.5 text-sm text-foreground focus:border-accent focus:outline-none"
              >
                <option value="">Alla format</option>
                {DECK_FORMATS.map((fmt) => (
                  <option key={fmt} value={fmt}>
                    {DECK_FORMAT_LABELS[fmt]}
                  </option>
                ))}
              </select>

              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-md px-2 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  Rensa
                </button>
              )}
            </>
          )}

          <button
            type="button"
            onClick={() => setFormState({ mode: "create" })}
            className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3.5 py-1.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Nytt deck</span>
          </button>
        </div>
      </div>

      {/* Tom-tillstånd: inga decks alls */}
      {decks.length === 0 && (
        <div className="rounded-lg border border-border-subtle bg-surface p-6 sm:p-8">
          <h2 className="text-base font-semibold text-foreground">
            Du har inga sparade decks ännu — skapa ditt första bygge!
          </h2>
          <p className="mt-1.5 max-w-lg text-sm text-muted-foreground">
            Välj namn och format (t.ex. Commander eller Standard) eller utforska
            kortsöket för inspiration. Dina decks sparas lokalt i webbläsaren.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setFormState({ mode: "create" })}
              className="rounded-md bg-accent px-3.5 py-2 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
            >
              Skapa ditt första deck
            </button>
            <Link
              href="/cards"
              className="rounded-md border border-border-subtle bg-surface-elevated px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:border-foreground/30"
            >
              Utforska kortsök
            </Link>
          </div>
        </div>
      )}

      {/* Tom-tillstånd: filter gav 0 träffar */}
      {decks.length > 0 && filteredDecks.length === 0 && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-lg border border-border-subtle bg-surface px-5 py-6 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-foreground">
              Inga decks matchade ditt filter
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Prova ett annat sökord eller visa alla format.
            </p>
          </div>
          <button
            type="button"
            onClick={clearFilters}
            className="rounded-md border border-border-subtle bg-surface-elevated px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-foreground/30"
          >
            Rensa filter
          </button>
        </div>
      )}

      {/* Kortkonst-driven deck-katalog */}
      {filteredDecks.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDecks.map((deck) => {
            const { colors, mainAndCommander, sideboard, artCrop } =
              summarizeDeck(deck);

            return (
              <article
                key={deck.id}
                className="group flex flex-col overflow-hidden rounded-lg border border-border-subtle bg-surface transition-colors hover:border-foreground/30"
              >
                {/* Kortkonst-banner (artCrop från Commander eller huvudkort) */}
                <Link
                  href={`/decks/${deck.id}`}
                  tabIndex={-1}
                  aria-hidden="true"
                  className="relative block h-28 w-full overflow-hidden border-b border-border-subtle/60 bg-surface-elevated"
                >
                  {artCrop ? (
                    <>
                      <Image
                        src={artCrop}
                        alt=""
                        fill
                        unoptimized
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover object-[center_22%] transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/35 to-black/30" />
                    </>
                  ) : (
                    <div className="flex h-full items-end bg-gradient-to-br from-surface-elevated to-surface p-3">
                      <span className="text-[11px] text-muted-foreground/70">
                        Lägg till kort för kortkonst
                      </span>
                    </div>
                  )}

                  <div className="absolute inset-x-3 top-2.5 flex items-center justify-between gap-2">
                    <span className="rounded border border-white/15 bg-black/70 px-2 py-0.5 text-[11px] font-medium text-foreground">
                      {DECK_FORMAT_LABELS[deck.format]}
                    </span>

                    <div
                      className="flex items-center gap-1 rounded bg-black/60 px-1.5 py-1"
                      aria-label="Färger i decket"
                    >
                      {colors.length > 0 ? (
                        colors.map((color) => (
                          <span
                            key={color}
                            title={MANA_COLOR_LABELS[color]}
                            className="inline-flex items-center"
                          >
                            <ManaSymbol symbol={color} size="sm" />
                          </span>
                        ))
                      ) : (
                        <span className="px-0.5 text-[10px] text-muted-foreground">
                          Färglöst
                        </span>
                      )}
                    </div>
                  </div>
                </Link>

                {/* Deck-info & åtgärder */}
                <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                  <div>
                    <Link
                      href={`/decks/${deck.id}`}
                      className="text-base font-semibold tracking-tight text-foreground transition-colors hover:text-accent"
                    >
                      {deck.name}
                    </Link>
                    {deck.description && (
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {deck.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-border-subtle/70 pt-3">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="font-mono text-foreground">
                        {mainAndCommander} kort
                        {sideboard > 0 ? ` · ${sideboard} SB` : ""}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatUpdatedAt(deck.updatedAt)}</span>
                    </div>

                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => setFormState({ mode: "edit", deck })}
                        aria-label={`Redigera ${deck.name}`}
                        title="Redigera"
                        className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-foreground"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateDeck(deck.id)}
                        aria-label={`Duplicera ${deck.name}`}
                        title="Duplicera"
                        className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-foreground"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeckToDelete(deck)}
                        aria-label={`Ta bort ${deck.name}`}
                        title="Ta bort"
                        className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-red-500/15 hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <DeckFormModal
        key={
          formState.mode === "edit"
            ? `edit-${formState.deck.id}`
            : formState.mode
        }
        isOpen={formState.mode !== "closed"}
        initialDeck={formState.mode === "edit" ? formState.deck : null}
        onClose={() => setFormState({ mode: "closed" })}
        onSubmit={handleFormSubmit}
      />

      <DeleteDeckModal
        deck={deckToDelete}
        onCancel={() => setDeckToDelete(null)}
        onConfirm={(deckId) => {
          deleteDeck(deckId);
          setDeckToDelete(null);
        }}
      />
    </section>
  );
}
