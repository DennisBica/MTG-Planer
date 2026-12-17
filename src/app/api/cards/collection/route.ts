import { NextResponse, type NextRequest } from "next/server";
import {
  fetchCardCollection,
  type CollectionIdentifierInput,
} from "@/lib/scryfall/client";
import { scryfallErrorResponse } from "@/lib/scryfall/route-error";

const MAX_IDENTIFIERS_PER_REQUEST = 500;

export async function POST(request: NextRequest) {
  let body: { identifiers?: unknown } | null = null;
  try {
    body = (await request.json()) as { identifiers?: unknown };
  } catch {
    return NextResponse.json(
      { error: "Ogiltig JSON i förfrågan." },
      { status: 400 }
    );
  }

  const identifiers = body?.identifiers;
  if (!Array.isArray(identifiers)) {
    return NextResponse.json(
      { error: "Fältet 'identifiers' måste vara en lista." },
      { status: 400 }
    );
  }

  if (identifiers.length > MAX_IDENTIFIERS_PER_REQUEST) {
    return NextResponse.json(
      {
        error: `Max ${MAX_IDENTIFIERS_PER_REQUEST} kort per importförfrågan.`,
      },
      { status: 400 }
    );
  }

  try {
    const result = await fetchCardCollection(
      identifiers as CollectionIdentifierInput[]
    );
    return NextResponse.json(result);
  } catch (error) {
    return scryfallErrorResponse(
      error,
      "Kunde inte hämta kort från Scryfall API."
    );
  }
}
