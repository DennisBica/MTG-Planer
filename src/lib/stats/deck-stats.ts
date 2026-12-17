import type { ManaColorOrColorless } from "@/lib/mtg-colors";
import type { Deck, MtgCard } from "@/types/mtg";

export const MANA_CURVE_BUCKETS = [
  "0",
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7+",
] as const;

export type ManaCurveBucket = (typeof MANA_CURVE_BUCKETS)[number];

export const TRACKED_CARD_TYPES = [
  "Creature",
  "Instant",
  "Sorcery",
  "Artifact",
  "Enchantment",
  "Planeswalker",
  "Battle",
  "Land",
] as const;

export type TrackedCardType = (typeof TRACKED_CARD_TYPES)[number];

export interface ManaCurveEntry {
  bucket: ManaCurveBucket;
  count: number;
}

export interface CardTypeStat {
  type: TrackedCardType;
  count: number;
  percentage: number;
}

export interface DeckStats {
  totalCards: number;
  landCount: number;
  nonLandCount: number;
  averageCmcWithoutLands: number;
  averageCmcWithLands: number;
  manaCurve: ManaCurveEntry[];
  colorPips: Record<ManaColorOrColorless, number>;
  totalPips: number;
  typeCounts: CardTypeStat[];
}

const PIP_SYMBOLS = new Set<ManaColorOrColorless>([
  "W",
  "U",
  "B",
  "R",
  "G",
  "C",
]);

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function getFrontFaceTypeLine(card: MtgCard): string {
  return (card.cardFaces?.[0]?.typeLine || card.typeLine)
    .split("//")[0]
    .toLowerCase();
}

function getFrontFaceManaCost(card: MtgCard): string {
  if (card.cardFaces?.[0]?.manaCost) {
    return card.cardFaces[0].manaCost;
  }
  return card.manaCost.split("//")[0].trim();
}

function isPureLand(card: MtgCard): boolean {
  const frontType = getFrontFaceTypeLine(card);
  return frontType.includes("land") && getFrontFaceManaCost(card) === "";
}

function toCurveBucket(cmc: number): ManaCurveBucket {
  const floored = Math.max(0, Math.floor(Number.isFinite(cmc) ? cmc : 0));
  if (floored >= 7) return "7+";
  return String(floored) as ManaCurveBucket;
}

function countManaPips(
  manaCost: string,
  quantity: number,
  target: Record<ManaColorOrColorless, number>
): number {
  let added = 0;
  for (const match of manaCost.matchAll(/\{([^}]+)\}/g)) {
    const parts = match[1].toUpperCase().split("/");
    for (const part of parts) {
      if (PIP_SYMBOLS.has(part as ManaColorOrColorless)) {
        target[part as ManaColorOrColorless] += quantity;
        added += quantity;
      }
    }
  }
  return added;
}

/**
 * Beräknar mana curve, genomsnittlig mana value, färg-pips och korttypsfördelning
 * baserat enbart på aktiva huvudzoner (`commander` + `main`).
 * `side` och `maybe` exkluderas alltid.
 */
export function calculateDeckStats(deck: Deck): DeckStats {
  const playableCards = deck.cards.filter(
    (entry) => entry.board === "commander" || entry.board === "main"
  );

  const curveMap = new Map<ManaCurveBucket, number>(
    MANA_CURVE_BUCKETS.map((bucket) => [bucket, 0])
  );
  const colorPips: Record<ManaColorOrColorless, number> = {
    W: 0,
    U: 0,
    B: 0,
    R: 0,
    G: 0,
    C: 0,
  };
  const typeMap = new Map<TrackedCardType, number>(
    TRACKED_CARD_TYPES.map((type) => [type, 0])
  );

  let totalCards = 0;
  let landCount = 0;
  let nonLandCount = 0;
  let totalCmcAll = 0;
  let totalCmcNonLands = 0;
  let totalPips = 0;

  for (const entry of playableCards) {
    const qty = entry.quantity;
    if (qty <= 0) continue;

    const { card } = entry;
    const cmc = Number.isFinite(card.cmc) ? card.cmc : 0;
    const land = isPureLand(card);

    totalCards += qty;
    totalCmcAll += cmc * qty;

    if (land) {
      landCount += qty;
    } else {
      nonLandCount += qty;
      totalCmcNonLands += cmc * qty;
      const bucket = toCurveBucket(cmc);
      curveMap.set(bucket, (curveMap.get(bucket) ?? 0) + qty);
    }

    totalPips += countManaPips(getFrontFaceManaCost(card), qty, colorPips);

    // Räkna varje förekommande huvudtyp på framsidan (t.ex. Artifact Creature räknas i båda)
    const frontType = getFrontFaceTypeLine(card);
    for (const type of TRACKED_CARD_TYPES) {
      if (frontType.includes(type.toLowerCase())) {
        typeMap.set(type, (typeMap.get(type) ?? 0) + qty);
      }
    }
  }

  return {
    totalCards,
    landCount,
    nonLandCount,
    averageCmcWithoutLands:
      nonLandCount > 0 ? round2(totalCmcNonLands / nonLandCount) : 0,
    averageCmcWithLands: totalCards > 0 ? round2(totalCmcAll / totalCards) : 0,
    manaCurve: MANA_CURVE_BUCKETS.map((bucket) => ({
      bucket,
      count: curveMap.get(bucket) ?? 0,
    })),
    colorPips,
    totalPips,
    typeCounts: TRACKED_CARD_TYPES.map((type) => {
      const count = typeMap.get(type) ?? 0;
      return {
        type,
        count,
        percentage:
          totalCards > 0 ? Math.round((count / totalCards) * 100) : 0,
      };
    }),
  };
}
