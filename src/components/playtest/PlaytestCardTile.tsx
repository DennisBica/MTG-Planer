"use client";

import Image from "next/image";
import { Eye, RefreshCw } from "lucide-react";
import type {
  PlaytestCardInstance,
  PlaytestZone,
} from "@/lib/playtest/engine";
import type { MtgCard } from "@/types/mtg";

interface PlaytestCardTileProps {
  instance: PlaytestCardInstance;
  zone: PlaytestZone;
  hasCommandZone: boolean;
  bottomingMode?: boolean;
  onPrimaryClick: () => void;
  onMove: (toZone: PlaytestZone, libraryPosition?: "top" | "bottom") => void;
  onFlip: () => void;
  onInspect: (card: MtgCard) => void;
}

export function PlaytestCardTile({
  instance,
  zone,
  hasCommandZone,
  bottomingMode = false,
  onPrimaryClick,
  onMove,
  onFlip,
  onInspect,
}: PlaytestCardTileProps) {
  const { card, tapped, faceIndex } = instance;
  const activeFace = card.cardFaces?.[faceIndex];
  const displayName = activeFace?.name ?? card.name;
  const imageUrl =
    activeFace?.imageUris?.normal ??
    card.imageUris?.normal ??
    card.imageUris?.small ??
    null;
  const isDoubleFaced = Boolean(card.cardFaces && card.cardFaces.length > 1);

  const primaryTitle =
    zone === "battlefield"
      ? tapped
        ? `Untappa ${displayName}`
        : `Tappa ${displayName}`
      : bottomingMode
        ? `Lägg ${displayName} i botten av leken`
        : `Spela ut ${displayName}`;

  return (
    <div className="flex w-28 flex-col gap-1.5 sm:w-32">
      <button
        type="button"
        onClick={onPrimaryClick}
        title={primaryTitle}
        className={`group relative aspect-[488/680] w-full overflow-hidden rounded-lg border bg-surface-elevated text-left transition-transform duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
          tapped
            ? "rotate-12 scale-95 border-amber-400/70 opacity-80"
            : bottomingMode
              ? "border-amber-400 ring-2 ring-amber-400/40 hover:-translate-y-1"
              : "border-border-subtle hover:-translate-y-0.5 hover:border-accent/60"
        }`}
      >
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={displayName}
            fill
            unoptimized
            sizes="128px"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full flex-col justify-between p-2">
            <span className="line-clamp-2 text-[11px] font-semibold text-foreground">
              {displayName}
            </span>
            <span className="line-clamp-2 text-[10px] text-muted-foreground">
              {activeFace?.typeLine ?? card.typeLine}
            </span>
          </div>
        )}

        {tapped && (
          <span className="absolute inset-x-1 bottom-1 rounded bg-black/80 py-0.5 text-center font-mono text-[9px] font-bold uppercase tracking-wider text-amber-300">
            Tapped
          </span>
        )}

        {bottomingMode && (
          <span className="absolute inset-x-1 bottom-1 rounded bg-amber-500 py-0.5 text-center text-[10px] font-bold text-stone-950">
            Lägg i botten
          </span>
        )}
      </button>

      {/* Snabbåtgärder */}
      <div className="flex flex-wrap items-center justify-between gap-1 text-[10px]">
        <select
          value=""
          aria-label={`Flytta ${displayName}`}
          onChange={(e) => {
            const val = e.target.value;
            if (!val) return;
            if (val === "library-top") onMove("library", "top");
            else if (val === "library-bottom") onMove("library", "bottom");
            else onMove(val as PlaytestZone);
          }}
          className="min-w-0 flex-1 rounded border border-border-subtle bg-background px-1 py-0.5 text-[10px] text-muted-foreground focus:border-accent focus:text-foreground focus:outline-none"
        >
          <option value="">Flytta...</option>
          {zone !== "battlefield" && (
            <option value="battlefield">Battlefield</option>
          )}
          {zone !== "hand" && <option value="hand">Hand</option>}
          {zone !== "graveyard" && <option value="graveyard">Graveyard</option>}
          {zone !== "exile" && <option value="exile">Exile</option>}
          {hasCommandZone && zone !== "commandZone" && (
            <option value="commandZone">Command Zone</option>
          )}
          <option value="library-top">Överst i Library</option>
          <option value="library-bottom">Botten av Library</option>
        </select>

        {isDoubleFaced && (
          <button
            type="button"
            onClick={onFlip}
            title="Vänd kort"
            aria-label={`Vänd ${displayName}`}
            className="rounded border border-border-subtle bg-surface p-1 text-amber-300 hover:border-accent"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
          </button>
        )}

        <button
          type="button"
          onClick={() => onInspect(card)}
          title="Visa kortdetaljer"
          aria-label={`Detaljer för ${displayName}`}
          className="rounded border border-border-subtle bg-surface p-1 text-muted-foreground hover:border-accent hover:text-foreground"
        >
          <Eye className="h-3 w-3" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
