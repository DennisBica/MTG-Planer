"use client";

import { useMemo } from "react";
import { Crown } from "lucide-react";
import { DeckCardRow } from "@/components/deckbuilder/DeckCardRow";
import {
  countBoardCards,
  groupDeckCards,
  type DeckGroupMode,
} from "@/lib/deckbuilder/deck-operations";
import type { ValidationIssue } from "@/lib/legality/validate-deck";
import {
  BOARD_ZONE_LABELS,
  type BoardZone,
  type Deck,
  type DeckCard,
  type MtgCard,
} from "@/types/mtg";

interface DeckZoneListProps {
  deck: Deck;
  groupMode: DeckGroupMode;
  cardIssues?: Record<string, ValidationIssue[]>;
  onChangeGroupMode: (mode: DeckGroupMode) => void;
  onPreviewCard: (card: MtgCard) => void;
  onInspectCard: (card: MtgCard) => void;
  onChangeQuantity: (
    scryfallId: string,
    board: BoardZone,
    nextQuantity: number
  ) => void;
  onMoveBoard: (
    scryfallId: string,
    fromBoard: BoardZone,
    toBoard: BoardZone
  ) => void;
  onSetCategory: (
    scryfallId: string,
    board: BoardZone,
    category?: string
  ) => void;
}

const GROUP_MODES: ReadonlyArray<{ value: DeckGroupMode; label: string }> = [
  { value: "type", label: "Korttyp" },
  { value: "category", label: "Egen kategori" },
  { value: "cmc", label: "Mana Value" },
];

export function DeckZoneList({
  deck,
  groupMode,
  cardIssues,
  onChangeGroupMode,
  onPreviewCard,
  onInspectCard,
  onChangeQuantity,
  onMoveBoard,
  onSetCategory,
}: DeckZoneListProps) {
  const availableCategories = useMemo(
    () =>
      Array.from(
        new Set(
          deck.cards
            .map((entry) => entry.customCategory?.trim())
            .filter((cat): cat is string => Boolean(cat))
        )
      ),
    [deck.cards]
  );

  const commanderCards = useMemo(
    () => deck.cards.filter((c) => c.board === "commander"),
    [deck.cards]
  );
  const mainCards = useMemo(
    () => deck.cards.filter((c) => c.board === "main"),
    [deck.cards]
  );
  const sideCards = useMemo(
    () => deck.cards.filter((c) => c.board === "side"),
    [deck.cards]
  );
  const maybeCards = useMemo(
    () => deck.cards.filter((c) => c.board === "maybe"),
    [deck.cards]
  );

  const mainGroups = useMemo(
    () => groupDeckCards(mainCards, groupMode),
    [mainCards, groupMode]
  );

  const renderRows = (cards: DeckCard[]) => (
    <ul className="space-y-1">
      {cards.map((entry) => (
        <DeckCardRow
          key={`${entry.board}-${entry.scryfallId}`}
          entry={entry}
          deckFormat={deck.format}
          availableCategories={availableCategories}
          issues={
            entry.board === "maybe" ? undefined : cardIssues?.[entry.card.name]
          }
          onPreview={onPreviewCard}
          onInspect={onInspectCard}
          onChangeQuantity={(qty) =>
            onChangeQuantity(entry.scryfallId, entry.board, qty)
          }
          onMoveBoard={(toBoard) =>
            onMoveBoard(entry.scryfallId, entry.board, toBoard)
          }
          onSetCategory={(cat) =>
            onSetCategory(entry.scryfallId, entry.board, cat)
          }
        />
      ))}
    </ul>
  );

  const showCommanderZone =
    deck.format === "commander" || commanderCards.length > 0;

  return (
    <div className="space-y-5">
      {/* Commander-zon */}
      {showCommanderZone && (
        <section className="rounded-xl border border-accent/30 bg-surface p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-accent">
              <Crown className="h-4 w-4" aria-hidden="true" />
              <span>
                {BOARD_ZONE_LABELS.commander} (
                {countBoardCards(deck.cards, "commander")})
              </span>
            </h2>
          </div>

          {commanderCards.length > 0 ? (
            renderRows(commanderCards)
          ) : (
            <p className="text-xs text-muted-foreground">
              Ingen Commander vald ännu. Lägg till ett kort i Commander-zonen
              eller klicka på kronan bredvid ett kort i din lista.
            </p>
          )}
        </section>
      )}

      {/* Mainboard med gruppering */}
      <section className="rounded-xl border border-border-subtle bg-surface p-4">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
            {BOARD_ZONE_LABELS.main} ({countBoardCards(deck.cards, "main")})
          </h2>

          <div
            className="inline-flex rounded-lg border border-border-subtle bg-background p-0.5 text-xs"
            role="group"
            aria-label="Gruppera Mainboard efter"
          >
            {GROUP_MODES.map((mode) => (
              <button
                key={mode.value}
                type="button"
                onClick={() => onChangeGroupMode(mode.value)}
                aria-pressed={groupMode === mode.value}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                  groupMode === mode.value
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        {mainGroups.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border-subtle p-6 text-center text-sm text-muted-foreground">
            Mainboard är tomt. Använd kortsöket ovan för att lägga till kort i
            ditt deck.
          </p>
        ) : (
          <div className="space-y-4">
            {mainGroups.map((group) => (
              <div key={group.key} className="space-y-1.5">
                <h3 className="flex items-center justify-between border-b border-border-subtle pb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <span>{group.label}</span>
                  <span className="font-mono text-foreground">
                    {group.totalCount}
                  </span>
                </h3>
                {renderRows(group.cards)}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Sideboard & Maybeboard */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {(
          [
            ["side", sideCards],
            ["maybe", maybeCards],
          ] as const
        ).map(([zone, zoneCards]) => (
          <section
            key={zone}
            className="rounded-xl border border-border-subtle bg-surface p-4"
          >
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-foreground">
              {BOARD_ZONE_LABELS[zone]} ({countBoardCards(deck.cards, zone)})
            </h2>
            {zoneCards.length > 0 ? (
              renderRows(zoneCards)
            ) : (
              <p className="text-xs text-muted-foreground">
                Inga kort i {BOARD_ZONE_LABELS[zone]} ännu.
              </p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
