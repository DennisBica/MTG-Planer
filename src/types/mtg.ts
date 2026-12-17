/**
 * Gemensam domänmodell för Magic: The Gathering-kort och decks i MTG-Planer.
 * Följer SPECIFICATION.txt avsnitt 4.
 */

export type ManaColor = "W" | "U" | "B" | "R" | "G";

export type DeckFormat =
  | "commander"
  | "standard"
  | "modern"
  | "pioneer"
  | "pauper"
  | "legacy"
  | "vintage"
  | "casual";

export type LegalityStatus = "legal" | "not_legal" | "restricted" | "banned";

export type BoardZone = "commander" | "main" | "side" | "maybe";

export interface CardImageUris {
  small: string;
  normal: string;
  large: string;
  artCrop: string;
}

export interface CardFace {
  name: string;
  manaCost: string;
  typeLine: string;
  oracleText: string;
  power?: string;
  toughness?: string;
  loyalty?: string;
  imageUris?: CardImageUris | null;
}

export interface CardPrices {
  usd: string | null;
  eur: string | null;
}

/**
 * Normaliserad representation av ett Magic-kort (baserat på Scryfall-data).
 */
export interface MtgCard {
  scryfallId: string;
  oracleId: string;
  name: string;
  manaCost: string;
  cmc: number;
  typeLine: string;
  oracleText: string;
  colors: ManaColor[];
  colorIdentity: ManaColor[];
  legalities: Record<string, LegalityStatus>;
  setCode: string;
  setName: string;
  collectorNumber: string;
  rarity: string;
  imageUris: CardImageUris | null;
  cardFaces?: CardFace[];
  /** Förberett för prisberäkning i Fas 2 (EUR/USD). */
  prices?: CardPrices;
}

/**
 * Ett kort i ett deck, inklusive antal, zon och valfri egen kategori/tagg.
 * Sparar en normaliserad MtgCard-snapshot så legalitet, statistik och playtest
 * fungerar direkt utan extra nätverksanrop i Fas 1.
 */
export interface DeckCard {
  scryfallId: string;
  card: MtgCard;
  quantity: number;
  board: BoardZone;
  customCategory?: string;
}

export const DECK_SCHEMA_VERSION = 1 as const;

export interface Deck {
  id: string;
  name: string;
  description: string;
  format: DeckFormat;
  cards: DeckCard[];
  createdAt: string;
  updatedAt: string;
  schemaVersion: typeof DECK_SCHEMA_VERSION;
}

export const MANA_COLORS: readonly ManaColor[] = [
  "W",
  "U",
  "B",
  "R",
  "G",
] as const;

export const MANA_COLOR_LABELS: Record<ManaColor, string> = {
  W: "Vit",
  U: "Blå",
  B: "Svart",
  R: "Röd",
  G: "Grön",
};

export const DECK_FORMATS: readonly DeckFormat[] = [
  "commander",
  "standard",
  "modern",
  "pioneer",
  "pauper",
  "legacy",
  "vintage",
  "casual",
] as const;

export const DECK_FORMAT_LABELS: Record<DeckFormat, string> = {
  commander: "Commander / EDH",
  standard: "Standard",
  modern: "Modern",
  pioneer: "Pioneer",
  pauper: "Pauper",
  legacy: "Legacy",
  vintage: "Vintage",
  casual: "Casual",
};

export const BOARD_ZONES: readonly BoardZone[] = [
  "commander",
  "main",
  "side",
  "maybe",
] as const;

export const BOARD_ZONE_LABELS: Record<BoardZone, string> = {
  commander: "Commander",
  main: "Mainboard",
  side: "Sideboard",
  maybe: "Maybeboard",
};

export const DEFAULT_CUSTOM_CATEGORIES = [
  "Ramp",
  "Card Draw",
  "Removal",
  "Board Wipe",
  "Protection",
  "Wincon",
  "Lands",
] as const;

export type DefaultCustomCategory = (typeof DEFAULT_CUSTOM_CATEGORIES)[number];
