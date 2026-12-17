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
import { MANA_COLOR_STYLES } from "@/lib/mtg-colors";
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

function summarizeDeck(deck: Deck) {
  const presentColors = new Set<ManaColor>();
  let mainAndCommander = 0;
  let sideboard = 0;

  for (const item of deck.cards) {
    if (item.board === "maybe") continue;
    if (item.board === "side") sideboard += item.quantity;
    else mainAndCommander += item.quantity;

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
  };
}

function formatUpdatedAt(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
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
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-background px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Rensa</span>
              </button>
            )}
          </div>
        </div>
      )}

      {decks.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border-subtle bg-surface/70 px-6 py-12 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-accent/15 text-accent ring-1 ring-accent/30">
            <Layers className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-semibold text-foreground">
            Du har inga sparade decks ännu — skapa ditt första bygge!
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Välj namn och format (t.ex. Commander eller Standard). Dina decks
            sparas lokalt i webbläsaren.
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
            onClick={clearFilters}
            className="mt-4 inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-surface-elevated px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-accent/50 hover:text-accent"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Rensa filter</span>
          </button>
        </div>
      )}

      {filteredDecks.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredDecks.map((deck) => {
            const { colors, mainAndCommander, sideboard } = summarizeDeck(deck);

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
                            className={`inline-flex h-5 w-5 items-center justify-center rounded-full border font-mono text-[10px] font-bold ${MANA_COLOR_STYLES[color]}`}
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
        onConfirm={(deckId) => {
          deleteDeck(deckId);
          setDeckToDelete(null);
        }}
      />
    </section>
  );
}
