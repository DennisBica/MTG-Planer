import type {
  CardFace,
  CardImageUris,
  LegalityStatus,
  ManaColor,
  MtgCard,
} from "@/types/mtg";

export interface ScryfallRawImageUris {
  small?: string;
  normal?: string;
  large?: string;
  png?: string;
  art_crop?: string;
  border_crop?: string;
}

export interface ScryfallRawCardFace {
  name: string;
  mana_cost?: string;
  type_line?: string;
  oracle_text?: string;
  colors?: string[];
  power?: string;
  toughness?: string;
  loyalty?: string;
  image_uris?: ScryfallRawImageUris;
}

export interface ScryfallRawCard {
  id: string;
  oracle_id?: string;
  name: string;
  mana_cost?: string;
  cmc?: number;
  type_line?: string;
  oracle_text?: string;
  colors?: string[];
  color_identity?: string[];
  legalities?: Record<string, string>;
  set: string;
  set_name?: string;
  collector_number?: string;
  rarity?: string;
  image_uris?: ScryfallRawImageUris;
  card_faces?: ScryfallRawCardFace[];
  prices?: { usd?: string | null; eur?: string | null };
}

export interface ScryfallRawSet {
  code: string;
  name: string;
  released_at?: string;
  set_type: string;
  digital?: boolean;
  card_count?: number;
}

export interface NormalizedMtgSet {
  code: string;
  name: string;
  releasedAt: string;
  setType: string;
}

const VALID_COLORS = new Set<string>(["W", "U", "B", "R", "G"]);
const VALID_LEGALITIES = new Set<string>([
  "legal",
  "not_legal",
  "restricted",
  "banned",
]);

function normalizeColors(raw?: string[]): ManaColor[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw
        .map((c) => c.toUpperCase())
        .filter((c): c is ManaColor => VALID_COLORS.has(c))
    )
  );
}

function normalizeImageUris(
  raw?: ScryfallRawImageUris | null
): CardImageUris | null {
  if (!raw) return null;
  const fallback = raw.normal ?? raw.large ?? raw.small ?? raw.png ?? "";
  if (!fallback) return null;

  return {
    small: raw.small ?? fallback,
    normal: raw.normal ?? fallback,
    large: raw.large ?? raw.png ?? fallback,
    artCrop: raw.art_crop ?? fallback,
  };
}

function normalizeLegalities(
  raw?: Record<string, string>
): Record<string, LegalityStatus> {
  const result: Record<string, LegalityStatus> = {};
  for (const [format, status] of Object.entries(raw ?? {})) {
    result[format] = VALID_LEGALITIES.has(status)
      ? (status as LegalityStatus)
      : "not_legal";
  }
  return result;
}

function joinFaces(
  faces: CardFace[] | undefined,
  pick: (face: CardFace) => string,
  separator: string
): string {
  return (faces ?? [])
    .map((face) => pick(face).trim())
    .filter(Boolean)
    .join(separator);
}

/**
 * Konverterar ett rått Scryfall-kort till MtgCard (stödjer även dubbelsidiga `card_faces`).
 */
export function normalizeScryfallCard(raw: ScryfallRawCard): MtgCard {
  const cardFaces =
    raw.card_faces && raw.card_faces.length > 0
      ? raw.card_faces.map(
          (face): CardFace => ({
            name: face.name,
            manaCost: face.mana_cost ?? "",
            typeLine: face.type_line ?? "",
            oracleText: face.oracle_text ?? "",
            ...(face.power !== undefined ? { power: face.power } : {}),
            ...(face.toughness !== undefined
              ? { toughness: face.toughness }
              : {}),
            ...(face.loyalty !== undefined ? { loyalty: face.loyalty } : {}),
            ...(face.image_uris
              ? { imageUris: normalizeImageUris(face.image_uris) }
              : {}),
          })
        )
      : undefined;

  const imageUris =
    normalizeImageUris(raw.image_uris) ??
    cardFaces?.find((face) => face.imageUris)?.imageUris ??
    null;

  const colors = raw.colors
    ? normalizeColors(raw.colors)
    : normalizeColors(raw.card_faces?.flatMap((face) => face.colors ?? []));

  return {
    scryfallId: raw.id,
    oracleId: raw.oracle_id ?? raw.id,
    name: raw.name,
    manaCost: raw.mana_cost ?? joinFaces(cardFaces, (f) => f.manaCost, " // "),
    cmc: typeof raw.cmc === "number" && Number.isFinite(raw.cmc) ? raw.cmc : 0,
    typeLine: raw.type_line ?? joinFaces(cardFaces, (f) => f.typeLine, " // "),
    oracleText:
      raw.oracle_text ?? joinFaces(cardFaces, (f) => f.oracleText, "\n---\n"),
    colors,
    colorIdentity: normalizeColors(raw.color_identity),
    legalities: normalizeLegalities(raw.legalities),
    setCode: raw.set.toLowerCase(),
    setName: raw.set_name ?? raw.set.toUpperCase(),
    collectorNumber: raw.collector_number ?? "",
    rarity: raw.rarity ?? "common",
    imageUris,
    ...(cardFaces ? { cardFaces } : {}),
    prices: {
      usd: raw.prices?.usd ?? null,
      eur: raw.prices?.eur ?? null,
    },
  };
}
