import {
  DECK_FORMATS,
  DECK_SCHEMA_VERSION,
  type Deck,
  type DeckFormat,
} from "@/types/mtg";

export const DECKS_STORAGE_KEY = "mtg-planer:decks:v1";

export interface CreateDeckInput {
  name: string;
  description?: string;
  format: DeckFormat;
}

export type UpdateDeckInput = Partial<
  Pick<Deck, "name" | "description" | "format" | "cards">
>;

/**
 * Lagringskontrakt för decks.
 * Används i Fas 1 med LocalStorage och kan i Fas 2 bytas ut mot PostgreSQL/API
 * utan att UI-komponenterna behöver skrivas om.
 */
export interface DeckRepository {
  listDecks(): Deck[];
  getDeck(id: string): Deck | null;
  createDeck(input: CreateDeckInput): Deck;
  updateDeck(id: string, updater: UpdateDeckInput): Deck | null;
  duplicateDeck(id: string): Deck | null;
  deleteDeck(id: string): boolean;
}

const VALID_FORMATS = new Set<string>(DECK_FORMATS);

function generateId(): string {
  if (
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.randomUUID === "function"
  ) {
    return globalThis.crypto.randomUUID();
  }

  return `deck-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function cloneDeck(deck: Deck): Deck {
  if (typeof structuredClone === "function") {
    return structuredClone(deck);
  }
  return JSON.parse(JSON.stringify(deck)) as Deck;
}

function isValidDeckRecord(value: unknown): value is Deck {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    candidate.id.length > 0 &&
    typeof candidate.name === "string" &&
    typeof candidate.description === "string" &&
    typeof candidate.format === "string" &&
    VALID_FORMATS.has(candidate.format) &&
    Array.isArray(candidate.cards) &&
    typeof candidate.createdAt === "string" &&
    typeof candidate.updatedAt === "string" &&
    candidate.schemaVersion === DECK_SCHEMA_VERSION
  );
}

function sortDecksByUpdatedDesc(decks: Deck[]): Deck[] {
  return [...decks].sort((a, b) => {
    const timeDiff =
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    if (!Number.isNaN(timeDiff) && timeDiff !== 0) {
      return timeDiff;
    }
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

export class LocalStorageDeckRepository implements DeckRepository {
  private readonly storageKey: string;

  constructor(storageKey: string = DECKS_STORAGE_KEY) {
    this.storageKey = storageKey;
  }

  private getStorage(): Storage | null {
    if (typeof window === "undefined") {
      return null;
    }

    try {
      return window.localStorage ?? null;
    } catch {
      return null;
    }
  }

  private readAllRaw(): Deck[] {
    const storage = this.getStorage();
    if (!storage) {
      return [];
    }

    try {
      const raw = storage.getItem(this.storageKey);
      if (!raw) {
        return [];
      }

      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }

      return parsed.filter(isValidDeckRecord).map(cloneDeck);
    } catch {
      return [];
    }
  }

  private writeAllRaw(decks: Deck[]): void {
    const storage = this.getStorage();
    if (!storage) {
      return;
    }

    try {
      storage.setItem(this.storageKey, JSON.stringify(decks));
    } catch {
      // Ignorera lagringsfel (t.ex. quota exceeded eller blockerat privat läge)
    }
  }

  listDecks(): Deck[] {
    return sortDecksByUpdatedDesc(this.readAllRaw());
  }

  getDeck(id: string): Deck | null {
    const found = this.readAllRaw().find((deck) => deck.id === id);
    return found ? cloneDeck(found) : null;
  }

  createDeck(input: CreateDeckInput): Deck {
    const trimmedName = input.name.trim();
    if (!trimmedName) {
      throw new Error("Decknamn får inte vara tomt.");
    }

    const now = new Date().toISOString();
    const newDeck: Deck = {
      id: generateId(),
      name: trimmedName,
      description: (input.description ?? "").trim(),
      format: input.format,
      cards: [],
      createdAt: now,
      updatedAt: now,
      schemaVersion: DECK_SCHEMA_VERSION,
    };

    const decks = this.readAllRaw();
    decks.push(newDeck);
    this.writeAllRaw(decks);

    return cloneDeck(newDeck);
  }

  updateDeck(id: string, updater: UpdateDeckInput): Deck | null {
    const decks = this.readAllRaw();
    const index = decks.findIndex((deck) => deck.id === id);
    if (index === -1) {
      return null;
    }

    const existing = decks[index];
    const nextName =
      updater.name !== undefined ? updater.name.trim() : existing.name;
    if (!nextName) {
      throw new Error("Decknamn får inte vara tomt.");
    }

    const updatedDeck: Deck = {
      ...existing,
      name: nextName,
      description:
        updater.description !== undefined
          ? updater.description.trim()
          : existing.description,
      format: updater.format ?? existing.format,
      cards:
        updater.cards !== undefined
          ? cloneDeck({ ...existing, cards: updater.cards }).cards
          : existing.cards,
      updatedAt: new Date().toISOString(),
    };

    decks[index] = updatedDeck;
    this.writeAllRaw(decks);

    return cloneDeck(updatedDeck);
  }

  duplicateDeck(id: string): Deck | null {
    const decks = this.readAllRaw();
    const original = decks.find((deck) => deck.id === id);
    if (!original) {
      return null;
    }

    const now = new Date().toISOString();
    const clonedOriginal = cloneDeck(original);
    const copy: Deck = {
      ...clonedOriginal,
      id: generateId(),
      name: `${original.name} (Kopia)`,
      createdAt: now,
      updatedAt: now,
      schemaVersion: DECK_SCHEMA_VERSION,
    };

    decks.push(copy);
    this.writeAllRaw(decks);

    return cloneDeck(copy);
  }

  deleteDeck(id: string): boolean {
    const decks = this.readAllRaw();
    const nextDecks = decks.filter((deck) => deck.id !== id);
    if (nextDecks.length === decks.length) {
      return false;
    }

    this.writeAllRaw(nextDecks);
    return true;
  }
}

export const localStorageDeckRepository = new LocalStorageDeckRepository();
