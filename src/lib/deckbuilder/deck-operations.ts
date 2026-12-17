import type { BoardZone, DeckCard, MtgCard } from "@/types/mtg";

export type DeckGroupMode = "type" | "category" | "cmc";

export interface DeckCardGroup {
  key: string;
  label: string;
  totalCount: number;
  cards: DeckCard[];
}

export const CARD_TYPE_ORDER = [
  "Creature",
  "Planeswalker",
  "Battle",
  "Instant",
  "Sorcery",
  "Artifact",
  "Enchantment",
  "Land",
  "Övrigt",
] as const;

export const UNCATEGORIZED_LABEL = "Okategoriserat";

export function addCardToDeck(
  cards: DeckCard[],
  card: MtgCard,
  board: BoardZone,
  quantity = 1,
  customCategory?: string
): DeckCard[] {
  if (quantity <= 0) return cards;

  const trimmedCategory = customCategory?.trim() || undefined;
  const existingIndex = cards.findIndex(
    (entry) => entry.scryfallId === card.scryfallId && entry.board === board
  );

  if (existingIndex === -1) {
    return [
      ...cards,
      {
        scryfallId: card.scryfallId,
        card,
        quantity,
        board,
        ...(trimmedCategory ? { customCategory: trimmedCategory } : {}),
      },
    ];
  }

  return cards.map((entry, idx) =>
    idx === existingIndex
      ? {
          ...entry,
          quantity: entry.quantity + quantity,
          ...(trimmedCategory ? { customCategory: trimmedCategory } : {}),
        }
      : entry
  );
}

export function updateCardQuantity(
  cards: DeckCard[],
  scryfallId: string,
  board: BoardZone,
  nextQuantity: number
): DeckCard[] {
  if (nextQuantity <= 0) {
    return cards.filter(
      (entry) => !(entry.scryfallId === scryfallId && entry.board === board)
    );
  }

  return cards.map((entry) =>
    entry.scryfallId === scryfallId && entry.board === board
      ? { ...entry, quantity: nextQuantity }
      : entry
  );
}

export function moveCardBetweenBoards(
  cards: DeckCard[],
  scryfallId: string,
  fromBoard: BoardZone,
  toBoard: BoardZone
): DeckCard[] {
  if (fromBoard === toBoard) return cards;

  const source = cards.find(
    (entry) => entry.scryfallId === scryfallId && entry.board === fromBoard
  );
  if (!source) return cards;

  const remaining = cards.filter((entry) => entry !== source);
  const existingInTarget = remaining.find(
    (entry) => entry.scryfallId === scryfallId && entry.board === toBoard
  );

  if (existingInTarget) {
    return remaining.map((entry) =>
      entry === existingInTarget
        ? {
            ...entry,
            quantity: entry.quantity + source.quantity,
            customCategory: entry.customCategory ?? source.customCategory,
          }
        : entry
    );
  }

  return [...remaining, { ...source, board: toBoard }];
}

export function setCardCustomCategory(
  cards: DeckCard[],
  scryfallId: string,
  board: BoardZone,
  category?: string
): DeckCard[] {
  const trimmed = category?.trim() || undefined;

  return cards.map((entry) => {
    if (entry.scryfallId !== scryfallId || entry.board !== board) {
      return entry;
    }

    const updated: DeckCard = { ...entry };
    if (trimmed) {
      updated.customCategory = trimmed;
    } else {
      delete updated.customCategory;
    }
    return updated;
  });
}

export function countBoardCards(cards: DeckCard[], board: BoardZone): number {
  return cards.reduce(
    (sum, entry) => (entry.board === board ? sum + entry.quantity : sum),
    0
  );
}

export function getPrimaryCardType(typeLine: string): string {
  // För dubbelsidiga kort (t.ex. MDFC Spell // Land) används framsidans typ.
  const frontType = typeLine.split("//")[0].toLowerCase();
  if (frontType.includes("creature")) return "Creature";
  if (frontType.includes("planeswalker")) return "Planeswalker";
  if (frontType.includes("battle")) return "Battle";
  if (frontType.includes("instant")) return "Instant";
  if (frontType.includes("sorcery")) return "Sorcery";
  if (frontType.includes("artifact")) return "Artifact";
  if (frontType.includes("enchantment")) return "Enchantment";
  if (frontType.includes("land")) return "Land";
  return "Övrigt";
}

function getCmcBucket(cmc: number): { key: string; label: string; order: number } {
  const rounded = Math.max(0, Math.floor(cmc));
  if (rounded >= 7) {
    return { key: "cmc-7+", label: "Mana Value 7+", order: 7 };
  }
  return {
    key: `cmc-${rounded}`,
    label: `Mana Value ${rounded}`,
    order: rounded,
  };
}

export function groupDeckCards(
  cards: DeckCard[],
  mode: DeckGroupMode
): DeckCardGroup[] {
  const buckets = new Map<
    string,
    { label: string; order: number; cards: DeckCard[] }
  >();

  for (const entry of cards) {
    let key: string;
    let label: string;
    let order: number;

    if (mode === "type") {
      const primary = getPrimaryCardType(entry.card.typeLine);
      key = primary;
      label = primary;
      order = CARD_TYPE_ORDER.indexOf(
        primary as (typeof CARD_TYPE_ORDER)[number]
      );
    } else if (mode === "category") {
      const cat = entry.customCategory?.trim() || UNCATEGORIZED_LABEL;
      key = cat.toLowerCase();
      label = cat;
      order = cat === UNCATEGORIZED_LABEL ? 1 : 0;
    } else {
      const cmc = getCmcBucket(entry.card.cmc);
      key = cmc.key;
      label = cmc.label;
      order = cmc.order;
    }

    const bucket = buckets.get(key) ?? { label, order, cards: [] };
    bucket.cards.push(entry);
    buckets.set(key, bucket);
  }

  return Array.from(buckets.entries())
    .sort(([, a], [, b]) =>
      a.order !== b.order ? a.order - b.order : a.label.localeCompare(b.label)
    )
    .map(([key, bucket]) => {
      const sortedCards = [...bucket.cards].sort((a, b) =>
        a.card.name.localeCompare(b.card.name)
      );
      const totalCount = sortedCards.reduce((sum, c) => sum + c.quantity, 0);
      return { key, label: bucket.label, totalCount, cards: sortedCards };
    });
}
