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
  prices?: {
    usd?: string | null;
    eur?: string | null;
  };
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

const VALID_MANA_COLORS = new Set<string>(["W", "U", "B", "R", "G"]);
const VALID_LEGALITIES = new Set<LegalityStatus>([
  "legal",
  "not_legal",
  "restricted",
  "banned",
]);

function normalizeColors(rawColors?: string[]): ManaColor[] {
  if (!Array.isArray(rawColors)) {
    return [];
  }
  const unique = new Set<ManaColor>();
  for (const color of rawColors) {
    const upper = color.toUpperCase();
    if (VALID_MANA_COLORS.has(upper)) {
      unique.add(upper as ManaColor);
    }
  }
  return Array.from(unique);
}

function normalizeImageUris(
  raw?: ScryfallRawImageUris | null
): CardImageUris | null {
  if (!raw) {
    return null;
  }

  const fallback = raw.normal ?? raw.large ?? raw.small ?? raw.png ?? "";
  if (!fallback) {
    return null;
  }

  return {
    small: raw.small ?? fallback,
    normal: raw.normal ?? fallback,
    large: raw.large ?? raw.png ?? fallback,
    artCrop: raw.art_crop ?? fallback,
  };
}

function normalizeLegalities(
  rawLegalities?: Record<string, string>
): Record<string, LegalityStatus> {
  const result: Record<string, LegalityStatus> = {};
  if (!rawLegalities) {
    return result;
  }

  for (const [format, status] of Object.entries(rawLegalities)) {
    if (VALID_LEGALITIES.has(status as LegalityStatus)) {
      result[format] = status as LegalityStatus;
    } else {
      result[format] = "not_legal";
    }
  }

  return result;
}

function normalizeCardFace(rawFace: ScryfallRawCardFace): CardFace {
  return {
    name: rawFace.name,
    manaCost: rawFace.mana_cost ?? "",
    typeLine: rawFace.type_line ?? "",
    oracleText: rawFace.oracle_text ?? "",
    ...(rawFace.power !== undefined ? { power: rawFace.power } : {}),
    ...(rawFace.toughness !== undefined
      ? { toughness: rawFace.toughness }
      : {}),
    ...(rawFace.loyalty !== undefined ? { loyalty: rawFace.loyalty } : {}),
    ...(rawFace.image_uris
      ? { imageUris: normalizeImageUris(rawFace.image_uris) }
      : {}),
  };
}

/**
 * Konverterar ett rått Scryfall-kortobjekt till applikationens normaliserade MtgCard.
 * Stödjer både enkelsidiga kort och flerdelade/dubbelsidiga kort (`card_faces`).
 */
export function normalizeScryfallCard(raw: ScryfallRawCard): MtgCard {
  const cardFaces =
    Array.isArray(raw.card_faces) && raw.card_faces.length > 0
      ? raw.card_faces.map(normalizeCardFace)
      : undefined;

  const topLevelImages = normalizeImageUris(raw.image_uris);
  const firstFaceImages = cardFaces?.find((face) => face.imageUris)?.imageUris;
  const imageUris = topLevelImages ?? firstFaceImages ?? null;

  let manaCost = raw.mana_cost ?? "";
  if (!manaCost && cardFaces) {
    const faceCosts = cardFaces
      .map((face) => face.manaCost.trim())
      .filter((cost) => cost.length > 0);
    manaCost = faceCosts.join(" // ");
  }

  let oracleText = raw.oracle_text ?? "";
  if (!oracleText && cardFaces) {
    oracleText = cardFaces
      .map((face) => face.oracleText.trim())
      .filter((text) => text.length > 0)
      .join("\n---\n");
  }

  let typeLine = raw.type_line ?? "";
  if (!typeLine && cardFaces) {
    typeLine = cardFaces
      .map((face) => face.typeLine.trim())
      .filter((line) => line.length > 0)
      .join(" // ");
  }

  let colors = normalizeColors(raw.colors);
  if (colors.length === 0 && !raw.colors && Array.isArray(raw.card_faces)) {
    const faceColors = raw.card_faces.flatMap((face) => face.colors ?? []);
    colors = normalizeColors(faceColors);
  }

  return {
    scryfallId: raw.id,
    oracleId: raw.oracle_id ?? raw.id,
    name: raw.name,
    manaCost,
    cmc: typeof raw.cmc === "number" && Number.isFinite(raw.cmc) ? raw.cmc : 0,
    typeLine,
    oracleText,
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
