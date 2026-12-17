"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpDown,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Eye,
  Layers,
  Play,
  Search,
} from "lucide-react";
import { CardDetailModal } from "@/components/cards/CardDetailModal";
import { CardSearchPanel } from "@/components/cards/CardSearchPanel";
import { DeckLegalityPanel } from "@/components/deckbuilder/DeckLegalityPanel";
import { DeckStatsPanel } from "@/components/deckbuilder/DeckStatsPanel";
import { DeckZoneList } from "@/components/deckbuilder/DeckZoneList";
import { ImportExportModal } from "@/components/deckbuilder/ImportExportModal";
import {
  addCardToDeck,
  countBoardCards,
  moveCardBetweenBoards,
  setCardCustomCategory,
  updateCardQuantity,
  type DeckGroupMode,
} from "@/lib/deckbuilder/deck-operations";
import {
  getLegalFormatsOverview,
  validateDeck,
} from "@/lib/legality/validate-deck";
import { calculateDeckStats } from "@/lib/stats/deck-stats";
import { useDeck, useDecks } from "@/lib/storage/use-decks";
import {
  BOARD_ZONES,
  BOARD_ZONE_LABELS,
  DECK_FORMATS,
  DECK_FORMAT_LABELS,
  type BoardZone,
  type DeckFormat,
  type MtgCard,
} from "@/types/mtg";

interface DeckWorkspaceProps {
  deckId: string;
}

export function DeckWorkspace({ deckId }: DeckWorkspaceProps) {
  const deck = useDeck(deckId);
  const { updateDeck } = useDecks();

  const [activeTab, setActiveTab] = useState<"list" | "stats">("list");
  const [showSearch, setShowSearch] = useState(true);
  const [showImportExport, setShowImportExport] = useState(false);
  const [targetBoard, setTargetBoard] = useState<BoardZone>("main");
  const [groupMode, setGroupMode] = useState<DeckGroupMode>("type");
  const [hoveredCard, setHoveredCard] = useState<MtgCard | null>(null);
  const [inspectedCard, setInspectedCard] = useState<MtgCard | null>(null);

  const validation = useMemo(
    () => (deck ? validateDeck(deck) : null),
    [deck]
  );
  const legalFormats = useMemo(
    () => (deck ? getLegalFormatsOverview(deck) : []),
    [deck]
  );
  const stats = useMemo(
    () => (deck ? calculateDeckStats(deck) : null),
    [deck]
  );

  if (!deck || !validation || !stats) {
    return (
      <section className="mx-auto max-w-xl rounded-2xl border border-border-subtle bg-surface p-8 text-center">
        <h1 className="text-xl font-bold text-foreground">
          Decket hittades inte
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Det kan ha tagits bort eller sparats i en annan webbläsare.
        </p>
        <div className="mt-6 flex justify-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Tillbaka till Mina Decks</span>
          </Link>
        </div>
      </section>
    );
  }

  const commanderCount = countBoardCards(deck.cards, "commander");
  const mainCount = countBoardCards(deck.cards, "main");
  const sideCount = countBoardCards(deck.cards, "side");
  const maybeCount = countBoardCards(deck.cards, "maybe");

  const defaultPreviewCard =
    deck.cards.find((c) => c.board === "commander")?.card ??
    deck.cards[0]?.card ??
    null;
  const previewCard = hoveredCard ?? defaultPreviewCard;
  const previewImage =
    previewCard?.imageUris?.normal ?? previewCard?.imageUris?.large ?? null;

  const handleAddCard = (card: MtgCard) => {
    const nextCards = addCardToDeck(deck.cards, card, targetBoard, 1);
    updateDeck(deck.id, { cards: nextCards });
    setHoveredCard(card);
  };

  const handleChangeQuantity = (
    scryfallId: string,
    board: BoardZone,
    nextQuantity: number
  ) => {
    const nextCards = updateCardQuantity(
      deck.cards,
      scryfallId,
      board,
      nextQuantity
    );
    updateDeck(deck.id, { cards: nextCards });
  };

  const handleMoveBoard = (
    scryfallId: string,
    fromBoard: BoardZone,
    toBoard: BoardZone
  ) => {
    const nextCards = moveCardBetweenBoards(
      deck.cards,
      scryfallId,
      fromBoard,
      toBoard
    );
    updateDeck(deck.id, { cards: nextCards });
  };

  const handleSetCategory = (
    scryfallId: string,
    board: BoardZone,
    category?: string
  ) => {
    const nextCards = setCardCustomCategory(
      deck.cards,
      scryfallId,
      board,
      category
    );
    updateDeck(deck.id, { cards: nextCards });
  };

  return (
    <section className="space-y-6">
      {/* Header med decknamn, formatval & räknare */}
      <div className="rounded-xl border border-border-subtle bg-surface p-5">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-accent"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tillbaka till Mina Decks</span>
        </Link>

        <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {deck.name}
            </h1>
            {deck.description && (
              <p className="max-w-2xl text-sm text-muted-foreground">
                {deck.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="font-semibold uppercase tracking-wider">
                Format:
              </span>
              <select
                value={deck.format}
                onChange={(e) =>
                  updateDeck(deck.id, { format: e.target.value as DeckFormat })
                }
                aria-label="Deckformat"
                className="rounded-lg border border-border-subtle bg-background px-3 py-1.5 text-sm font-medium text-foreground focus:border-accent focus:outline-none"
              >
                {DECK_FORMATS.map((fmt) => (
                  <option key={fmt} value={fmt}>
                    {DECK_FORMAT_LABELS[fmt]}
                  </option>
                ))}
              </select>
            </label>

            <Link
              href={`/decks/${deck.id}/playtest`}
              className="inline-flex items-center gap-2 rounded-lg border border-accent/40 bg-accent/10 px-3.5 py-2 text-sm font-semibold text-accent transition-colors hover:bg-accent/20"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>Playtest / Goldfish</span>
            </Link>

            <button
              type="button"
              onClick={() => setShowImportExport(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-surface-elevated px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:border-accent/50 hover:text-accent"
            >
              <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
              <span>Importera / Exportera</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSearch((prev) => !prev)}
              aria-expanded={showSearch}
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-3.5 py-2 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>{showSearch ? "Dölj kortsök" : "Lägg till kort"}</span>
              {showSearch ? (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Sammanfattningsräknare per zon */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3 text-xs">
          {(deck.format === "commander" || commanderCount > 0) && (
            <span className="rounded-md border border-accent/30 bg-accent/10 px-2.5 py-1 font-medium text-accent">
              Commander: <strong>{commanderCount}</strong>
            </span>
          )}
          <span className="rounded-md border border-border-subtle bg-background px-2.5 py-1 text-muted-foreground">
            Mainboard: <strong className="text-foreground">{mainCount}</strong>
          </span>
          <span className="rounded-md border border-border-subtle bg-background px-2.5 py-1 text-muted-foreground">
            Sideboard: <strong className="text-foreground">{sideCount}</strong>
          </span>
          <span className="rounded-md border border-border-subtle bg-background px-2.5 py-1 text-muted-foreground">
            Maybeboard:{" "}
            <strong className="text-foreground">{maybeCount}</strong>
          </span>
        </div>
      </div>

      {/* Format- och legalitetsstatus */}
      <DeckLegalityPanel validation={validation} legalFormats={legalFormats} />

      {/* Inbäddat kortsök med val av målzon */}
      {showSearch && (
        <div className="space-y-3 rounded-xl border border-border-subtle bg-surface/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
              Sök & lägg till kort
            </h2>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>Lägg till i zon:</span>
              <select
                value={targetBoard}
                onChange={(e) => setTargetBoard(e.target.value as BoardZone)}
                aria-label="Målzon för nya kort"
                className="rounded-lg border border-border-subtle bg-background px-2.5 py-1 text-xs font-medium text-foreground focus:border-accent focus:outline-none"
              >
                {BOARD_ZONES.map((zone) => (
                  <option key={zone} value={zone}>
                    {BOARD_ZONE_LABELS[zone]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <CardSearchPanel
            compact
            defaultFormat={deck.format === "casual" ? "" : deck.format}
            onAddCard={handleAddCard}
            addButtonLabel={`+ ${BOARD_ZONE_LABELS[targetBoard]}`}
          />
        </div>
      )}

      {/* Flikar: Decklista / Statistik */}
      <div
        role="tablist"
        aria-label="Deckvyer"
        className="inline-flex rounded-lg border border-border-subtle bg-surface p-1 text-xs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "list"}
          onClick={() => setActiveTab("list")}
          className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 font-semibold transition-colors ${
            activeTab === "list"
              ? "bg-accent text-accent-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Decklista</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "stats"}
          onClick={() => setActiveTab("stats")}
          className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 font-semibold transition-colors ${
            activeTab === "stats"
              ? "bg-accent text-accent-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Statistik</span>
        </button>
      </div>

      {activeTab === "stats" ? (
        <DeckStatsPanel stats={stats} />
      ) : (
        /* Tvåkolumns arbetsyta på desktop: Decklista + Kortförhandsvisning */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_280px] lg:items-start">
        <DeckZoneList
          deck={deck}
          groupMode={groupMode}
          cardIssues={validation.cardIssues}
          onChangeGroupMode={setGroupMode}
          onPreviewCard={setHoveredCard}
          onInspectCard={setInspectedCard}
          onChangeQuantity={handleChangeQuantity}
          onMoveBoard={handleMoveBoard}
          onSetCategory={handleSetCategory}
        />

        {/* Sticky kortförhandsvisning (desktop) */}
        <aside className="hidden rounded-xl border border-border-subtle bg-surface p-4 lg:sticky lg:top-20 lg:block">
          <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Kortförhandsvisning
          </h2>
          {previewCard ? (
            <div className="space-y-3">
              <div className="relative aspect-[488/680] w-full overflow-hidden rounded-xl border border-border-subtle bg-surface-elevated">
                {previewImage ? (
                  <Image
                    src={previewImage}
                    alt={previewCard.name}
                    fill
                    unoptimized
                    sizes="260px"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center p-4 text-center text-xs text-muted-foreground">
                    {previewCard.name}
                  </div>
                )}
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {previewCard.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {previewCard.typeLine}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectedCard(previewCard)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-border-subtle bg-surface-elevated px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-accent/50 hover:text-accent"
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Visa kortdetaljer</span>
              </button>
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-border-subtle p-6 text-center text-xs text-muted-foreground">
              Hovra över ett kort i din lista för att förhandsvisa det här.
            </p>
          )}
        </aside>
        </div>
      )}

      <CardDetailModal
        card={inspectedCard}
        onClose={() => setInspectedCard(null)}
        onAddCard={handleAddCard}
        addButtonLabel={`+ ${BOARD_ZONE_LABELS[targetBoard]}`}
      />

      <ImportExportModal
        open={showImportExport}
        deck={deck}
        onClose={() => setShowImportExport(false)}
        onImportCards={(nextCards) => updateDeck(deck.id, { cards: nextCards })}
      />
    </section>
  );
}
