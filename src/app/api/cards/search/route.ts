import { NextResponse, type NextRequest } from "next/server";
import { searchScryfallCards } from "@/lib/scryfall/client";
import {
  buildScryfallQuery,
  type ColorFilterMode,
  type ColorFilterValue,
} from "@/lib/scryfall/query-builder";
import { scryfallErrorResponse } from "@/lib/scryfall/route-error";
import { DECK_FORMATS, type DeckFormat } from "@/types/mtg";

const VALID_FORMATS = new Set<string>(DECK_FORMATS);

function parseNonNegativeNumber(raw: string | null): number | undefined {
  if (!raw?.trim()) return undefined;
  const num = Number(raw);
  return Number.isFinite(num) && num >= 0 ? num : undefined;
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const rawFormat = params.get("format")?.trim().toLowerCase() ?? "";
  const colors = params
    .get("colors")
    ?.split(",")
    .map((c) => c.trim().toUpperCase())
    .filter(Boolean) as ColorFilterValue[] | undefined;

  const builtQuery = buildScryfallQuery({
    query: params.get("q") ?? undefined,
    colors,
    colorMode: (params.get("colorMode") === "identity"
      ? "identity"
      : "color") as ColorFilterMode,
    cmcMin: parseNonNegativeNumber(params.get("cmcMin")),
    cmcMax: parseNonNegativeNumber(params.get("cmcMax")),
    cmcExact: parseNonNegativeNumber(params.get("cmcExact")),
    cardType: params.get("type") ?? undefined,
    oracleText: params.get("oracle") ?? undefined,
    setCode: params.get("set") ?? undefined,
    format: VALID_FORMATS.has(rawFormat)
      ? (rawFormat as DeckFormat)
      : undefined,
  });

  if (!builtQuery) {
    return NextResponse.json(
      { error: "Ange minst ett sökord eller filter." },
      { status: 400 }
    );
  }

  const rawPage = Number(params.get("page") ?? "1");
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;

  try {
    const result = await searchScryfallCards(builtQuery, page);
    return NextResponse.json(
      { ...result, query: builtQuery },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  } catch (error) {
    return scryfallErrorResponse(
      error,
      "Kunde inte nå Scryfall API just nu. Försök igen."
    );
  }
}
