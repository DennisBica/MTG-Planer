import { NextResponse } from "next/server";
import { ScryfallApiError } from "@/lib/scryfall/client";

export function scryfallErrorResponse(
  error: unknown,
  fallbackMessage: string,
  forwardClientStatus = true
) {
  if (error instanceof ScryfallApiError) {
    const status =
      forwardClientStatus && error.status >= 400 && error.status < 500
        ? error.status
        : 502;
    return NextResponse.json(
      { error: error.details ?? error.message },
      { status }
    );
  }

  return NextResponse.json({ error: fallbackMessage }, { status: 502 });
}
