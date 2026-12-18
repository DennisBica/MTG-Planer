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
    <div
      className={`group relative w-28 shrink-0 transition-[margin] duration-150 sm:w-32 ${
        tapped ? "mx-6 sm:mx-7" : ""
      }`}
    >
      <button
        type="button"
        onClick={onPrimaryClick}
        title={primaryTitle}
        className={`relative block aspect-[488/680] w-full overflow-hidden rounded-[4.75%/3.5%] bg-surface-elevated text-left shadow-md transition-transform duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
          tapped
            ? "rotate-90 brightness-90"
            : bottomingMode
              ? "ring-2 ring-accent hover:-translate-y-1"
              : "hover:-translate-y-0.5 hover:shadow-xl"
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

        {bottomingMode && (
          <span className="absolute inset-x-1.5 bottom-1.5 rounded bg-accent px-1.5 py-0.5 text-center text-[10px] font-semibold text-accent-foreground shadow">
            Lägg i botten
          </span>
        )}
      </button>

      {/* Diskret hover/fokus-overlay för zonbyte, DFC-vändning och kortdetaljer */}
      {!bottomingMode && (
        <div
          className={`absolute inset-x-1 z-10 flex items-center gap-1 rounded-md border border-border-subtle/80 bg-background/90 p-1 backdrop-blur-xs transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 ${
            tapped ? "bottom-5" : "bottom-1.5"
          }`}
        >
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
            className="min-w-0 flex-1 rounded bg-surface px-1 py-0.5 text-[10px] text-foreground focus:outline-none focus:ring-1 focus:ring-accent"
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
              className="rounded p-1 text-accent transition-colors hover:bg-surface-elevated"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onInspect(card)}
            title="Visa kortdetaljer"
            aria-label={`Detaljer för ${displayName}`}
            className="rounded p-1 text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-foreground"
          >
            <Eye className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
