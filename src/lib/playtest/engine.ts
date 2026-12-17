import type { Deck, DeckCard, MtgCard } from "@/types/mtg";

export type PlaytestZone =
  | "library"
  | "hand"
  | "battlefield"
  | "commandZone"
  | "graveyard"
  | "exile";

export type MulliganPhase = "opening" | "bottoming" | "playing";

export interface PlaytestCardInstance {
  instanceId: string;
  card: MtgCard;
  tapped: boolean;
  faceIndex: number;
}

export interface PlaytestState {
  library: PlaytestCardInstance[];
  hand: PlaytestCardInstance[];
  battlefield: PlaytestCardInstance[];
  commandZone: PlaytestCardInstance[];
  graveyard: PlaytestCardInstance[];
  exile: PlaytestCardInstance[];
  turn: number;
  life: number;
  mulliganCount: number;
  mulliganPhase: MulliganPhase;
  cardsToBottomRemaining: number;
  peekingTop: boolean;
}

const OPENING_HAND_SIZE = 7;

export function fisherYatesShuffle<T>(
  items: readonly T[],
  rng: () => number = Math.random
): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function expandZoneCards(
  cards: DeckCard[],
  board: "main" | "commander"
): PlaytestCardInstance[] {
  const instances: PlaytestCardInstance[] = [];
  let counter = 0;

  for (const entry of cards) {
    if (entry.board !== board) continue;
    for (let i = 0; i < entry.quantity; i += 1) {
      counter += 1;
      instances.push({
        instanceId: `${board}-${entry.scryfallId}-${counter}`,
        card: entry.card,
        tapped: false,
        faceIndex: 0,
      });
    }
  }

  return instances;
}

export function startNewGame(
  deck: Deck,
  rng: () => number = Math.random
): PlaytestState {
  const shuffledLibrary = fisherYatesShuffle(
    expandZoneCards(deck.cards, "main"),
    rng
  );
  const commandZone = expandZoneCards(deck.cards, "commander");
  const drawCount = Math.min(OPENING_HAND_SIZE, shuffledLibrary.length);

  return {
    library: shuffledLibrary.slice(drawCount),
    hand: shuffledLibrary.slice(0, drawCount),
    battlefield: [],
    commandZone,
    graveyard: [],
    exile: [],
    turn: 1,
    life: deck.format === "commander" ? 40 : 20,
    mulliganCount: 0,
    mulliganPhase: "opening",
    cardsToBottomRemaining: 0,
    peekingTop: false,
  };
}

/**
 * London Mulligan: blanda tillbaka handen i leken, dra 7 nya kort och låt
 * spelaren lägga `mulliganCount` valda kort i botten av leken.
 */
export function takeMulligan(
  state: PlaytestState,
  rng: () => number = Math.random
): PlaytestState {
  const returnedHand = state.hand.map((c) => ({ ...c, tapped: false }));
  const reshuffled = fisherYatesShuffle([...state.library, ...returnedHand], rng);
  const nextMulliganCount = state.mulliganCount + 1;
  const drawCount = Math.min(OPENING_HAND_SIZE, reshuffled.length);
  const nextHand = reshuffled.slice(0, drawCount);
  const cardsToBottomRemaining = Math.min(nextMulliganCount, nextHand.length);

  return {
    ...state,
    library: reshuffled.slice(drawCount),
    hand: nextHand,
    mulliganCount: nextMulliganCount,
    mulliganPhase: cardsToBottomRemaining > 0 ? "bottoming" : "playing",
    cardsToBottomRemaining,
    peekingTop: false,
  };
}

export function putHandCardOnBottom(
  state: PlaytestState,
  instanceId: string
): PlaytestState {
  if (state.cardsToBottomRemaining <= 0) return state;

  const target = state.hand.find((c) => c.instanceId === instanceId);
  if (!target) return state;

  const remaining = state.cardsToBottomRemaining - 1;
  return {
    ...state,
    hand: state.hand.filter((c) => c.instanceId !== instanceId),
    library: [...state.library, { ...target, tapped: false }],
    cardsToBottomRemaining: remaining,
    mulliganPhase: remaining === 0 ? "playing" : "bottoming",
  };
}

export function keepHand(state: PlaytestState): PlaytestState {
  if (state.cardsToBottomRemaining > 0) return state;
  return { ...state, mulliganPhase: "playing" };
}

export function drawCard(state: PlaytestState): PlaytestState {
  if (state.library.length === 0) return state;
  const [top, ...rest] = state.library;
  return {
    ...state,
    library: rest,
    hand: [...state.hand, { ...top, tapped: false }],
    peekingTop: false,
  };
}

export function untapAll(state: PlaytestState): PlaytestState {
  return {
    ...state,
    battlefield: state.battlefield.map((card) =>
      card.tapped ? { ...card, tapped: false } : card
    ),
  };
}

export function nextTurn(state: PlaytestState): PlaytestState {
  const untapped = untapAll(state);
  const drawn = drawCard(untapped);
  return {
    ...drawn,
    turn: state.turn + 1,
    mulliganPhase: "playing",
    cardsToBottomRemaining: 0,
  };
}

export function moveCard(
  state: PlaytestState,
  instanceId: string,
  fromZone: PlaytestZone,
  toZone: PlaytestZone,
  libraryPosition: "top" | "bottom" = "top"
): PlaytestState {
  if (fromZone === toZone) return state;

  const sourceList = state[fromZone];
  const target = sourceList.find((c) => c.instanceId === instanceId);
  if (!target) return state;

  const updatedCard: PlaytestCardInstance =
    toZone === "battlefield" ? target : { ...target, tapped: false };

  const nextSource = sourceList.filter((c) => c.instanceId !== instanceId);
  const nextTarget =
    toZone === "library" && libraryPosition === "top"
      ? [updatedCard, ...state.library]
      : [...state[toZone], updatedCard];

  return {
    ...state,
    [fromZone]: nextSource,
    [toZone]: nextTarget,
    peekingTop:
      fromZone === "library" || toZone === "library" ? false : state.peekingTop,
  };
}

export function toggleTap(
  state: PlaytestState,
  instanceId: string
): PlaytestState {
  return {
    ...state,
    battlefield: state.battlefield.map((c) =>
      c.instanceId === instanceId ? { ...c, tapped: !c.tapped } : c
    ),
  };
}

export function toggleCardFace(
  state: PlaytestState,
  instanceId: string,
  zone: PlaytestZone
): PlaytestState {
  return {
    ...state,
    [zone]: state[zone].map((c) => {
      const faces = c.card.cardFaces?.length ?? 0;
      if (c.instanceId !== instanceId || faces < 2) return c;
      return { ...c, faceIndex: (c.faceIndex + 1) % faces };
    }),
  };
}

export function shuffleLibrary(
  state: PlaytestState,
  rng: () => number = Math.random
): PlaytestState {
  return {
    ...state,
    library: fisherYatesShuffle(state.library, rng),
    peekingTop: false,
  };
}

export function adjustLife(state: PlaytestState, delta: number): PlaytestState {
  return { ...state, life: state.life + delta };
}

export function setPeekingTop(
  state: PlaytestState,
  peeking: boolean
): PlaytestState {
  return {
    ...state,
    peekingTop: peeking && state.library.length > 0,
  };
}

export function resolveScryTop(
  state: PlaytestState,
  position: "top" | "bottom"
): PlaytestState {
  if (state.library.length === 0) return { ...state, peekingTop: false };
  if (position === "top") return { ...state, peekingTop: false };

  const [top, ...rest] = state.library;
  return {
    ...state,
    library: [...rest, top],
    peekingTop: false,
  };
}

export function isLandInstance(instance: PlaytestCardInstance): boolean {
  const faceType =
    instance.card.cardFaces?.[instance.faceIndex]?.typeLine ??
    instance.card.typeLine.split("//")[0];
  return faceType.toLowerCase().includes("land");
}
