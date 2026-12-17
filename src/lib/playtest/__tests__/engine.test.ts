import { describe, expect, it } from "vitest";
import {
  adjustLife,
  drawCard,
  isLandInstance,
  keepHand,
  moveCard,
  nextTurn,
  putHandCardOnBottom,
  resolveScryTop,
  setPeekingTop,
  startNewGame,
  takeMulligan,
  toggleCardFace,
  toggleTap,
  untapAll,
  type PlaytestState,
} from "@/lib/playtest/engine";
import {
  DECK_SCHEMA_VERSION,
  type Deck,
  type DeckFormat,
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

function countAllCards(state: PlaytestState): number {
  return (
    state.library.length +
    state.hand.length +
    state.battlefield.length +
    state.commandZone.length +
    state.graveyard.length +
    state.exile.length
  );
}

function makeTestDeck(format: DeckFormat): Deck {
  const commander = makeCard({
    scryfallId: "cmd-1",
    name: "Atraxa",
    typeLine: "Legendary Creature — Angel",
  });
  const mdfc = makeCard({
    scryfallId: "mdfc-1",
    name: "Bala Ged Recovery // Bala Ged Sanctuary",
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
  const forest = makeCard({
    scryfallId: "forest-1",
    name: "Forest",
    typeLine: "Basic Land — Forest",
    manaCost: "",
    cmc: 0,
  });

  return {
    id: "deck-playtest-1",
    name: "Goldfish Deck",
    description: "",
    format,
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
    schemaVersion: DECK_SCHEMA_VERSION,
    cards: [
      ...(format === "commander"
        ? [{ scryfallId: "cmd-1", card: commander, quantity: 1, board: "commander" as const }]
        : []),
      { scryfallId: "mdfc-1", card: mdfc, quantity: 2, board: "main" },
      { scryfallId: "forest-1", card: forest, quantity: 10, board: "main" },
      { scryfallId: "sb-1", card: forest, quantity: 4, board: "side" },
      { scryfallId: "mb-1", card: forest, quantity: 3, board: "maybe" },
    ],
  };
}

const FIXED_RNG = () => 0.42;

describe("Playtest / Goldfish engine", () => {
  it("initierar startliv (40 Commander / 20 Standard), Command Zone, 7-korts starthand och bevarar exakt kortantal", () => {
    const cmdDeck = makeTestDeck("commander");
    const cmdState = startNewGame(cmdDeck, FIXED_RNG);

    expect(cmdState.life).toBe(40);
    expect(cmdState.turn).toBe(1);
    expect(cmdState.commandZone).toHaveLength(1);
    expect(cmdState.hand).toHaveLength(7);
    expect(cmdState.library).toHaveLength(5); // 12 main - 7 dragna (side & maybe exkluderas)
    expect(countAllCards(cmdState)).toBe(13);

    const stdState = startNewGame(makeTestDeck("standard"), FIXED_RNG);
    expect(stdState.life).toBe(20);
    expect(stdState.commandZone).toHaveLength(0);
    expect(countAllCards(stdState)).toBe(12);
  });

  it("hanterar London Mulligan (dra 7 och lägg N kort i botten) och bevarar totalt kortantal", () => {
    let state = startNewGame(makeTestDeck("commander"), FIXED_RNG);
    const total = countAllCards(state);

    // Första mulligan -> 1 kort att lägga i botten
    state = takeMulligan(state, FIXED_RNG);
    expect(state.mulliganCount).toBe(1);
    expect(state.mulliganPhase).toBe("bottoming");
    expect(state.cardsToBottomRemaining).toBe(1);
    expect(state.hand).toHaveLength(7);
    expect(countAllCards(state)).toBe(total);

    // Kan inte behålla förrän kortet lagts i botten
    expect(keepHand(state).mulliganPhase).toBe("bottoming");

    const bottomCardId = state.hand[0].instanceId;
    state = putHandCardOnBottom(state, bottomCardId);
    expect(state.hand).toHaveLength(6);
    expect(state.cardsToBottomRemaining).toBe(0);
    expect(state.mulliganPhase).toBe("playing");
    expect(state.library[state.library.length - 1].instanceId).toBe(
      bottomCardId
    );
    expect(countAllCards(state)).toBe(total);
  });

  it("hanterar spela kort, tap/untap, nästa runda, zonflytt (untappar) och tom lek utan krasch", () => {
    let state = startNewGame(makeTestDeck("commander"), FIXED_RNG);
    const total = countAllCards(state);
    state = keepHand(state);

    const cardId = state.hand[0].instanceId;
    state = moveCard(state, cardId, "hand", "battlefield");
    expect(state.battlefield).toHaveLength(1);

    state = toggleTap(state, cardId);
    expect(state.battlefield[0].tapped).toBe(true);

    // Nästa runda -> untap alla + runda +1 + dra 1 kort
    const handBeforeNextTurn = state.hand.length;
    state = nextTurn(state);
    expect(state.turn).toBe(2);
    expect(state.battlefield[0].tapped).toBe(false);
    expect(state.hand).toHaveLength(handBeforeNextTurn + 1);
    expect(countAllCards(state)).toBe(total);

    // Tappa och skicka till graveyard -> tapped återställs till false
    state = toggleTap(state, cardId);
    state = moveCard(state, cardId, "battlefield", "graveyard");
    expect(state.graveyard[0].tapped).toBe(false);
    expect(countAllCards(state)).toBe(total);

    // UntapAll och livräknare
    state = adjustLife(state, -3);
    expect(state.life).toBe(37);
    state = untapAll(state);

    // Dra slut på hela leken + ett extra drag ska inte krascha
    while (state.library.length > 0) {
      state = drawCard(state);
    }
    const emptyLibState = drawCard(state);
    expect(emptyLibState.library).toHaveLength(0);
    expect(countAllCards(emptyLibState)).toBe(total);
  });

  it("stödjer vändning av dubbelsidiga kort (MDFC) och Scry 1 (överst/botten)", () => {
    let state = startNewGame(makeTestDeck("standard"), FIXED_RNG);

    // Scry 1 -> skicka översta kortet till botten
    const topBefore = state.library[0].instanceId;
    state = setPeekingTop(state, true);
    expect(state.peekingTop).toBe(true);
    state = resolveScryTop(state, "bottom");
    expect(state.peekingTop).toBe(false);
    expect(state.library[state.library.length - 1].instanceId).toBe(topBefore);

    // Hitta ett MDFC-kort och verifiera vändning mellan Sorcery (framsida) och Land (baksida)
    const mdfcInHand = state.hand.find((c) => c.card.cardFaces);
    const mdfcInLib = state.library.find((c) => c.card.cardFaces);
    const zone = mdfcInHand ? "hand" : "library";
    const target = (mdfcInHand ?? mdfcInLib)!;

    expect(isLandInstance(target)).toBe(false);
    state = toggleCardFace(state, target.instanceId, zone);
    const flipped = state[zone].find((c) => c.instanceId === target.instanceId)!;
    expect(flipped.faceIndex).toBe(1);
    expect(isLandInstance(flipped)).toBe(true);
  });
});
