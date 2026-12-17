import { NextResponse } from "next/server";
import { fetchPlayableSets } from "@/lib/scryfall/client";
import { scryfallErrorResponse } from "@/lib/scryfall/route-error";

export async function GET() {
  try {
    const sets = await fetchPlayableSets();
    return NextResponse.json(
      { sets },
      {
        headers: {
          "Cache-Control":
            "public, s-maxage=21600, stale-while-revalidate=86400",
        },
      }
    );
  } catch (error) {
    return scryfallErrorResponse(
      error,
      "Kunde inte hämta sets från Scryfall API.",
      false
    );
  }
}
