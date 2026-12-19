"use client";

import { useEffect } from "react";
import { getPrimaryCardType } from "@/lib/deckbuilder/deck-operations";
import type { DeckCard } from "@/types/mtg";

const MAX_CONCURRENT_PRELOADS = 4;
const preloadedUrls = new Set<string>();

function collectDeckImageUrls(cards: DeckCard[]): string[] {
  const ordered = [
    ...cards.filter((c) => c.board === "commander"),
    ...cards.filter((c) => c.board === "main"),
    ...cards.filter((c) => c.board === "side" || c.board === "maybe"),
  ];

  const urls: string[] = [];
  const seen = new Set<string>();

  const pushUrl = (url?: string | null) => {
    if (!url || seen.has(url) || preloadedUrls.has(url)) return;
    seen.add(url);
    urls.push(url);
  };

  for (const entry of ordered) {
    const primary =
      entry.card.imageUris?.normal ?? entry.card.imageUris?.large ?? null;
    pushUrl(primary);

    if (getPrimaryCardType(entry.card.typeLine) === "Land") {
      const artCrop =
        entry.card.imageUris?.artCrop ??
        entry.card.cardFaces?.[0]?.imageUris?.artCrop ??
        null;
      pushUrl(artCrop);
    }
  }

  return urls;
}

/**
 * Förladdar deckets unika kortbilder tyst i små batcher i bakgrunden
 * så att webbläsarens cache gör hover-förhandsvisningen omedelbar.
 */
export function useCardImagePreload(cards?: DeckCard[]) {
  useEffect(() => {
    if (!cards || cards.length === 0 || typeof window === "undefined") return;

    const queue = collectDeckImageUrls(cards);
    if (queue.length === 0) return;

    let cancelled = false;
    let cursor = 0;
    const activeImages = new Set<HTMLImageElement>();

    const pump = () => {
      if (cancelled) return;
      while (activeImages.size < MAX_CONCURRENT_PRELOADS && cursor < queue.length) {
        const url = queue[cursor++];
        preloadedUrls.add(url);

        const img = new window.Image();
        img.decoding = "async";
        activeImages.add(img);

        const done = () => {
          img.onload = null;
          img.onerror = null;
          activeImages.delete(img);
          pump();
        };

        img.onload = done;
        img.onerror = done;
        img.src = url;
      }
    };

    pump();

    return () => {
      cancelled = true;
      for (const img of activeImages) {
        img.onload = null;
        img.onerror = null;
      }
      activeImages.clear();
    };
  }, [cards]);
}
