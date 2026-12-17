import { describe, expect, it } from "vitest";
import {
  normalizeScryfallCard,
  type ScryfallRawCard,
} from "@/lib/scryfall/normalizer";

describe("normalizeScryfallCard", () => {
  it("normaliserar ett vanligt enkelsidigt kort", () => {
    const raw: ScryfallRawCard = {
      id: "bolt-123",
      oracle_id: "oracle-bolt",
      name: "Lightning Bolt",
      mana_cost: "{R}",
      cmc: 1,
      type_line: "Instant",
      oracle_text: "Lightning Bolt deals 3 damage to any target.",
      colors: ["R"],
      color_identity: ["R"],
      legalities: {
        modern: "legal",
        standard: "not_legal",
        commander: "legal",
      },
      set: "2x2",
      set_name: "Double Masters 2022",
      collector_number: "117",
      rarity: "uncommon",
      image_uris: {
        small: "https://cards.scryfall.io/small/front/bolt.jpg",
        normal: "https://cards.scryfall.io/normal/front/bolt.jpg",
        large: "https://cards.scryfall.io/large/front/bolt.jpg",
        art_crop: "https://cards.scryfall.io/art_crop/front/bolt.jpg",
      },
      prices: { usd: "1.99", eur: "1.50" },
    };

    const card = normalizeScryfallCard(raw);

    expect(card).toEqual({
      scryfallId: "bolt-123",
      oracleId: "oracle-bolt",
      name: "Lightning Bolt",
      manaCost: "{R}",
      cmc: 1,
      typeLine: "Instant",
      oracleText: "Lightning Bolt deals 3 damage to any target.",
      colors: ["R"],
      colorIdentity: ["R"],
      legalities: {
        modern: "legal",
        standard: "not_legal",
        commander: "legal",
      },
      setCode: "2x2",
      setName: "Double Masters 2022",
      collectorNumber: "117",
      rarity: "uncommon",
      imageUris: {
        small: "https://cards.scryfall.io/small/front/bolt.jpg",
        normal: "https://cards.scryfall.io/normal/front/bolt.jpg",
        large: "https://cards.scryfall.io/large/front/bolt.jpg",
        artCrop: "https://cards.scryfall.io/art_crop/front/bolt.jpg",
      },
      prices: { usd: "1.99", eur: "1.50" },
    });
  });

  it("normaliserar ett dubbelsidigt Transform/MDFC-kort utan toppnivå-image_uris och colors", () => {
    const rawDfc: ScryfallRawCard = {
      id: "fable-456",
      oracle_id: "oracle-fable",
      name: "Fable of the Mirror-Breaker // Reflection of Kiki-Jiki",
      cmc: 3,
      type_line:
        "Enchantment — Saga // Enchantment Creature — Goblin Shaman",
      color_identity: ["R"],
      legalities: {
        commander: "legal",
        standard: "banned",
        pioneer: "legal",
      },
      set: "neo",
      set_name: "Kamigawa: Neon Dynasty",
      collector_number: "141",
      rarity: "rare",
      card_faces: [
        {
          name: "Fable of the Mirror-Breaker",
          mana_cost: "{2}{R}",
          type_line: "Enchantment — Saga",
          oracle_text: "I — Create a 2/2 red Goblin Shaman creature token.",
          colors: ["R"],
          image_uris: {
            small: "https://cards.scryfall.io/small/front/fable.jpg",
            normal: "https://cards.scryfall.io/normal/front/fable.jpg",
            large: "https://cards.scryfall.io/large/front/fable.jpg",
            art_crop: "https://cards.scryfall.io/art_crop/front/fable.jpg",
          },
        },
        {
          name: "Reflection of Kiki-Jiki",
          mana_cost: "",
          type_line: "Enchantment Creature — Goblin Shaman",
          oracle_text: "{1}, {T}: Create a token that's a copy.",
          colors: ["R"],
          power: "2",
          toughness: "2",
          image_uris: {
            small: "https://cards.scryfall.io/small/back/fable.jpg",
            normal: "https://cards.scryfall.io/normal/back/fable.jpg",
            large: "https://cards.scryfall.io/large/back/fable.jpg",
            art_crop: "https://cards.scryfall.io/art_crop/back/fable.jpg",
          },
        },
      ],
    };

    const card = normalizeScryfallCard(rawDfc);

    expect(card.imageUris?.normal).toBe(
      "https://cards.scryfall.io/normal/front/fable.jpg"
    );
    expect(card.manaCost).toBe("{2}{R}");
    expect(card.colors).toEqual(["R"]);
    expect(card.oracleText).toContain("Goblin Shaman");
    expect(card.oracleText).toContain("Create a token");
    expect(card.cardFaces).toHaveLength(2);
    expect(card.cardFaces?.[0].imageUris?.large).toBe(
      "https://cards.scryfall.io/large/front/fable.jpg"
    );
    expect(card.cardFaces?.[1].imageUris?.large).toBe(
      "https://cards.scryfall.io/large/back/fable.jpg"
    );
    expect(card.cardFaces?.[1].power).toBe("2");
    expect(card.cardFaces?.[1].toughness).toBe("2");
  });
});
