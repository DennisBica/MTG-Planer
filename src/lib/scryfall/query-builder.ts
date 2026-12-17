import type { DeckFormat, ManaColor } from "@/types/mtg";

export type ColorFilterValue = ManaColor | "C";
export type ColorFilterMode = "color" | "identity";

export interface CardSearchFilters {
  query?: string;
  colors?: ColorFilterValue[];
  colorMode?: ColorFilterMode;
  cmcMin?: number;
  cmcMax?: number;
  cmcExact?: number;
  cardType?: string;
  oracleText?: string;
  setCode?: string;
  format?: DeckFormat | "";
}

const VALID_COLOR_FILTERS = new Set<ColorFilterValue>([
  "W",
  "U",
  "B",
  "R",
  "G",
  "C",
]);

function escapeQuotedValue(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function formatTokenValue(value: string): string {
  const trimmed = value.trim();
  if (/\s/.test(trimmed)) {
    return `"${escapeQuotedValue(trimmed)}"`;
  }
  return trimmed;
}

/**
 * Konverterar strukturerade sökfilter till giltig Scryfall-söksyntax.
 * Referens: https://scryfall.com/docs/syntax
 */
export function buildScryfallQuery(filters: CardSearchFilters): string {
  const parts: string[] = [];

  const query = filters.query?.trim();
  if (query) {
    parts.push(query);
  }

  if (filters.colors && filters.colors.length > 0) {
    const normalizedColors = Array.from(
      new Set(
        filters.colors
          .map((c) => c.toUpperCase() as ColorFilterValue)
          .filter((c) => VALID_COLOR_FILTERS.has(c))
      )
    );

    if (normalizedColors.length > 0) {
      const prefix = filters.colorMode === "identity" ? "id" : "c";
      const hasColorless = normalizedColors.includes("C");
      const colored = normalizedColors.filter((c) => c !== "C");

      if (hasColorless && colored.length === 0) {
        parts.push(`${prefix}:c`);
      } else if (colored.length > 0) {
        // I Scryfall matchar `id:wu` även färglösa kort automatiskt, medan `c:wu`
        // kräver färgerna. Om både C och färger anges i color-läge kombinerar vi
        // dem som en OR-grupp så användaren får både valda färger och färglösa kort.
        const colorCode = colored.join("").toLowerCase();
        if (hasColorless && prefix === "c") {
          parts.push(`(c:${colorCode} or c:c)`);
        } else {
          parts.push(`${prefix}:${colorCode}`);
        }
      }
    }
  }

  if (
    typeof filters.cmcExact === "number" &&
    Number.isFinite(filters.cmcExact) &&
    filters.cmcExact >= 0
  ) {
    parts.push(`mv=${filters.cmcExact}`);
  } else {
    if (
      typeof filters.cmcMin === "number" &&
      Number.isFinite(filters.cmcMin) &&
      filters.cmcMin >= 0
    ) {
      parts.push(`mv>=${filters.cmcMin}`);
    }
    if (
      typeof filters.cmcMax === "number" &&
      Number.isFinite(filters.cmcMax) &&
      filters.cmcMax >= 0
    ) {
      parts.push(`mv<=${filters.cmcMax}`);
    }
  }

  const cardType = filters.cardType?.trim();
  if (cardType) {
    parts.push(`t:${formatTokenValue(cardType)}`);
  }

  const oracleText = filters.oracleText?.trim();
  if (oracleText) {
    parts.push(`o:"${escapeQuotedValue(oracleText)}"`);
  }

  const setCode = filters.setCode?.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
  if (setCode) {
    parts.push(`e:${setCode}`);
  }

  const format = filters.format?.trim().toLowerCase();
  if (format && format !== "casual") {
    parts.push(`f:${format}`);
  }

  return parts.join(" ");
}
