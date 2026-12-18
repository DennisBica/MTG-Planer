"use client";

import { useState } from "react";
import Image from "next/image";
import { Plus, RefreshCw } from "lucide-react";
import { ManaCost } from "@/components/cards/ManaCost";
import { Modal } from "@/components/ui/Modal";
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
    className: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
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
    className: "bg-surface-elevated text-muted-foreground border-border-subtle",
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

  if (!card) return null;

  const faceIndex = faceState.cardId === card.scryfallId ? faceState.index : 0;
  const faces = card.cardFaces;
  const hasMultipleFaces = Boolean(faces && faces.length > 1);
  const activeFace = hasMultipleFaces
    ? faces![faceIndex % faces!.length]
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
    if (!faces || faces.length < 2) return;
    setFaceState({
      cardId: card.scryfallId,
      index: (faceIndex + 1) % faces.length,
    });
  };

  return (
    <Modal
      open
      onClose={onClose}
      labelledBy="card-detail-title"
      closeLabel="Stäng kortdetaljer"
      maxWidthClass="max-w-4xl"
    >
      <div className="grid gap-6 md:grid-cols-[270px_1fr]">
        <div className="flex flex-col items-center gap-2.5">
          <div className="relative aspect-[488/680] w-full max-w-[270px] overflow-hidden rounded-[4.75%/3.5%] bg-surface-elevated shadow-lg">
            {displayImage ? (
              <Image
                src={displayImage}
                alt={displayName}
                fill
                unoptimized
                sizes="270px"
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
              className="inline-flex h-9 w-full max-w-[270px] items-center justify-center gap-2 rounded-md border border-border-subtle bg-surface-elevated px-3 text-xs font-medium text-foreground transition-colors hover:border-accent/50 hover:text-accent"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                Vänd kort ({(faceIndex % faces!.length) + 1}/{faces!.length})
              </span>
            </button>
          )}

          {onAddCard && (
            <button
              type="button"
              onClick={() => onAddCard(card)}
              className="inline-flex h-9 w-full max-w-[270px] items-center justify-center gap-1.5 rounded-md bg-accent px-3.5 text-xs font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{addButtonLabel}</span>
            </button>
          )}
        </div>

        <div className="flex flex-col gap-4 pr-6">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2
                id="card-detail-title"
                className="text-lg font-semibold tracking-tight text-foreground sm:text-xl"
              >
                {displayName}
              </h2>
              <ManaCost manaCost={displayManaCost} size="md" />
            </div>
            <p className="mt-1 text-xs font-medium text-muted-foreground">
              {displayTypeLine}
            </p>
          </div>

          <div className="rounded-lg border border-border-subtle bg-background/60 p-3.5">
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
                <p className="mt-3 text-right font-mono text-sm font-semibold tabular-nums text-foreground">
                  {activeFace.power}/{activeFace.toughness}
                </p>
              )}

            {activeFace?.loyalty !== undefined && (
              <p className="mt-3 text-right font-mono text-sm font-semibold tabular-nums text-foreground">
                Loyalty: {activeFace.loyalty}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums text-muted-foreground">
            <span>
              <strong className="font-medium text-foreground">Set:</strong>{" "}
              {card.setName} ({card.setCode.toUpperCase()} #{card.collectorNumber}
              )
            </span>
            <span>
              <strong className="font-medium text-foreground">Rarity:</strong>{" "}
              {RARITY_LABELS[card.rarity] ?? card.rarity}
            </span>
            <span>
              <strong className="font-medium text-foreground">Mana Value:</strong>{" "}
              <span className="font-mono">{card.cmc}</span>
            </span>
          </div>

          <div>
            <h3 className="mb-2 text-xs font-medium text-muted-foreground">
              Format-legalitet
            </h3>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {DISPLAY_FORMATS.map((fmt) => {
                const status: LegalityStatus =
                  card.legalities[fmt] ?? "not_legal";
                const meta = LEGALITY_META[status] ?? LEGALITY_META.not_legal;

                return (
                  <div
                    key={fmt}
                    className="flex items-center justify-between gap-2 rounded-md border border-border-subtle bg-background/50 px-2.5 py-1.5 text-xs"
                  >
                    <span className="truncate font-medium text-foreground">
                      {DECK_FORMAT_LABELS[fmt].replace(" / EDH", "")}
                    </span>
                    <span
                      className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-medium ${meta.className}`}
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
    </Modal>
  );
}
