import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CardDetailModal } from "@/components/cards/CardDetailModal";
import { CardSearchPanel } from "@/components/cards/CardSearchPanel";
import type { MtgCard } from "@/types/mtg";

const SAMPLE_SOL_RING: MtgCard = {
  scryfallId: "sol-ring-1",
  oracleId: "oracle-sol-ring",
  name: "Sol Ring",
  manaCost: "{1}",
  cmc: 1,
  typeLine: "Artifact",
  oracleText: "{T}: Add {C}{C}.",
  colors: [],
  colorIdentity: [],
  legalities: {
    commander: "legal",
    standard: "not_legal",
    modern: "not_legal",
    pioneer: "not_legal",
    pauper: "not_legal",
    legacy: "banned",
    vintage: "restricted",
  },
  setCode: "cmm",
  setName: "Commander Masters",
  collectorNumber: "396",
  rarity: "uncommon",
  imageUris: {
    small: "https://cards.scryfall.io/small/front/sol-ring.jpg",
    normal: "https://cards.scryfall.io/normal/front/sol-ring.jpg",
    large: "https://cards.scryfall.io/large/front/sol-ring.jpg",
    artCrop: "https://cards.scryfall.io/art_crop/front/sol-ring.jpg",
  },
};

const SAMPLE_DFC: MtgCard = {
  scryfallId: "fable-1",
  oracleId: "oracle-fable",
  name: "Fable of the Mirror-Breaker // Reflection of Kiki-Jiki",
  manaCost: "{2}{R}",
  cmc: 3,
  typeLine: "Enchantment — Saga // Enchantment Creature — Goblin Shaman",
  oracleText:
    "I — Create a 2/2 red Goblin Shaman creature token.\n---\n{1}, {T}: Create a token that's a copy.",
  colors: ["R"],
  colorIdentity: ["R"],
  legalities: {
    commander: "legal",
    standard: "banned",
    pioneer: "legal",
    modern: "legal",
    pauper: "not_legal",
    legacy: "legal",
    vintage: "legal",
  },
  setCode: "neo",
  setName: "Kamigawa: Neon Dynasty",
  collectorNumber: "141",
  rarity: "rare",
  imageUris: {
    small: "https://cards.scryfall.io/small/front/fable.jpg",
    normal: "https://cards.scryfall.io/normal/front/fable.jpg",
    large: "https://cards.scryfall.io/large/front/fable.jpg",
    artCrop: "https://cards.scryfall.io/art_crop/front/fable.jpg",
  },
  cardFaces: [
    {
      name: "Fable of the Mirror-Breaker",
      manaCost: "{2}{R}",
      typeLine: "Enchantment — Saga",
      oracleText: "I — Create a 2/2 red Goblin Shaman creature token.",
      imageUris: {
        small: "https://cards.scryfall.io/small/front/fable.jpg",
        normal: "https://cards.scryfall.io/normal/front/fable.jpg",
        large: "https://cards.scryfall.io/large/front/fable.jpg",
        artCrop: "https://cards.scryfall.io/art_crop/front/fable.jpg",
      },
    },
    {
      name: "Reflection of Kiki-Jiki",
      manaCost: "",
      typeLine: "Enchantment Creature — Goblin Shaman",
      oracleText: "{1}, {T}: Create a token that's a copy.",
      power: "2",
      toughness: "2",
      imageUris: {
        small: "https://cards.scryfall.io/small/back/fable.jpg",
        normal: "https://cards.scryfall.io/normal/back/fable.jpg",
        large: "https://cards.scryfall.io/large/back/fable.jpg",
        artCrop: "https://cards.scryfall.io/art_crop/back/fable.jpg",
      },
    },
  ],
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("CardSearchPanel", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("debouncar sökningen, skickar valda filter till /api/cards/search och stödjer onAddCard", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input) => {
        const url = String(input);
        if (url.startsWith("/api/sets")) {
          return jsonResponse({
            sets: [
              {
                code: "cmm",
                name: "Commander Masters",
                releasedAt: "2023-08-04",
                setType: "masters",
              },
            ],
          });
        }
        return jsonResponse({
          cards: [SAMPLE_SOL_RING],
          totalCards: 1,
          hasMore: false,
          page: 1,
          query: "Sol Ring id:r f:commander",
        });
      });

    const onAddCard = vi.fn();
    render(<CardSearchPanel onAddCard={onAddCard} />);

    const searchInput = screen.getByLabelText("Sök Magic-kort");
    fireEvent.change(searchInput, { target: { value: "Sol Ring" } });

    // Ska inte anropa /api/cards/search innan debounce-tiden löpt ut
    const searchCallsBeforeDebounce = fetchMock.mock.calls.filter(([url]) =>
      String(url).startsWith("/api/cards/search")
    );
    expect(searchCallsBeforeDebounce).toHaveLength(0);

    // Välj röd färg i Color Identity-läge och format Commander
    fireEvent.click(screen.getByRole("button", { name: "Color Identity" }));
    fireEvent.click(screen.getByRole("button", { name: "R" }));
    fireEvent.change(screen.getByLabelText("Format-legalitet"), {
      target: { value: "commander" },
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(350);
    });

    const searchCalls = fetchMock.mock.calls.filter(([url]) =>
      String(url).startsWith("/api/cards/search")
    );
    expect(searchCalls).toHaveLength(1);
    const requestedUrl = String(searchCalls[0][0]);
    expect(requestedUrl).toContain("q=Sol+Ring");
    expect(requestedUrl).toContain("colors=R");
    expect(requestedUrl).toContain("colorMode=identity");
    expect(requestedUrl).toContain("format=commander");

    expect(screen.getByText("Sol Ring")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Lägg till" }));
    expect(onAddCard).toHaveBeenCalledTimes(1);
    expect(onAddCard).toHaveBeenCalledWith(SAMPLE_SOL_RING);
  });

  it("visar tydligt tom-tillstånd och kan rensa filter", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      if (String(input).startsWith("/api/sets")) {
        return jsonResponse({ sets: [] });
      }
      return jsonResponse({
        cards: [],
        totalCards: 0,
        hasMore: false,
        page: 1,
        query: "finns-inte",
      });
    });

    render(<CardSearchPanel />);

    fireEvent.change(screen.getByLabelText("Sök Magic-kort"), {
      target: { value: "finns-inte" },
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(350);
    });

    expect(
      screen.getByText("Inga kort matchade dina filter")
    ).toBeInTheDocument();

    const resetButtons = screen.getAllByRole("button", {
      name: "Rensa filter",
    });
    fireEvent.click(resetButtons[0]);

    expect(screen.getByLabelText("Sök Magic-kort")).toHaveValue("");
    expect(
      screen.queryByText("Inga kort matchade dina filter")
    ).not.toBeInTheDocument();
  });
});

describe("CardDetailModal", () => {
  it("visar detaljer, legalitet och kan vända ett dubbelsidigt kort mellan fram- och baksida", () => {
    const onClose = vi.fn();
    render(<CardDetailModal card={SAMPLE_DFC} onClose={onClose} />);

    // Framsidan ska visas först
    expect(
      screen.getByRole("heading", { name: "Fable of the Mirror-Breaker" })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Goblin Shaman creature token/i)
    ).toBeInTheDocument();
    expect(screen.getByText("Banned")).toBeInTheDocument();

    // Klicka på "Vänd kort" -> baksidan visas med bild och 2/2
    fireEvent.click(screen.getByRole("button", { name: /Vänd kort/i }));

    expect(
      screen.getByRole("heading", { name: "Reflection of Kiki-Jiki" })
    ).toBeInTheDocument();
    expect(screen.getByText(/Create a token that's a copy/i)).toBeInTheDocument();
    expect(screen.getByText("2/2")).toBeInTheDocument();

    // Escape ska stänga modalen
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
