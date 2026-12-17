"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Plus, RefreshCw, X } from "lucide-react";
import { ManaCost } from "@/components/cards/ManaCost";
import {
  DECK_FORMAT_LABELS,
  type DeckFormat,
  type LegalityStatus,
  type MtgCard,
} from "@/types/mtg";

interface CardDetailModalProps {
  card: MtgCard | null;
  onClose: () => void;
  onAddCard?: (card: MtgCard) => void;
  addButtonLabel?: string;
}

const DISPLAY_FORMATS: Exclude<DeckFormat, "casual">[] = [
  "commander",
  "standard",
  "modern",
  "pioneer",
  "pauper",
  "legacy",
  "vintage",
];

const LEGALITY_META: Record<
  LegalityStatus,
  { label: string; className: string }
> = {
  legal: {
    label: "Legal",
    className:
      "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  restricted: {
    label: "Restricted",
    className: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  banned: {
    label: "Banned",
    className: "bg-red-500/15 text-red-300 border-red-500/30",
  },
  not_legal: {
    label: "Ej legal",
    className: "bg-slate-700/40 text-slate-400 border-slate-600/40",
  },
};

const RARITY_LABELS: Record<string, string> = {
  common: "Common",
  uncommon: "Uncommon",
  rare: "Rare",
  mythic: "Mythic Rare",
  special: "Special",
  bonus: "Bonus",
};

export function CardDetailModal({
  card,
  onClose,
  onAddCard,
  addButtonLabel = "Lägg till i deck",
}: CardDetailModalProps) {
  const [faceState, setFaceState] = useState<{
    cardId: string | null;
    index: number;
  }>({ cardId: null, index: 0 });

  const faceIndex =
    card && faceState.cardId === card.scryfallId ? faceState.index : 0;

  useEffect(() => {
    if (!card) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [card, onClose]);

  if (!card) {
    return null;
  }

  const hasMultipleFaces = Boolean(
    card.cardFaces && card.cardFaces.length > 1
  );
  const activeFace = hasMultipleFaces
    ? card.cardFaces?.[faceIndex % card.cardFaces.length]
    : undefined;

  const displayName = activeFace?.name ?? card.name;
  const displayManaCost = activeFace ? activeFace.manaCost : card.manaCost;
  const displayTypeLine = activeFace?.typeLine || card.typeLine;
  const displayOracleText = activeFace ? activeFace.oracleText : card.oracleText;
  const displayImage =
    activeFace?.imageUris?.large ??
    activeFace?.imageUris?.normal ??
    card.imageUris?.large ??
    card.imageUris?.normal ??
    null;

  const handleFlip = () => {
    if (!card.cardFaces || card.cardFaces.length < 2) {
      return;
    }
    const nextIndex = (faceIndex + 1) % card.cardFaces.length;
    setFaceState({ cardId: card.scryfallId, index: nextIndex });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="card-detail-title"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-border-subtle bg-surface p-5 shadow-2xl sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Stäng kortdetaljer"
          className="absolute right-4 top-4 rounded-lg p-2 text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-foreground"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="grid gap-6 md:grid-cols-[280px_1fr]">
          <div className="flex flex-col items-center gap-3">
            <div className="relative aspect-[488/680] w-full max-w-[280px] overflow-hidden rounded-xl border border-border-subtle bg-surface-elevated">
              {displayImage ? (
                <Image
                  src={displayImage}
                  alt={displayName}
                  fill
                  unoptimized
                  sizes="280px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center p-4 text-center text-sm text-muted-foreground">
                  Ingen bild tillgänglig
                </div>
              )}
            </div>

            {hasMultipleFaces && (
              <button
                type="button"
                onClick={handleFlip}
                className="inline-flex w-full max-w-[280px] items-center justify-center gap-2 rounded-lg border border-border-subtle bg-surface-elevated px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:border-accent/50 hover:text-accent"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>
                  Vänd kort ({(faceIndex % card.cardFaces!.length) + 1}/
                  {card.cardFaces!.length})
                </span>
              </button>
            )}

            {onAddCard && (
              <button
                type="button"
                onClick={() => onAddCard(card)}
                className="inline-flex w-full max-w-[280px] items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{addButtonLabel}</span>
              </button>
            )}
          </div>

          <div className="flex flex-col gap-4 pr-6">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h2
                  id="card-detail-title"
                  className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
                >
                  {displayName}
                </h2>
                <ManaCost manaCost={displayManaCost} size="md" />
              </div>
              <p className="mt-1 text-sm font-medium text-muted-foreground">
                {displayTypeLine}
              </p>
            </div>

            <div className="rounded-xl border border-border-subtle bg-background/70 p-4">
              {displayOracleText ? (
                <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
                  {displayOracleText}
                </p>
              ) : (
                <p className="text-sm italic text-muted-foreground">
                  Ingen regeltext.
                </p>
              )}

              {activeFace?.power !== undefined &&
                activeFace?.toughness !== undefined && (
                  <p className="mt-3 text-right font-mono text-sm font-bold text-foreground">
                    {activeFace.power}/{activeFace.toughness}
                  </p>
                )}

              {activeFace?.loyalty !== undefined && (
                <p className="mt-3 text-right font-mono text-sm font-bold text-foreground">
                  Loyalty: {activeFace.loyalty}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span>
                <strong className="text-foreground">Set:</strong> {card.setName}{" "}
                ({card.setCode.toUpperCase()} #{card.collectorNumber})
              </span>
              <span>
                <strong className="text-foreground">Rarity:</strong>{" "}
                {RARITY_LABELS[card.rarity] ?? card.rarity}
              </span>
              <span>
                <strong className="text-foreground">Mana Value:</strong>{" "}
                {card.cmc}
              </span>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Format-legalitet
              </h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {DISPLAY_FORMATS.map((fmt) => {
                  const status: LegalityStatus =
                    card.legalities[fmt] ?? "not_legal";
                  const meta = LEGALITY_META[status] ?? LEGALITY_META.not_legal;

                  return (
                    <div
                      key={fmt}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border-subtle bg-background/50 px-2.5 py-1.5 text-xs"
                    >
                      <span className="truncate font-medium text-foreground">
                        {DECK_FORMAT_LABELS[fmt].replace(" / EDH", "")}
                      </span>
                      <span
                        className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${meta.className}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
