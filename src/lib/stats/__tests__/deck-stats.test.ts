import { describe, expect, it } from "vitest";
import { calculateDeckStats } from "@/lib/stats/deck-stats";
import {
  DECK_SCHEMA_VERSION,
  type Deck,
  type DeckCard,
  type MtgCard,
} from "@/types/mtg";

function makeCard(overrides: Partial<MtgCard>): MtgCard {
  return {
    scryfallId: overrides.name ?? "card-1",
    oracleId: "oracle-1",
    name: "Test Card",
    manaCost: "{1}",
    cmc: 1,
    typeLine: "Artifact",
    oracleText: "",
    colors: [],
    colorIdentity: [],
    legalities: { commander: "legal" },
    setCode: "fdn",
    setName: "Foundations",
    collectorNumber: "1",
    rarity: "common",
    imageUris: null,
    ...overrides,
  };
}

function makeDeck(cards: DeckCard[]): Deck {
  return {
    id: "deck-stats-1",
    name: "Stats Test",
    description: "",
    format: "commander",
    cards,
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
    schemaVersion: DECK_SCHEMA_VERSION,
  };
}

describe("calculateDeckStats", () => {
  it("hanterar tomt deck med 0 överallt och utan NaN", () => {
    const stats = calculateDeckStats(makeDeck([]));

    expect(stats.totalCards).toBe(0);
    expect(stats.landCount).toBe(0);
    expect(stats.nonLandCount).toBe(0);
    expect(stats.averageCmcWithoutLands).toBe(0);
    expect(stats.averageCmcWithLands).toBe(0);
    expect(stats.totalPips).toBe(0);
    expect(stats.manaCurve.every((entry) => entry.count === 0)).toBe(true);
    expect(
      stats.typeCounts.every((entry) => entry.count === 0 && entry.percentage === 0)
    ).toBe(true);
  });

  it("beräknar mana curve (exkl. rena länder), snitt-CMC, hybrid/DFC-pips och korttyper samt exkluderar side/maybe", () => {
    const commander = makeCard({
      name: "Azorius Hybrid",
      manaCost: "{1}{W/U}{W}",
      cmc: 3,
      typeLine: "Legendary Artifact Creature — Sphinx",
    });
    const mdfcSpell = makeCard({
      name: "Bala Ged Recovery // Bala Ged Sanctuary",
      manaCost: "",
      cmc: 3,
      typeLine: "Sorcery // Land",
      cardFaces: [
        {
          name: "Bala Ged Recovery",
          manaCost: "{2}{G}",
          typeLine: "Sorcery",
          oracleText: "Return target card.",
        },
        {
          name: "Bala Ged Sanctuary",
          manaCost: "",
          typeLine: "Land",
          oracleText: "{T}: Add {G}.",
        },
      ],
    });
    const bigEldrazi = makeCard({
      name: "Kozilek",
      manaCost: "{8}{C}{C}",
      cmc: 10,
      typeLine: "Legendary Creature — Eldrazi",
    });
    const phyrexianSpell = makeCard({
      name: "Gitaxian Probe",
      manaCost: "{U/P}",
      cmc: 1,
      typeLine: "Sorcery",
    });
    const plains = makeCard({
      name: "Plains",
      manaCost: "",
      cmc: 0,
      typeLine: "Basic Land — Plains",
    });
    const sideboardCard = makeCard({
      name: "Sideboard Burn",
      manaCost: "{R}{R}{R}",
      cmc: 3,
      typeLine: "Instant",
    });
    const maybeCard = makeCard({
      name: "Maybe Demon",
      manaCost: "{B}{B}{B}",
      cmc: 6,
      typeLine: "Creature — Demon",
    });

    const stats = calculateDeckStats(
      makeDeck([
        { scryfallId: "cmd", card: commander, quantity: 1, board: "commander" },
        { scryfallId: "mdfc", card: mdfcSpell, quantity: 2, board: "main" },
        { scryfallId: "big", card: bigEldrazi, quantity: 1, board: "main" },
        { scryfallId: "probe", card: phyrexianSpell, quantity: 1, board: "main" },
        { scryfallId: "plains", card: plains, quantity: 5, board: "main" },
        { scryfallId: "sb", card: sideboardCard, quantity: 4, board: "side" },
        { scryfallId: "mb", card: maybeCard, quantity: 2, board: "maybe" },
      ])
    );

    // 1 cmd + 2 mdfc + 1 big + 1 probe + 5 plains = 10 aktiva kort (side/maybe exkluderade)
    expect(stats.totalCards).toBe(10);
    expect(stats.landCount).toBe(5);
    expect(stats.nonLandCount).toBe(5);

    // Non-land CMC: 3 + 3*2 + 10 + 1 = 20 -> 20/5 = 4.00; inkl länder: 20/10 = 2.00
    expect(stats.averageCmcWithoutLands).toBe(4);
    expect(stats.averageCmcWithLands).toBe(2);

    const curveByBucket = Object.fromEntries(
      stats.manaCurve.map((entry) => [entry.bucket, entry.count])
    );
    expect(curveByBucket["0"]).toBe(0);
    expect(curveByBucket["1"]).toBe(1);
    expect(curveByBucket["3"]).toBe(3); // 1 commander + 2 mdfc
    expect(curveByBucket["7+"]).toBe(1);

    // Pips:
    // commander: {W/U} + {W} -> W:2, U:1
    // mdfc x2: {2}{G} -> G:2
    // big: {C}{C} -> C:2
    // probe: {U/P} -> U:1
    // side/maybe ignorerade -> R:0, B:0
    expect(stats.colorPips).toEqual({
      W: 2,
      U: 2,
      B: 0,
      R: 0,
      G: 2,
      C: 2,
    });
    expect(stats.totalPips).toBe(8);

    const typeByName = Object.fromEntries(
      stats.typeCounts.map((entry) => [entry.type, entry.count])
    );
    expect(typeByName.Creature).toBe(2); // commander + big
    expect(typeByName.Artifact).toBe(1); // commander är Artifact Creature
    expect(typeByName.Sorcery).toBe(3); // 2 mdfc + 1 probe
    expect(typeByName.Land).toBe(5); // 5 plains (MDFC har Sorcery på framsidan)
    expect(typeByName.Instant).toBe(0); // sideboard exkluderad
  });
});
