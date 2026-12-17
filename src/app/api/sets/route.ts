import { NextResponse } from "next/server";
import { fetchPlayableSets, ScryfallApiError } from "@/lib/scryfall/client";

export async function GET() {
  try {
    const sets = await fetchPlayableSets();
    return NextResponse.json(
      { sets },
      {
        status: 200,
        headers: {
          "Cache-Control":
            "public, s-maxage=21600, stale-while-revalidate=86400",
        },
      }
    );
  } catch (error) {
    if (error instanceof ScryfallApiError) {
      return NextResponse.json(
        { error: error.details ?? error.message },
        { status: 502 }
      );
    }

    return NextResponse.json(
      { error: "Kunde inte hämta sets från Scryfall API." },
      { status: 502 }
    );
  }
}
