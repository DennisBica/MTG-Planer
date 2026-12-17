import type { BoardZone, Deck, DeckCard } from "@/types/mtg";

export interface ExportDecklistOptions {
  includeSetInfo?: boolean;
}

const EXPORT_SECTIONS: ReadonlyArray<{ zone: BoardZone; header: string }> = [
  { zone: "commander", header: "Commander" },
  { zone: "main", header: "Deck" },
  { zone: "side", header: "Sideboard" },
  { zone: "maybe", header: "Maybeboard" },
];

function formatCardLine(entry: DeckCard, includeSetInfo: boolean): string {
  const base = `${entry.quantity} ${entry.card.name}`;
  if (!includeSetInfo || !entry.card.setCode) {
    return base;
  }

  const setPart = `(${entry.card.setCode.toUpperCase()})`;
  return entry.card.collectorNumber
    ? `${base} ${setPart} ${entry.card.collectorNumber}`
    : `${base} ${setPart}`;
}

/**
 * Exporterar ett deck till standardiserat textformat (kompatibelt med Arena / MTGO / Moxfield).
 * Inkluderar endast icke-tomma sektioner.
 */
export function exportDecklistText(
  deck: Deck,
  options: ExportDecklistOptions = {}
): string {
  const includeSetInfo = Boolean(options.includeSetInfo);
  const blocks: string[] = [];

  for (const { zone, header } of EXPORT_SECTIONS) {
    const zoneCards = deck.cards
      .filter((entry) => entry.board === zone)
      .sort((a, b) => a.card.name.localeCompare(b.card.name));

    if (zoneCards.length === 0) continue;

    const lines = [
      header,
      ...zoneCards.map((entry) => formatCardLine(entry, includeSetInfo)),
    ];
    blocks.push(lines.join("\n"));
  }

  return blocks.join("\n\n");
}
