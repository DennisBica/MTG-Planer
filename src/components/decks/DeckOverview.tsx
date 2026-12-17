"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Copy,
  Layers,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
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
  type DeckFormat,
  type ManaColor,
} from "@/types/mtg";

const COLOR_DOT_STYLES: Record<ManaColor, string> = {
  W: "bg-amber-100 text-stone-900 border-amber-300",
  U: "bg-sky-500 text-slate-950 border-sky-300",
  B: "bg-zinc-800 text-zinc-100 border-zinc-500",
  R: "bg-red-500 text-white border-red-300",
  G: "bg-emerald-600 text-white border-emerald-400",
};

function getDeckColors(deck: Deck): ManaColor[] {
  const present = new Set<ManaColor>();
  for (const item of deck.cards) {
    if (item.board === "maybe") {
      continue;
    }
    const sourceColors =
      item.card.colorIdentity.length > 0
        ? item.card.colorIdentity
        : item.card.colors;
    for (const color of sourceColors) {
      present.add(color);
    }
  }
  return MANA_COLORS.filter((c) => present.has(c));
}

function getDeckCardCounts(deck: Deck): {
  mainAndCommander: number;
  sideboard: number;
} {
  let mainAndCommander = 0;
  let sideboard = 0;
  for (const item of deck.cards) {
    if (item.board === "main" || item.board === "commander") {
      mainAndCommander += item.quantity;
    } else if (item.board === "side") {
      sideboard += item.quantity;
    }
  }
  return { mainAndCommander, sideboard };
}

function formatUpdatedAt(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat("sv-SE", {
    dateStyle: "medium",
    timeStyle: "short",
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
    const normalizedSearch = searchTerm.trim().toLowerCase();
    return decks.filter((deck) => {
      if (formatFilter && deck.format !== formatFilter) {
        return false;
      }
      if (normalizedSearch) {
        const nameMatch = deck.name.toLowerCase().includes(normalizedSearch);
        const descMatch = deck.description
          .toLowerCase()
          .includes(normalizedSearch);
        return nameMatch || descMatch;
      }
      return true;
    });
  }, [decks, searchTerm, formatFilter]);

  const handleFormSubmit = (values: DeckFormValues) => {
    if (formState.mode === "edit") {
      updateDeck(formState.deck.id, values);
    } else {
      createDeck(values);
    }
    setFormState({ mode: "closed" });
  };

  const handleConfirmDelete = (deckId: string) => {
    deleteDeck(deckId);
    setDeckToDelete(null);
  };

  const hasFilters = searchTerm.trim().length > 0 || formatFilter !== "";

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Mina Decks
            </h1>
            {decks.length > 0 && (
              <span className="rounded-full border border-border-subtle bg-surface-elevated px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
                {decks.length}
              </span>
            )}
          </div>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground sm:text-base">
            Skapa, organisera, duplicera och hantera dina Magic: The
            Gathering-builds på ett ställe.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFormState({ mode: "create" })}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground shadow-sm transition-colors hover:bg-accent-hover"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Nytt deck</span>
        </button>
      </div>

      {/* Sök & Format-filter (visas när det finns sparade decks) */}
      {decks.length > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-border-subtle bg-surface p-3.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Sök bland dina decks..."
              aria-label="Sök bland dina decks"
              className="w-full rounded-lg border border-border-subtle bg-background py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={formatFilter}
              onChange={(e) =>
                setFormatFilter(e.target.value as DeckFormat | "")
              }
              aria-label="Filtrera på format"
              className="rounded-lg border border-border-subtle bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none"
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
                onClick={() => {
                  setSearchTerm("");
                  setFormatFilter("");
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-background px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Rensa</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Tom-tillstånd: inga decks alls */}
      {decks.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border-subtle bg-surface/70 px-6 py-12 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-accent/15 text-accent ring-1 ring-accent/30">
            <Layers className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-semibold text-foreground">
            Du har inga sparade decks ännu — skapa ditt första bygge!
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Börja med att välja namn och format (t.ex. Commander eller
            Standard). Dina decks sparas lokalt i webbläsaren.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setFormState({ mode: "create" })}
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Skapa ditt första deck</span>
            </button>
            <Link
              href="/cards"
              className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-surface-elevated px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-accent/50 hover:text-accent"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>Utforska kortsök</span>
            </Link>
          </div>
        </div>
      )}

      {/* Tom-tillstånd: filter gav 0 träffar */}
      {decks.length > 0 && filteredDecks.length === 0 && (
        <div className="rounded-xl border border-border-subtle bg-surface p-8 text-center">
          <p className="text-base font-semibold text-foreground">
            Inga decks matchade ditt filter
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Prova ett annat sökord eller visa alla format.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchTerm("");
              setFormatFilter("");
            }}
            className="mt-4 inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-surface-elevated px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-accent/50 hover:text-accent"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Rensa filter</span>
          </button>
        </div>
      )}

      {/* Deck-kort */}
      {filteredDecks.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredDecks.map((deck) => {
            const colors = getDeckColors(deck);
            const { mainAndCommander, sideboard } = getDeckCardCounts(deck);

            return (
              <article
                key={deck.id}
                className="flex flex-col justify-between rounded-xl border border-border-subtle bg-surface p-5 transition-colors hover:border-accent/50"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex items-center rounded-md border border-accent/30 bg-accent/10 px-2.5 py-0.5 text-xs font-semibold text-accent">
                      {DECK_FORMAT_LABELS[deck.format]}
                    </span>

                    <div
                      className="flex items-center gap-1"
                      aria-label="Färger i decket"
                    >
                      {colors.length > 0 ? (
                        colors.map((color) => (
                          <span
                            key={color}
                            title={MANA_COLOR_LABELS[color]}
                            className={`inline-flex h-5 w-5 items-center justify-center rounded-full border font-mono text-[10px] font-bold ${COLOR_DOT_STYLES[color]}`}
                          >
                            {color}
                          </span>
                        ))
                      ) : (
                        <span className="rounded-full border border-border-subtle bg-background px-2 py-0.5 text-[10px] text-muted-foreground">
                          Färglöst
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <Link
                      href={`/decks/${deck.id}`}
                      className="text-lg font-bold tracking-tight text-foreground transition-colors hover:text-accent"
                    >
                      {deck.name}
                    </Link>
                    {deck.description && (
                      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                        {deck.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>
                      <strong className="text-foreground">
                        {mainAndCommander}
                      </strong>{" "}
                      kort{sideboard > 0 ? ` · ${sideboard} SB` : ""}
                    </span>
                    <span>Uppdaterad {formatUpdatedAt(deck.updatedAt)}</span>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-border-subtle pt-3.5">
                  <Link
                    href={`/decks/${deck.id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent transition-colors hover:text-accent-hover"
                  >
                    <span>Öppna deck</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setFormState({ mode: "edit", deck })}
                      aria-label={`Redigera ${deck.name}`}
                      title="Redigera"
                      className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-foreground"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateDeck(deck.id)}
                      aria-label={`Duplicera ${deck.name}`}
                      title="Duplicera"
                      className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-foreground"
                    >
                      <Copy className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeckToDelete(deck)}
                      aria-label={`Ta bort ${deck.name}`}
                      title="Ta bort"
                      className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-red-500/15 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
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
        onConfirm={handleConfirmDelete}
      />
    </section>
  );
}
