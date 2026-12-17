import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DECKS_STORAGE_KEY,
  LocalStorageDeckRepository,
} from "@/lib/storage/deck-repository";
import {
  DECK_SCHEMA_VERSION,
  type DeckCard,
  type MtgCard,
} from "@/types/mtg";

function createSampleCard(overrides: Partial<MtgCard> = {}): MtgCard {
  return {
    scryfallId: "sol-ring-cmm-396",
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
    prices: {
      usd: "1.50",
      eur: "1.20",
    },
    ...overrides,
  };
}

function createSampleDeckCard(overrides: Partial<DeckCard> = {}): DeckCard {
  const card = overrides.card ?? createSampleCard();
  return {
    scryfallId: card.scryfallId,
    card,
    quantity: 1,
    board: "main",
    customCategory: "Ramp",
    ...overrides,
  };
}

describe("LocalStorageDeckRepository", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("skapar, hämtar och sparar ett deck med schemaVersion 1", () => {
    const repo = new LocalStorageDeckRepository();

    const created = repo.createDeck({
      name: "  Atraxa Superfriends  ",
      description: "  Kontroll och planeswalkers  ",
      format: "commander",
    });

    expect(created.id).toBeTruthy();
    expect(created.name).toBe("Atraxa Superfriends");
    expect(created.description).toBe("Kontroll och planeswalkers");
    expect(created.format).toBe("commander");
    expect(created.cards).toEqual([]);
    expect(created.schemaVersion).toBe(DECK_SCHEMA_VERSION);

    const fetched = repo.getDeck(created.id);
    expect(fetched).toEqual(created);
    expect(repo.getDeck("finns-inte")).toBeNull();
  });

  it("kastar fel om decknamnet är tomt vid skapande eller uppdatering", () => {
    const repo = new LocalStorageDeckRepository();

    expect(() =>
      repo.createDeck({ name: "   ", format: "standard" })
    ).toThrow(/tomt/i);

    const created = repo.createDeck({ name: "Mono Red", format: "standard" });
    expect(() => repo.updateDeck(created.id, { name: "   " })).toThrow(
      /tomt/i
    );
  });

  it("listar decks sorterade med senast uppdaterade först", () => {
    vi.useFakeTimers();
    const repo = new LocalStorageDeckRepository();

    vi.setSystemTime(new Date("2026-12-01T10:00:00.000Z"));
    const first = repo.createDeck({ name: "Första", format: "standard" });

    vi.setSystemTime(new Date("2026-12-01T11:00:00.000Z"));
    const second = repo.createDeck({ name: "Andra", format: "modern" });

    vi.setSystemTime(new Date("2026-12-01T12:00:00.000Z"));
    const third = repo.createDeck({ name: "Tredje", format: "commander" });

    expect(repo.listDecks().map((d) => d.id)).toEqual([
      third.id,
      second.id,
      first.id,
    ]);

    // Uppdatera "Första" så det hamnar överst
    vi.setSystemTime(new Date("2026-12-01T13:00:00.000Z"));
    repo.updateDeck(first.id, { description: "Uppdaterad" });

    expect(repo.listDecks().map((d) => d.id)).toEqual([
      first.id,
      third.id,
      second.id,
    ]);
  });

  it("uppdaterar metadata och kort samt returnerar null om id saknas", () => {
    vi.useFakeTimers();
    const repo = new LocalStorageDeckRepository();

    vi.setSystemTime(new Date("2026-12-01T10:00:00.000Z"));
    const created = repo.createDeck({ name: "Burn", format: "modern" });

    vi.setSystemTime(new Date("2026-12-01T10:05:00.000Z"));
    const solRing = createSampleDeckCard();
    const updated = repo.updateDeck(created.id, {
      name: "Boros Burn",
      format: "pioneer",
      description: "Snabb aggro",
      cards: [solRing],
    });

    expect(updated).not.toBeNull();
    expect(updated?.name).toBe("Boros Burn");
    expect(updated?.format).toBe("pioneer");
    expect(updated?.description).toBe("Snabb aggro");
    expect(updated?.cards).toHaveLength(1);
    expect(updated?.updatedAt).toBe("2026-12-01T10:05:00.000Z");

    expect(repo.updateDeck("saknas", { name: "Test" })).toBeNull();
  });

  it("duplicerar ett deck med nytt id, '(Kopia)' i namnet och djupkopierade kort utan att mutera originalet", () => {
    const repo = new LocalStorageDeckRepository();
    const original = repo.createDeck({
      name: "Eldrazi Ramp",
      description: "Stora spelare",
      format: "commander",
    });

    const initialCard = createSampleDeckCard({
      quantity: 1,
      board: "main",
      customCategory: "Ramp",
      card: createSampleCard({ colors: ["G"], colorIdentity: ["G"] }),
    });
    repo.updateDeck(original.id, { cards: [initialCard] });

    const copy = repo.duplicateDeck(original.id);
    expect(copy).not.toBeNull();
    expect(copy?.id).not.toBe(original.id);
    expect(copy?.name).toBe("Eldrazi Ramp (Kopia)");
    expect(copy?.format).toBe("commander");
    expect(copy?.cards).toHaveLength(1);

    // Mutera kopian i minnet och spara uppdatering i lagringen
    copy!.cards[0].quantity = 4;
    copy!.cards[0].customCategory = "Wincon";
    copy!.cards[0].card.colors.push("R");
    repo.updateDeck(copy!.id, { cards: copy!.cards });

    // Originalet ska vara helt oförändrat
    const originalAfter = repo.getDeck(original.id);
    expect(originalAfter?.name).toBe("Eldrazi Ramp");
    expect(originalAfter?.cards[0].quantity).toBe(1);
    expect(originalAfter?.cards[0].customCategory).toBe("Ramp");
    expect(originalAfter?.cards[0].card.colors).toEqual(["G"]);

    expect(repo.duplicateDeck("finns-inte")).toBeNull();
  });

  it("tar bort ett deck och returnerar korrekt boolean", () => {
    const repo = new LocalStorageDeckRepository();
    const deck = repo.createDeck({ name: "Temp Deck", format: "casual" });

    expect(repo.deleteDeck(deck.id)).toBe(true);
    expect(repo.getDeck(deck.id)).toBeNull();
    expect(repo.listDecks()).toEqual([]);
    expect(repo.deleteDeck(deck.id)).toBe(false);
  });

  it("hanterar korrupt JSON och ogiltiga poster i localStorage utan att krascha", () => {
    const repo = new LocalStorageDeckRepository();

    window.localStorage.setItem(DECKS_STORAGE_KEY, "{korrupt json");
    expect(repo.listDecks()).toEqual([]);
    expect(repo.getDeck("any")).toBeNull();

    window.localStorage.setItem(
      DECKS_STORAGE_KEY,
      JSON.stringify({ notAnArray: true })
    );
    expect(repo.listDecks()).toEqual([]);

    const validDeck = {
      id: "valid-1",
      name: "Giltigt Deck",
      description: "",
      format: "standard",
      cards: [],
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-01T10:00:00.000Z",
      schemaVersion: 1,
    };
    window.localStorage.setItem(
      DECKS_STORAGE_KEY,
      JSON.stringify([validDeck, { id: "bad", format: "okänt" }, null])
    );

    expect(repo.listDecks()).toEqual([validDeck]);
  });

  it("hanterar SSR-miljö (window === undefined) säkert utan att kasta fel", () => {
    vi.stubGlobal("window", undefined);
    const repo = new LocalStorageDeckRepository();

    expect(repo.listDecks()).toEqual([]);
    expect(repo.getDeck("id-1")).toBeNull();
    expect(repo.duplicateDeck("id-1")).toBeNull();
    expect(repo.deleteDeck("id-1")).toBe(false);
    expect(repo.updateDeck("id-1", { name: "Nytt" })).toBeNull();

    // createDeck returnerar objektet säkert utan att krascha på servern
    const created = repo.createDeck({ name: "SSR Deck", format: "casual" });
    expect(created.name).toBe("SSR Deck");
  });
});
