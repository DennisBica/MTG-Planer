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

/** Lagringskontrakt för decks (LocalStorage i Fas 1, utbytbart i Fas 2). */
export interface DeckRepository {
  listDecks(): Deck[];
  getDeck(id: string): Deck | null;
  createDeck(input: CreateDeckInput): Deck;
  updateDeck(id: string, updater: UpdateDeckInput): Deck | null;
  duplicateDeck(id: string): Deck | null;
  deleteDeck(id: string): boolean;
}

const VALID_FORMATS = new Set<string>(DECK_FORMATS);

function clone<T>(value: T): T {
  return structuredClone(value);
}

function generateId(): string {
  return globalThis.crypto?.randomUUID?.() ??
    `deck-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function isValidDeck(value: unknown): value is Deck {
  if (typeof value !== "object" || value === null) return false;
  const d = value as Record<string, unknown>;
  return (
    typeof d.id === "string" &&
    d.id.length > 0 &&
    typeof d.name === "string" &&
    typeof d.description === "string" &&
    typeof d.format === "string" &&
    VALID_FORMATS.has(d.format) &&
    Array.isArray(d.cards) &&
    typeof d.createdAt === "string" &&
    typeof d.updatedAt === "string" &&
    d.schemaVersion === DECK_SCHEMA_VERSION
  );
}

export class LocalStorageDeckRepository implements DeckRepository {
  constructor(private readonly storageKey: string = DECKS_STORAGE_KEY) {}

  private getStorage(): Storage | null {
    if (typeof window === "undefined") return null;
    try {
      return window.localStorage ?? null;
    } catch {
      return null;
    }
  }

  private readAll(): Deck[] {
    const storage = this.getStorage();
    if (!storage) return [];

    try {
      const raw = storage.getItem(this.storageKey);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter(isValidDeck).map(clone) : [];
    } catch {
      return [];
    }
  }

  private writeAll(decks: Deck[]): void {
    const storage = this.getStorage();
    if (!storage) return;
    try {
      storage.setItem(this.storageKey, JSON.stringify(decks));
    } catch {
      // Ignorera lagringsfel (t.ex. full kvot eller blockerat privat läge)
    }
  }

  listDecks(): Deck[] {
    return this.readAll().sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );
  }

  getDeck(id: string): Deck | null {
    const found = this.readAll().find((deck) => deck.id === id);
    return found ? clone(found) : null;
  }

  createDeck(input: CreateDeckInput): Deck {
    const name = input.name.trim();
    if (!name) throw new Error("Decknamn får inte vara tomt.");

    const now = new Date().toISOString();
    const deck: Deck = {
      id: generateId(),
      name,
      description: (input.description ?? "").trim(),
      format: input.format,
      cards: [],
      createdAt: now,
      updatedAt: now,
      schemaVersion: DECK_SCHEMA_VERSION,
    };

    const decks = this.readAll();
    decks.push(deck);
    this.writeAll(decks);
    return clone(deck);
  }

  updateDeck(id: string, updater: UpdateDeckInput): Deck | null {
    const decks = this.readAll();
    const index = decks.findIndex((deck) => deck.id === id);
    if (index === -1) return null;

    const existing = decks[index];
    const name = updater.name !== undefined ? updater.name.trim() : existing.name;
    if (!name) throw new Error("Decknamn får inte vara tomt.");

    const updated: Deck = {
      ...existing,
      name,
      description:
        updater.description !== undefined
          ? updater.description.trim()
          : existing.description,
      format: updater.format ?? existing.format,
      cards: updater.cards !== undefined ? clone(updater.cards) : existing.cards,
      updatedAt: new Date().toISOString(),
    };

    decks[index] = updated;
    this.writeAll(decks);
    return clone(updated);
  }

  duplicateDeck(id: string): Deck | null {
    const decks = this.readAll();
    const original = decks.find((deck) => deck.id === id);
    if (!original) return null;

    const now = new Date().toISOString();
    const copy: Deck = {
      ...clone(original),
      id: generateId(),
      name: `${original.name} (Kopia)`,
      createdAt: now,
      updatedAt: now,
      schemaVersion: DECK_SCHEMA_VERSION,
    };

    decks.push(copy);
    this.writeAll(decks);
    return clone(copy);
  }

  deleteDeck(id: string): boolean {
    const decks = this.readAll();
    const remaining = decks.filter((deck) => deck.id !== id);
    if (remaining.length === decks.length) return false;
    this.writeAll(remaining);
    return true;
  }
}

export const localStorageDeckRepository = new LocalStorageDeckRepository();
