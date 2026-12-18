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
    <ul className="space-y-0.5">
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
    <div className="space-y-6">
      {/* Commander-zon */}
      {showCommanderZone && (
        <section>
          <h2 className="mb-1.5 flex items-center gap-1.5 border-b border-accent/30 pb-1 text-xs font-semibold text-accent">
            <Crown className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="tabular-nums">
              {BOARD_ZONE_LABELS.commander} (
              {countBoardCards(deck.cards, "commander")})
            </span>
          </h2>

          {commanderCards.length > 0 ? (
            <div className="max-w-md">{renderRows(commanderCards)}</div>
          ) : (
            <p className="py-1 text-xs text-muted-foreground">
              Ingen Commander vald ännu. Lägg till i Commander-zonen eller
              klicka på kronan vid ett kort.
            </p>
          )}
        </section>
      )}

      {/* Mainboard i tät flerspaltig vy */}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-2">
          <h2 className="text-xs font-semibold tabular-nums text-foreground">
            {BOARD_ZONE_LABELS.main} ({countBoardCards(deck.cards, "main")})
          </h2>

          <div
            className="inline-flex items-center gap-1 text-xs"
            role="group"
            aria-label="Gruppera Mainboard efter"
          >
            {GROUP_MODES.map((mode) => (
              <button
                key={mode.value}
                type="button"
                onClick={() => onChangeGroupMode(mode.value)}
                aria-pressed={groupMode === mode.value}
                className={`rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                  groupMode === mode.value
                    ? "bg-surface-elevated text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        {mainGroups.length === 0 ? (
          <p className="py-6 text-sm text-muted-foreground">
            Mainboard är tomt. Använd kortsöket ovan för att lägga till kort i
            ditt deck.
          </p>
        ) : (
          <div className="columns-1 gap-6 md:columns-2 xl:columns-3">
            {mainGroups.map((group) => (
              <div key={group.key} className="mb-5 break-inside-avoid">
                <h3 className="mb-1 flex items-baseline justify-between border-b border-border-subtle pb-1 text-xs font-semibold text-foreground">
                  <span>{group.label}</span>
                  <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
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
      <div className="grid grid-cols-1 gap-6 border-t border-border-subtle pt-5 md:grid-cols-2">
        {(
          [
            ["side", sideCards],
            ["maybe", maybeCards],
          ] as const
        ).map(([zone, zoneCards]) => (
          <section key={zone}>
            <h2 className="mb-1.5 border-b border-border-subtle pb-1 text-xs font-semibold tabular-nums text-foreground">
              {BOARD_ZONE_LABELS[zone]} ({countBoardCards(deck.cards, zone)})
            </h2>
            {zoneCards.length > 0 ? (
              renderRows(zoneCards)
            ) : (
              <p className="py-1 text-xs text-muted-foreground">
                Inga kort i {BOARD_ZONE_LABELS[zone]} ännu.
              </p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
