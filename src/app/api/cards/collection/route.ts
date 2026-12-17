import { NextResponse, type NextRequest } from "next/server";
import {
  fetchCardCollection,
  ScryfallApiError,
  type CollectionIdentifierInput,
} from "@/lib/scryfall/client";

const MAX_IDENTIFIERS_PER_REQUEST = 500;

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Ogiltig JSON i förfrågan." },
      { status: 400 }
    );
  }

  const identifiers = (body as { identifiers?: unknown } | null)?.identifiers;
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
    return NextResponse.json(result, { status: 200 });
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
      { error: "Kunde inte hämta kort från Scryfall API." },
      { status: 502 }
    );
  }
}
