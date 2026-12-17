import { NextResponse, type NextRequest } from "next/server";
import {
  ScryfallApiError,
  searchScryfallCards,
} from "@/lib/scryfall/client";
import {
  buildScryfallQuery,
  type CardSearchFilters,
  type ColorFilterMode,
  type ColorFilterValue,
} from "@/lib/scryfall/query-builder";
import { DECK_FORMATS, type DeckFormat } from "@/types/mtg";

const VALID_FORMATS = new Set<string>(DECK_FORMATS);

function parseOptionalNumber(raw: string | null): number | undefined {
  if (raw === null || raw.trim() === "") {
    return undefined;
  }
  const num = Number(raw);
  return Number.isFinite(num) && num >= 0 ? num : undefined;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const rawColors = searchParams.get("colors");
  const colors = rawColors
    ? (rawColors
        .split(",")
        .map((c) => c.trim().toUpperCase())
        .filter(Boolean) as ColorFilterValue[])
    : undefined;

  const rawColorMode = searchParams.get("colorMode");
  const colorMode: ColorFilterMode =
    rawColorMode === "identity" ? "identity" : "color";

  const rawFormat = searchParams.get("format")?.trim().toLowerCase() ?? "";
  const format = VALID_FORMATS.has(rawFormat)
    ? (rawFormat as DeckFormat)
    : undefined;

  const filters: CardSearchFilters = {
    query: searchParams.get("q") ?? undefined,
    colors,
    colorMode,
    cmcMin: parseOptionalNumber(searchParams.get("cmcMin")),
    cmcMax: parseOptionalNumber(searchParams.get("cmcMax")),
    cmcExact: parseOptionalNumber(searchParams.get("cmcExact")),
    cardType: searchParams.get("type") ?? undefined,
    oracleText: searchParams.get("oracle") ?? undefined,
    setCode: searchParams.get("set") ?? undefined,
    format,
  };

  const builtQuery = buildScryfallQuery(filters);
  if (!builtQuery) {
    return NextResponse.json(
      { error: "Ange minst ett sökord eller filter." },
      { status: 400 }
    );
  }

  const rawPage = Number(searchParams.get("page") ?? "1");
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;

  try {
    const result = await searchScryfallCards(builtQuery, page);
    return NextResponse.json(
      { ...result, query: builtQuery },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  } catch (error) {
    if (error instanceof ScryfallApiError) {
      const status =
        error.status >= 400 && error.status < 500 ? error.status : 502;
      return NextResponse.json(
        { error: error.details ?? error.message },
        { status }
      );
    }

    return NextResponse.json(
      { error: "Kunde inte nå Scryfall API just nu. Försök igen." },
      { status: 502 }
    );
  }
}
