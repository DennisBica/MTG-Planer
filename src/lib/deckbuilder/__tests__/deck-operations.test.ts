import { describe, expect, it } from "vitest";
import {
  addCardToDeck,
  countBoardCards,
  getPrimaryCardType,
  groupDeckCards,
  moveCardBetweenBoards,
  setCardCustomCategory,
  UNCATEGORIZED_LABEL,
  updateCardQuantity,
} from "@/lib/deckbuilder/deck-operations";
import type { DeckCard, MtgCard } from "@/types/mtg";

function makeCard(overrides: Partial<MtgCard>): MtgCard {
  return {
    scryfallId: "card-1",
    oracleId: "oracle-1",
    name: "Sol Ring",
    manaCost: "{1}",
    cmc: 1,
    typeLine: "Artifact",
    oracleText: "{T}: Add {C}{C}.",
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

describe("deck-operations", () => {
  it("lägger till kort immutabelt och ökar antal om samma kort redan finns i samma zon", () => {
    const bolt = makeCard({
      scryfallId: "bolt",
      name: "Lightning Bolt",
      typeLine: "Instant",
    });

    const initial: DeckCard[] = [];
    const step1 = addCardToDeck(initial, bolt, "main", 2);
    const step2 = addCardToDeck(step1, bolt, "main", 1, "Removal");
    const step3 = addCardToDeck(step2, bolt, "side", 1);

    expect(initial).toHaveLength(0);
    expect(step3).toHaveLength(2);
    expect(step3[0]).toMatchObject({
      scryfallId: "bolt",
      board: "main",
      quantity: 3,
      customCategory: "Removal",
    });
    expect(step3[1]).toMatchObject({
      scryfallId: "bolt",
      board: "side",
      quantity: 1,
    });
    expect(countBoardCards(step3, "main")).toBe(3);
    expect(countBoardCards(step3, "side")).toBe(1);
  });

  it("uppdaterar antal och tar bort kort när antalet blir 0 eller lägre", () => {
    const sol = makeCard({ scryfallId: "sol", name: "Sol Ring" });
    const cards = addCardToDeck([], sol, "main", 2);

    const increased = updateCardQuantity(cards, "sol", "main", 4);
    expect(increased[0].quantity).toBe(4);

    const removed = updateCardQuantity(increased, "sol", "main", 0);
    expect(removed).toHaveLength(0);
  });

  it("flyttar kort mellan zoner och slår ihop antal om kortet redan finns i målzonen", () => {
    const bolt = makeCard({ scryfallId: "bolt", name: "Lightning Bolt" });
    let cards = addCardToDeck([], bolt, "main", 2);
    cards = addCardToDeck(cards, bolt, "side", 1);

    const merged = moveCardBetweenBoards(cards, "bolt", "side", "main");
    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({ board: "main", quantity: 3 });

    const movedToMaybe = moveCardBetweenBoards(merged, "bolt", "main", "maybe");
    expect(movedToMaybe).toHaveLength(1);
    expect(movedToMaybe[0]).toMatchObject({ board: "maybe", quantity: 3 });
  });

  it("sätter och rensar egen kategori på ett kort", () => {
    const sol = makeCard({ scryfallId: "sol", name: "Sol Ring" });
    const cards = addCardToDeck([], sol, "main", 1);

    const tagged = setCardCustomCategory(cards, "sol", "main", "  Ramp  ");
    expect(tagged[0].customCategory).toBe("Ramp");

    const cleared = setCardCustomCategory(tagged, "sol", "main", "   ");
    expect(cleared[0].customCategory).toBeUndefined();
  });

  it("grupperar kort efter korttyp (inkl. MDFC), egen kategori och mana value", () => {
    const cards: DeckCard[] = [
      {
        scryfallId: "sol",
        card: makeCard({
          scryfallId: "sol",
          name: "Sol Ring",
          cmc: 1,
          typeLine: "Artifact",
        }),
        quantity: 1,
        board: "main",
        customCategory: "Ramp",
      },
      {
        scryfallId: "mdfc",
        card: makeCard({
          scryfallId: "mdfc",
          name: "Bala Ged Recovery // Bala Ged Sanctuary",
          cmc: 3,
          typeLine: "Sorcery // Land",
        }),
        quantity: 1,
        board: "main",
      },
      {
        scryfallId: "titan",
        card: makeCard({
          scryfallId: "titan",
          name: "Ulamog, the Ceaseless Hunger",
          cmc: 10,
          typeLine: "Legendary Creature — Eldrazi",
        }),
        quantity: 2,
        board: "main",
        customCategory: "Wincon",
      },
    ];

    expect(getPrimaryCardType("Sorcery // Land")).toBe("Sorcery");

    const byType = groupDeckCards(cards, "type");
    expect(byType.map((g) => [g.label, g.totalCount])).toEqual([
      ["Creature", 2],
      ["Sorcery", 1],
      ["Artifact", 1],
    ]);

    const byCategory = groupDeckCards(cards, "category");
    expect(byCategory.map((g) => g.label)).toEqual([
      "Ramp",
      "Wincon",
      UNCATEGORIZED_LABEL,
    ]);

    const byCmc = groupDeckCards(cards, "cmc");
    expect(byCmc.map((g) => [g.label, g.totalCount])).toEqual([
      ["Mana Value 1", 1],
      ["Mana Value 3", 1],
      ["Mana Value 7+", 2],
    ]);
  });
});
