"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  Eye,
  Play,
  Plus,
} from "lucide-react";
import { CardDetailModal } from "@/components/cards/CardDetailModal";
import { CardSearchPanel } from "@/components/cards/CardSearchPanel";
import { DeckLegalityPanel } from "@/components/deckbuilder/DeckLegalityPanel";
import { DeckStatsPanel } from "@/components/deckbuilder/DeckStatsPanel";
import {
  DeckZoneList,
  type DeckViewMode,
} from "@/components/deckbuilder/DeckZoneList";
import { ImportExportModal } from "@/components/deckbuilder/ImportExportModal";
import {
  addCardToDeck,
  countBoardCards,
  moveCardBetweenBoards,
  setCardCustomCategory,
  updateCardQuantity,
  type DeckGroupMode,
} from "@/lib/deckbuilder/deck-operations";
import { useCardImagePreload } from "@/lib/deckbuilder/use-card-image-preload";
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
  const [searchOverride, setSearchOverride] = useState<boolean | null>(null);
  const [showImportExport, setShowImportExport] = useState(false);
  const [targetBoard, setTargetBoard] = useState<BoardZone>("main");
  const [groupMode, setGroupMode] = useState<DeckGroupMode>("type");
  const [viewMode, setViewMode] = useState<DeckViewMode>("list");
  const [hoveredCard, setHoveredCard] = useState<MtgCard | null>(null);
  const [inspectedCard, setInspectedCard] = useState<MtgCard | null>(null);

  useCardImagePreload(deck?.cards);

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
      <section className="mx-auto max-w-md py-12 text-center">
        <h1 className="text-xl font-semibold text-foreground">
          Decket hittades inte
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Det kan ha tagits bort eller sparats i en annan webbläsare.
        </p>
        <div className="mt-5 flex justify-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3.5 py-2 text-xs font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tillbaka till Mina Decks</span>
          </Link>
        </div>
      </section>
    );
  }

  const showSearch = searchOverride ?? deck.cards.length === 0;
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
    <section className="space-y-4">
      {/* Kompakt, sammanhållet verktygshuvud */}
      <header className="space-y-2.5 border-b border-border-subtle pb-3.5">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tillbaka till Mina Decks</span>
        </Link>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 space-y-1">
            <h1 className="truncate text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              {deck.name}
            </h1>
            {deck.description && (
              <p className="max-w-2xl text-xs text-muted-foreground">
                {deck.description}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums text-muted-foreground">
              {(deck.format === "commander" || commanderCount > 0) && (
                <>
                  <span>
                    Commander{" "}
                    <strong className="font-mono font-semibold text-accent">
                      {commanderCount}
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span>
                Mainboard{" "}
                <strong className="font-mono font-semibold text-foreground">
                  {mainCount}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Sideboard{" "}
                <strong className="font-mono font-semibold text-foreground">
                  {sideCount}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Maybeboard{" "}
                <strong className="font-mono font-semibold text-foreground">
                  {maybeCount}
                </strong>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={deck.format}
              onChange={(e) =>
                updateDeck(deck.id, { format: e.target.value as DeckFormat })
              }
              aria-label="Deckformat"
              className="h-8 rounded-md border border-border-subtle bg-surface px-2.5 text-xs font-medium text-foreground focus:border-accent focus:outline-none"
            >
              {DECK_FORMATS.map((fmt) => (
                <option key={fmt} value={fmt}>
                  {DECK_FORMAT_LABELS[fmt]}
                </option>
              ))}
            </select>

            <Link
              href={`/decks/${deck.id}/playtest`}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border-subtle bg-surface px-2.5 text-xs font-medium text-foreground transition-colors hover:border-accent/50 hover:text-accent"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Playtest / Goldfish</span>
            </Link>

            <button
              type="button"
              onClick={() => setShowImportExport(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border-subtle bg-surface px-2.5 text-xs font-medium text-foreground transition-colors hover:border-accent/50 hover:text-accent"
            >
              <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Importera / Exportera</span>
            </button>

            <button
              type="button"
              onClick={() => setSearchOverride(!showSearch)}
              aria-expanded={showSearch}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-accent px-3 text-xs font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{showSearch ? "Dölj kortsök" : "Lägg till kort"}</span>
              {showSearch ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Slimmad inline legalitetsrad */}
      <DeckLegalityPanel validation={validation} legalFormats={legalFormats} />

      {/* Inbäddat kortsök utan dubbelram */}
      {showSearch && (
        <div className="space-y-3 border-b border-border-subtle pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-foreground">
              Sök & lägg till kort
            </h2>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>Lägg till i zon:</span>
              <select
                value={targetBoard}
                onChange={(e) => setTargetBoard(e.target.value as BoardZone)}
                aria-label="Målzon för nya kort"
                className="h-7 rounded-md border border-border-subtle bg-surface px-2 text-xs font-medium text-foreground focus:border-accent focus:outline-none"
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
        className="flex items-center gap-5 border-b border-border-subtle"
      >
        {(
          [
            ["list", "Decklista"],
            ["stats", "Statistik"],
          ] as const
        ).map(([key, label]) => {
          const isActive = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(key)}
              className={`-mb-px border-b-2 pb-2 text-xs font-semibold transition-colors ${
                isActive
                  ? "border-accent text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {activeTab === "stats" ? (
        <DeckStatsPanel stats={stats} />
      ) : (
        <div
          className={
            viewMode === "visual"
              ? undefined
              : "grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_248px] lg:items-start"
          }
        >
          <DeckZoneList
            deck={deck}
            groupMode={groupMode}
            viewMode={viewMode}
            cardIssues={validation.cardIssues}
            onChangeGroupMode={setGroupMode}
            onChangeViewMode={setViewMode}
            onPreviewCard={setHoveredCard}
            onInspectCard={setInspectedCard}
            onChangeQuantity={handleChangeQuantity}
            onMoveBoard={handleMoveBoard}
            onSetCategory={handleSetCategory}
          />

          {/* Sticky kortförhandsvisning i Listvy (desktop, med förladdade bilder) */}
          {viewMode === "list" && (
            <aside className="hidden lg:sticky lg:top-16 lg:block">
              <h2 className="mb-2 text-xs font-medium text-muted-foreground">
                Kortförhandsvisning
              </h2>
              {previewCard ? (
                <div className="space-y-2.5">
                  <div className="relative aspect-[488/680] w-full overflow-hidden rounded-[4.75%/3.5%] bg-surface-elevated shadow-lg">
                    {previewImage ? (
                      <Image
                        src={previewImage}
                        alt={previewCard.name}
                        fill
                        unoptimized
                        loading="eager"
                        sizes="248px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center p-4 text-center text-xs text-muted-foreground">
                        {previewCard.name}
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-foreground">
                      {previewCard.name}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {previewCard.typeLine}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectedCard(previewCard)}
                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-border-subtle bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:border-accent/50 hover:text-accent"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Visa kortdetaljer</span>
                  </button>
                </div>
              ) : (
                <p className="py-4 text-xs text-muted-foreground">
                  Hovra över ett kort i listan för att förhandsvisa det här.
                </p>
              )}
            </aside>
          )}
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
