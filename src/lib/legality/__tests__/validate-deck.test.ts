import { describe, expect, it } from "vitest";
import {
  getCardCopyLimit,
  getLegalFormatsOverview,
  validateDeck,
} from "@/lib/legality/validate-deck";
import {
  DECK_SCHEMA_VERSION,
  type Deck,
  type DeckCard,
  type DeckFormat,
  type MtgCard,
} from "@/types/mtg";

function makeCard(overrides: Partial<MtgCard> = {}): MtgCard {
  return {
    scryfallId: overrides.name ?? "card-1",
    oracleId: `oracle-${overrides.name ?? "card-1"}`,
    name: "Test Card",
    manaCost: "{1}{W}",
    cmc: 2,
    typeLine: "Creature — Soldier",
    oracleText: "",
    colors: ["W"],
    colorIdentity: ["W"],
    legalities: {
      commander: "legal",
      standard: "legal",
      modern: "legal",
      pioneer: "legal",
      pauper: "legal",
      legacy: "legal",
      vintage: "legal",
    },
    setCode: "fdn",
    setName: "Foundations",
    collectorNumber: "1",
    rarity: "common",
    imageUris: null,
    ...overrides,
  };
}

function makeBasicPlains(): MtgCard {
  return makeCard({
    scryfallId: "plains",
    name: "Plains",
    manaCost: "",
    cmc: 0,
    typeLine: "Basic Land — Plains",
    colors: [],
    colorIdentity: ["W"],
  });
}

function makeDeck(format: DeckFormat, cards: DeckCard[]): Deck {
  return {
    id: "deck-1",
    name: "Test Deck",
    description: "",
    format,
    cards,
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
    schemaVersion: DECK_SCHEMA_VERSION,
  };
}

describe("validateDeck – 60-kortsformat & kopiegränser", () => {
  it("godkänner ett giltigt 60-korts Standard-deck med 15-korts sideboard och hittar övriga legala format", () => {
    const plains = makeBasicPlains();
    const soldier = makeCard({ name: "Savannah Lions" });
    const deck = makeDeck("standard", [
      { scryfallId: "plains", card: plains, quantity: 56, board: "main" },
      { scryfallId: "lions", card: soldier, quantity: 4, board: "main" },
      {
        scryfallId: "sb-card",
        card: makeCard({ name: "Disenchant", typeLine: "Instant" }),
        quantity: 4,
        board: "side",
      },
      { scryfallId: "sb-plains", card: plains, quantity: 11, board: "side" },
    ]);

    const result = validateDeck(deck);
    expect(result.isLegal).toBe(true);
    expect(result.issues).toHaveLength(0);

    const legalFormats = getLegalFormatsOverview(deck);
    expect(legalFormats).toContain("standard");
    expect(legalFormats).toContain("modern");
    expect(legalFormats).toContain("pioneer");
    expect(legalFormats).not.toContain("commander");
  });

  it("flaggar för litet mainboard (59), för stort sideboard (16), fel kopieantal (5) och Commander-zon i Standard", () => {
    const plains = makeBasicPlains();
    const bolt = makeCard({ name: "Lightning Bolt" });

    const deck = makeDeck("standard", [
      { scryfallId: "plains", card: plains, quantity: 55, board: "main" },
      { scryfallId: "bolt", card: bolt, quantity: 4, board: "main" },
      { scryfallId: "bolt-sb", card: bolt, quantity: 1, board: "side" },
      { scryfallId: "plains-sb", card: plains, quantity: 15, board: "side" },
      {
        scryfallId: "cmd",
        card: makeCard({ name: "Commander Extra" }),
        quantity: 1,
        board: "commander",
      },
    ]);

    const codes = validateDeck(deck).issues.map((i) => i.code);
    expect(codes).toContain("MIN_DECK_SIZE");
    expect(codes).toContain("MAX_SIDEBOARD_SIZE");
    expect(codes).toContain("COPY_LIMIT_EXCEEDED");
    expect(codes).toContain("COMMANDER_NOT_ALLOWED");
  });

  it("hanterar bannlysta kort, ej legala kort och Vintage restricted (1 ok, 2 fel)", () => {
    const plains = makeBasicPlains();
    const blackLotus = makeCard({
      name: "Black Lotus",
      legalities: {
        vintage: "restricted",
        legacy: "banned",
        standard: "not_legal",
      },
    });

    const vintageOk = makeDeck("vintage", [
      { scryfallId: "plains", card: plains, quantity: 59, board: "main" },
      { scryfallId: "lotus", card: blackLotus, quantity: 1, board: "main" },
    ]);
    expect(validateDeck(vintageOk).isLegal).toBe(true);

    const vintageTooMany = makeDeck("vintage", [
      { scryfallId: "plains", card: plains, quantity: 58, board: "main" },
      { scryfallId: "lotus", card: blackLotus, quantity: 2, board: "main" },
    ]);
    expect(validateDeck(vintageTooMany).issues.map((i) => i.code)).toContain(
      "CARD_RESTRICTED_LIMIT"
    );

    const legacyBanned = makeDeck("legacy", [
      { scryfallId: "plains", card: plains, quantity: 59, board: "main" },
      { scryfallId: "lotus", card: blackLotus, quantity: 1, board: "main" },
    ]);
    expect(validateDeck(legacyBanned).issues.map((i) => i.code)).toContain(
      "CARD_BANNED"
    );

    const standardNotLegal = makeDeck("standard", [
      { scryfallId: "plains", card: plains, quantity: 59, board: "main" },
      { scryfallId: "lotus", card: blackLotus, quantity: 1, board: "main" },
    ]);
    expect(validateDeck(standardNotLegal).issues.map((i) => i.code)).toContain(
      "CARD_NOT_LEGAL"
    );
  });

  it("respekterar undantag för Basic Lands, Wastes, Relentless Rats, Seven Dwarves och Nazgûl", () => {
    const snowIsland = makeCard({
      name: "Snow-Covered Island",
      typeLine: "Basic Snow Land — Island",
    });
    const wastes = makeCard({
      name: "Wastes",
      typeLine: "Basic Land",
      colorIdentity: [],
    });
    const rats = makeCard({
      name: "Relentless Rats",
      oracleText: "A deck can have any number of cards named Relentless Rats.",
    });
    const dwarves = makeCard({
      name: "Seven Dwarves",
      oracleText: "A deck can have up to seven cards named Seven Dwarves.",
    });
    const nazgul = makeCard({
      name: "Nazgûl",
      oracleText: "A deck can have up to nine cards named Nazgûl.",
    });

    expect(getCardCopyLimit(snowIsland, "commander")).toBe(Infinity);
    expect(getCardCopyLimit(wastes, "commander")).toBe(Infinity);
    expect(getCardCopyLimit(rats, "commander")).toBe(Infinity);
    expect(getCardCopyLimit(dwarves, "commander")).toBe(7);
    expect(getCardCopyLimit(nazgul, "commander")).toBe(9);

    const plains = makeBasicPlains();
    const eightDwarves = makeDeck("standard", [
      { scryfallId: "plains", card: plains, quantity: 52, board: "main" },
      { scryfallId: "dwarves", card: dwarves, quantity: 8, board: "main" },
    ]);
    expect(validateDeck(eightDwarves).issues.map((i) => i.code)).toContain(
      "COPY_LIMIT_EXCEEDED"
    );

    const sevenDwarves = makeDeck("standard", [
      { scryfallId: "plains", card: plains, quantity: 53, board: "main" },
      { scryfallId: "dwarves", card: dwarves, quantity: 7, board: "main" },
    ]);
    expect(validateDeck(sevenDwarves).isLegal).toBe(true);
  });
});

describe("validateDeck – Commander, Color Identity, Maybeboard & Casual", () => {
  const azoriusCommander = makeCard({
    name: "Grand Arbiter Augustin IV",
    typeLine: "Legendary Creature — Human Advisor",
    colors: ["W", "U"],
    colorIdentity: ["W", "U"],
  });

  it("godkänner giltigt 100-korts Commander-deck och flaggar 99 kort, dubletter och Color Identity-brott", () => {
    const plains = makeBasicPlains();
    const validCmdDeck = makeDeck("commander", [
      { scryfallId: "cmd", card: azoriusCommander, quantity: 1, board: "commander" },
      { scryfallId: "plains", card: plains, quantity: 99, board: "main" },
    ]);
    expect(validateDeck(validCmdDeck).isLegal).toBe(true);

    const redBolt = makeCard({
      name: "Lightning Bolt",
      typeLine: "Instant",
      colors: ["R"],
      colorIdentity: ["R"],
    });
    const solRing = makeCard({
      name: "Sol Ring",
      typeLine: "Artifact",
      colors: [],
      colorIdentity: [],
    });

    const invalidCmdDeck = makeDeck("commander", [
      { scryfallId: "cmd", card: azoriusCommander, quantity: 1, board: "commander" },
      { scryfallId: "plains", card: plains, quantity: 95, board: "main" },
      { scryfallId: "bolt", card: redBolt, quantity: 1, board: "main" },
      { scryfallId: "sol", card: solRing, quantity: 2, board: "main" },
    ]);

    const res = validateDeck(invalidCmdDeck);
    expect(res.isLegal).toBe(false);
    expect(res.issues.map((i) => i.code)).toEqual(
      expect.arrayContaining([
        "COMMANDER_DECK_SIZE",
        "COPY_LIMIT_EXCEEDED",
        "COLOR_IDENTITY_VIOLATION",
      ])
    );
    expect(res.cardIssues["Lightning Bolt"]).toHaveLength(1);
    expect(res.cardIssues["Sol Ring"]).toHaveLength(1);
  });

  it("stödjer Partner-commanders, Choose a Background och 'can be your commander' samt nekar ogiltiga kombinationer", () => {
    const plains = makeBasicPlains();
    const partnerA = makeCard({
      name: "Tymna the Weaver",
      typeLine: "Legendary Creature — Human Cleric",
      oracleText: "Lifelink\nPartner",
      colorIdentity: ["W", "B"],
    });
    const partnerB = makeCard({
      name: "Thrasios, Triton Hero",
      typeLine: "Legendary Creature — Merfolk Wizard",
      oracleText: "Partner",
      colorIdentity: ["U", "G"],
    });

    const partnerDeck = makeDeck("commander", [
      { scryfallId: "a", card: partnerA, quantity: 1, board: "commander" },
      { scryfallId: "b", card: partnerB, quantity: 1, board: "commander" },
      { scryfallId: "plains", card: plains, quantity: 98, board: "main" },
    ]);
    expect(validateDeck(partnerDeck).isLegal).toBe(true);

    const backgroundCmd = makeCard({
      name: "Wilson, Refined Grizzly",
      typeLine: "Legendary Creature — Bear Warrior",
      oracleText: "Choose a Background",
      colorIdentity: ["G"],
    });
    const backgroundEnch = makeCard({
      name: "Noble Heritage",
      typeLine: "Legendary Enchantment — Background",
      oracleText: "Commander creatures you own...",
      colorIdentity: ["W"],
    });
    const bgDeck = makeDeck("commander", [
      { scryfallId: "w", card: backgroundCmd, quantity: 1, board: "commander" },
      { scryfallId: "n", card: backgroundEnch, quantity: 1, board: "commander" },
      { scryfallId: "plains", card: plains, quantity: 98, board: "main" },
    ]);
    expect(validateDeck(bgDeck).isLegal).toBe(true);

    const invalidPairDeck = makeDeck("commander", [
      { scryfallId: "c1", card: azoriusCommander, quantity: 1, board: "commander" },
      {
        scryfallId: "c2",
        card: makeCard({
          name: "Isamaru, Hound of Konda",
          typeLine: "Legendary Creature — Dog",
        }),
        quantity: 1,
        board: "commander",
      },
      { scryfallId: "plains", card: plains, quantity: 98, board: "main" },
    ]);
    expect(validateDeck(invalidPairDeck).issues.map((i) => i.code)).toContain(
      "INVALID_COMMANDER_PAIR"
    );

    const planeswalkerCmd = makeCard({
      name: "Teferi, Temporal Archmage",
      typeLine: "Legendary Planeswalker — Teferi",
      oracleText: "Teferi, Temporal Archmage can be your commander.",
      colorIdentity: ["U"],
    });
    const pwDeck = makeDeck("commander", [
      { scryfallId: "pw", card: planeswalkerCmd, quantity: 1, board: "commander" },
      {
        scryfallId: "island",
        card: makeCard({
          name: "Island",
          typeLine: "Basic Land — Island",
          colorIdentity: ["U"],
        }),
        quantity: 99,
        board: "main",
      },
    ]);
    expect(validateDeck(pwDeck).isLegal).toBe(true);
  });

  it("ignorerar alltid Maybeboard och ger inga hårda fel i Casual", () => {
    const plains = makeBasicPlains();
    const bannedOffColor = makeCard({
      name: "Black Lotus",
      colorIdentity: ["R"],
      legalities: { commander: "banned", standard: "banned" },
    });

    const deckWithMaybe = makeDeck("commander", [
      { scryfallId: "cmd", card: azoriusCommander, quantity: 1, board: "commander" },
      { scryfallId: "plains", card: plains, quantity: 99, board: "main" },
      { scryfallId: "maybe-1", card: bannedOffColor, quantity: 10, board: "maybe" },
    ]);
    expect(validateDeck(deckWithMaybe).isLegal).toBe(true);
    expect(validateDeck(deckWithMaybe).issues).toHaveLength(0);

    const casualDeck = makeDeck("casual", [
      { scryfallId: "lotus", card: bannedOffColor, quantity: 12, board: "main" },
    ]);
    expect(validateDeck(casualDeck).isLegal).toBe(true);
  });
});
