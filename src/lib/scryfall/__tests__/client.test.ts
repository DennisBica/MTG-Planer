import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearScryfallCache,
  fetchCardCollection,
  fetchPlayableSets,
  SCRYFALL_COLLECTION_BATCH_SIZE,
  SCRYFALL_HEADERS,
  ScryfallApiError,
  searchScryfallCards,
} from "@/lib/scryfall/client";
import type { ScryfallRawCard } from "@/lib/scryfall/normalizer";

function createRawCard(id: string, name: string): ScryfallRawCard {
  return {
    id,
    oracle_id: `oracle-${id}`,
    name,
    mana_cost: "{1}",
    cmc: 1,
    type_line: "Artifact",
    oracle_text: "{T}: Add {C}{C}.",
    colors: [],
    color_identity: [],
    legalities: { commander: "legal" },
    set: "cmm",
    set_name: "Commander Masters",
    collector_number: "396",
    rarity: "uncommon",
    image_uris: {
      small: `https://cards.scryfall.io/small/${id}.jpg`,
      normal: `https://cards.scryfall.io/normal/${id}.jpg`,
      large: `https://cards.scryfall.io/large/${id}.jpg`,
      art_crop: `https://cards.scryfall.io/art_crop/${id}.jpg`,
    },
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("Scryfall server client", () => {
  beforeEach(() => {
    clearScryfallCache();
  });

  it("skickar obligatoriska User-Agent- och Accept-headers och cachar sökresultat", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({
        data: [createRawCard("sol-1", "Sol Ring")],
        total_cards: 1,
        has_more: false,
      })
    );

    const first = await searchScryfallCards("Sol Ring", 1, {
      fetchImpl: fetchMock,
      minDelayMs: 0,
    });
    const second = await searchScryfallCards("sol ring", 1, {
      fetchImpl: fetchMock,
      minDelayMs: 0,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0];
    const headers = init?.headers as Record<string, string>;
    expect(headers["User-Agent"]).toBe(SCRYFALL_HEADERS["User-Agent"]);
    expect(headers["Accept"]).toBe("application/json");

    expect(first.cards).toHaveLength(1);
    expect(first.cards[0].name).toBe("Sol Ring");
    expect(second).toEqual(first);
  });

  it("tolkar Scryfalls 404 (not_found) som tomt sökresultat istället för fel", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse(
        {
          object: "error",
          code: "not_found",
          status: 404,
          details: "Your query didn't match any cards.",
        },
        404
      )
    );

    const result = await searchScryfallCards("xyzzy-finns-inte", 1, {
      fetchImpl: fetchMock,
      minDelayMs: 0,
    });

    expect(result).toEqual({
      cards: [],
      totalCards: 0,
      hasMore: false,
      page: 1,
    });
  });

  it("kastar ScryfallApiError vid server- eller rate-limit-fel", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse(
        {
          object: "error",
          code: "too_many_requests",
          details: "Rate limit exceeded",
        },
        429
      )
    );

    await expect(
      searchScryfallCards("bolt", 1, {
        fetchImpl: fetchMock,
        minDelayMs: 0,
      })
    ).rejects.toMatchObject({
      name: "ScryfallApiError",
      status: 429,
      details: "Rate limit exceeded",
    } satisfies Partial<ScryfallApiError>);
  });

  it("delar upp /cards/collection i batchar om max 75 kort och samlar found + notFound", async () => {
    const totalRequested = 160; // 75 + 75 + 10 = 3 batchar
    const inputs = Array.from(
      { length: totalRequested },
      (_, idx) => `Card ${idx + 1}`
    );

    const batchSizes: number[] = [];
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async (_, init) => {
      const parsed = JSON.parse(String(init?.body)) as {
        identifiers: Array<{ name: string }>;
      };
      batchSizes.push(parsed.identifiers.length);

      const isLastBatch = parsed.identifiers.length === 10;
      const matched = isLastBatch
        ? parsed.identifiers.slice(0, 9)
        : parsed.identifiers;
      const missing = isLastBatch ? parsed.identifiers.slice(9) : [];

      return jsonResponse({
        data: matched.map((item, idx) =>
          createRawCard(`id-${batchSizes.length}-${idx}`, item.name)
        ),
        not_found: missing,
      });
    });

    const result = await fetchCardCollection(inputs, {
      fetchImpl: fetchMock,
      minDelayMs: 0,
    });

    expect(SCRYFALL_COLLECTION_BATCH_SIZE).toBe(75);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(batchSizes).toEqual([75, 75, 10]);
    expect(result.found).toHaveLength(159);
    expect(result.notFound).toEqual(["Card 160"]);
  });

  it("hämtar, filtrerar, sorterar och cachar spelbara sets", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({
        data: [
          {
            code: "tneo",
            name: "Neon Dynasty Tokens",
            released_at: "2022-02-18",
            set_type: "token",
            card_count: 19,
          },
          {
            code: "neo",
            name: "Kamigawa: Neon Dynasty",
            released_at: "2022-02-18",
            set_type: "expansion",
            card_count: 512,
          },
          {
            code: "fdn",
            name: "Foundations",
            released_at: "2024-11-15",
            set_type: "core",
            card_count: 730,
          },
          {
            code: "empty",
            name: "Empty Set",
            released_at: "2025-01-01",
            set_type: "expansion",
            card_count: 0,
          },
        ],
      })
    );

    const first = await fetchPlayableSets({
      fetchImpl: fetchMock,
      minDelayMs: 0,
    });
    const second = await fetchPlayableSets({
      fetchImpl: fetchMock,
      minDelayMs: 0,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(first.map((s) => s.code)).toEqual(["fdn", "neo"]);
    expect(second).toEqual(first);
  });
});
