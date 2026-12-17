import { describe, expect, it } from "vitest";
import { exportDecklistText } from "@/lib/decklist/exporter";
import {
  matchCardForEntry,
  parseDecklistText,
} from "@/lib/decklist/parser";
import {
  DECK_SCHEMA_VERSION,
  type Deck,
  type MtgCard,
} from "@/types/mtg";

function makeCard(overrides: Partial<MtgCard>): MtgCard {
  return {
    scryfallId: overrides.name ?? "card-1",
    oracleId: "oracle-1",
    name: "Sol Ring",
    manaCost: "{1}",
    cmc: 1,
    typeLine: "Artifact",
    oracleText: "",
    colors: [],
    colorIdentity: [],
    legalities: { commander: "legal" },
    setCode: "cmm",
    setName: "Commander Masters",
    collectorNumber: "396",
    rarity: "uncommon",
    imageUris: null,
    ...overrides,
  };
}

describe("parseDecklistText", () => {
  it("tolkar standard-, Arena-, Moxfield-rader, sektioner, SB:-prefix, DFC och kommentarer", () => {
    const raw = `
# Kommentar som ignoreras
// En till kommentar

Commander:
1x Atraxa, Praetors' Voice [2XM] 190 *F*

Deck
1 Sol Ring (CMM) 396
4 Lightning Bolt
4x Counterspell
1 Fable of the Mirror-Breaker // Reflection of Kiki-Jiki
SB: 2 Rest in Peace

Sideboard
1 Grafdigger's Cage

Maybeboard:
1 Mana Crypt
`;

    const result = parseDecklistText(raw);
    expect(result.errors).toHaveLength(0);
    expect(result.entries).toEqual([
      {
        lineNumber: 6,
        quantity: 1,
        name: "Atraxa, Praetors' Voice",
        board: "commander",
        setCode: "2xm",
        collectorNumber: "190",
      },
      {
        lineNumber: 9,
        quantity: 1,
        name: "Sol Ring",
        board: "main",
        setCode: "cmm",
        collectorNumber: "396",
      },
      {
        lineNumber: 10,
        quantity: 4,
        name: "Lightning Bolt",
        board: "main",
      },
      {
        lineNumber: 11,
        quantity: 4,
        name: "Counterspell",
        board: "main",
      },
      {
        lineNumber: 12,
        quantity: 1,
        name: "Fable of the Mirror-Breaker // Reflection of Kiki-Jiki",
        board: "main",
      },
      {
        lineNumber: 13,
        quantity: 2,
        name: "Rest in Peace",
        board: "side",
      },
      {
        lineNumber: 16,
        quantity: 1,
        name: "Grafdigger's Cage",
        board: "side",
      },
      {
        lineNumber: 19,
        quantity: 1,
        name: "Mana Crypt",
        board: "maybe",
      },
    ]);
  });

  it("rapporterar ogiltiga rader med exakta radnummer utan att krascha", () => {
    const raw = `4 Lightning Bolt
ogiltig rad utan antal
0 Sol Ring`;

    const result = parseDecklistText(raw);
    expect(result.entries).toHaveLength(1);
    expect(result.errors).toHaveLength(2);
    expect(result.errors[0].lineNumber).toBe(2);
    expect(result.errors[1].lineNumber).toBe(3);
  });

  it("matchar dubbelsidiga kort både på fullständigt namn och bara framsidan", () => {
    const fable = makeCard({
      name: "Fable of the Mirror-Breaker // Reflection of Kiki-Jiki",
      setCode: "neo",
      collectorNumber: "141",
    });

    expect(
      matchCardForEntry(
        { lineNumber: 1, quantity: 1, name: "Fable of the Mirror-Breaker", board: "main" },
        [fable]
      )
    ).toEqual(fable);

    expect(
      matchCardForEntry(
        {
          lineNumber: 1,
          quantity: 1,
          name: "Fable of the Mirror-Breaker // Reflection of Kiki-Jiki",
          board: "main",
        },
        [fable]
      )
    ).toEqual(fable);
  });
});

describe("exportDecklistText & roundtrip", () => {
  it("exporterar endast icke-tomma sektioner och bevarar zoner och antal vid roundtrip", () => {
    const deck: Deck = {
      id: "deck-1",
      name: "Test Roundtrip",
      description: "",
      format: "commander",
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-01T10:00:00.000Z",
      schemaVersion: DECK_SCHEMA_VERSION,
      cards: [
        {
          scryfallId: "atraxa",
          card: makeCard({
            name: "Atraxa, Praetors' Voice",
            setCode: "one",
            collectorNumber: "196",
          }),
          quantity: 1,
          board: "commander",
        },
        {
          scryfallId: "sol",
          card: makeCard({
            name: "Sol Ring",
            setCode: "cmm",
            collectorNumber: "396",
          }),
          quantity: 1,
          board: "main",
        },
        {
          scryfallId: "bolt",
          card: makeCard({
            name: "Lightning Bolt",
            setCode: "2x2",
            collectorNumber: "117",
          }),
          quantity: 4,
          board: "main",
        },
        {
          scryfallId: "crypt",
          card: makeCard({
            name: "Mana Crypt",
            setCode: "2xm",
            collectorNumber: "270",
          }),
          quantity: 1,
          board: "maybe",
        },
      ],
    };

    const plainText = exportDecklistText(deck);
    expect(plainText).not.toContain("Sideboard");
    expect(plainText).toContain("Commander\n1 Atraxa, Praetors' Voice");

    const reparsedPlain = parseDecklistText(plainText);
    expect(reparsedPlain.errors).toHaveLength(0);
    expect(
      reparsedPlain.entries.map((e) => [e.board, e.quantity, e.name])
    ).toEqual([
      ["commander", 1, "Atraxa, Praetors' Voice"],
      ["main", 4, "Lightning Bolt"],
      ["main", 1, "Sol Ring"],
      ["maybe", 1, "Mana Crypt"],
    ]);

    const arenaText = exportDecklistText(deck, { includeSetInfo: true });
    expect(arenaText).toContain("1 Sol Ring (CMM) 396");
    const reparsedArena = parseDecklistText(arenaText);
    expect(reparsedArena.errors).toHaveLength(0);
    expect(reparsedArena.entries[2]).toMatchObject({
      board: "main",
      quantity: 1,
      name: "Sol Ring",
      setCode: "cmm",
      collectorNumber: "396",
    });
  });
});
