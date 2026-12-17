"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  DECKS_STORAGE_KEY,
  localStorageDeckRepository,
  type CreateDeckInput,
  type UpdateDeckInput,
} from "@/lib/storage/deck-repository";
import type { Deck } from "@/types/mtg";

const EMPTY_DECKS: Deck[] = [];
const listeners = new Set<() => void>();

let cachedRaw: string | null | undefined = undefined;
let cachedDecks: Deck[] = EMPTY_DECKS;

function emitDecksChanged(): void {
  cachedRaw = undefined;
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === DECKS_STORAGE_KEY) {
      emitDecksChanged();
    }
  };

  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function getClientSnapshot(): Deck[] {
  if (typeof window === "undefined") {
    return EMPTY_DECKS;
  }

  let currentRaw: string | null = null;
  try {
    currentRaw = window.localStorage.getItem(DECKS_STORAGE_KEY);
  } catch {
    return EMPTY_DECKS;
  }

  if (currentRaw !== cachedRaw) {
    cachedRaw = currentRaw;
    cachedDecks = localStorageDeckRepository.listDecks();
  }

  return cachedDecks;
}

function getServerSnapshot(): Deck[] {
  return EMPTY_DECKS;
}

export function useDecks() {
  const decks = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  const createDeck = useCallback((input: CreateDeckInput): Deck => {
    const created = localStorageDeckRepository.createDeck(input);
    emitDecksChanged();
    return created;
  }, []);

  const updateDeck = useCallback(
    (id: string, updater: UpdateDeckInput): Deck | null => {
      const updated = localStorageDeckRepository.updateDeck(id, updater);
      emitDecksChanged();
      return updated;
    },
    []
  );

  const duplicateDeck = useCallback((id: string): Deck | null => {
    const copy = localStorageDeckRepository.duplicateDeck(id);
    emitDecksChanged();
    return copy;
  }, []);

  const deleteDeck = useCallback((id: string): boolean => {
    const removed = localStorageDeckRepository.deleteDeck(id);
    emitDecksChanged();
    return removed;
  }, []);

  return {
    decks,
    createDeck,
    updateDeck,
    duplicateDeck,
    deleteDeck,
  };
}

export function useDeck(id: string): Deck | null {
  const decks = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );
  return decks.find((deck) => deck.id === id) ?? null;
}
