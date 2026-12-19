"use client";

import { useState } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  Crown,
  Eye,
  Minus,
  Plus,
  Tag,
  Trash2,
} from "lucide-react";
import { ManaCost } from "@/components/cards/ManaCost";
import {
  CardCategoryEditor,
  getShortIssueLabel,
} from "@/components/deckbuilder/CardCategoryEditor";
import type { ValidationIssue } from "@/lib/legality/validate-deck";
import {
  BOARD_ZONES,
  BOARD_ZONE_LABELS,
  type BoardZone,
  type DeckCard,
  type DeckFormat,
  type MtgCard,
} from "@/types/mtg";

interface VisualCardItemProps {
  entry: DeckCard;
  deckFormat: DeckFormat;
  availableCategories: string[];
  issues?: ValidationIssue[];
  stacked?: boolean;
  onPreview: (card: MtgCard) => void;
  onInspect: (card: MtgCard) => void;
  onChangeQuantity: (nextQuantity: number) => void;
  onMoveBoard: (toBoard: BoardZone) => void;
  onSetCategory: (category?: string) => void;
}

function VisualCardItem({
  entry,
  deckFormat,
  availableCategories,
  issues,
  stacked = false,
  onPreview,
  onInspect,
  onChangeQuantity,
  onMoveBoard,
  onSetCategory,
}: VisualCardItemProps) {
  const [editingCategory, setEditingCategory] = useState(false);

  const imageUrl =
    entry.card.imageUris?.normal ?? entry.card.imageUris?.small ?? null;
  const issueBadgeText = getShortIssueLabel(issues);
  const hasIssues = Boolean(issueBadgeText);

  return (
    <li
      onMouseEnter={() => onPreview(entry.card)}
      className={`group relative transition-[z-index] ${
        stacked ? "-mt-[120%]" : ""
      } ${editingCategory ? "z-40" : "hover:z-30 focus-within:z-30"}`}
    >
      {/* Kort + flytande meny lyfts ihop vid hover/fokus så hela kortets art och kontroller syns ovanpå stapeln */}
      <div
        className={`relative rounded-[4.75%/3.5%] transition-all duration-150 ease-out ${
          editingCategory
            ? "-translate-y-2 scale-[1.06] shadow-2xl ring-1 ring-accent/75"
            : "group-hover:-translate-y-2 group-hover:scale-[1.08] group-hover:shadow-2xl group-hover:ring-1 group-hover:ring-accent/70 group-focus-within:-translate-y-2 group-focus-within:scale-[1.08] group-focus-within:shadow-2xl group-focus-within:ring-1 group-focus-within:ring-accent/70"
        }`}
      >
        <button
          type="button"
          onFocus={() => onPreview(entry.card)}
          onClick={() => onInspect(entry.card)}
          className={`relative block aspect-[488/680] w-full overflow-hidden rounded-[4.75%/3.5%] bg-surface-elevated text-left shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            hasIssues ? "ring-2 ring-red-500/75" : ""
          }`}
        >
          {imageUrl ? (
            <>
              <Image
                src={imageUrl}
                alt={entry.card.name}
                fill
                unoptimized
                sizes="(max-width: 640px) 160px, 184px"
                className="object-cover"
              />
              <span className="sr-only">{entry.card.name}</span>
            </>
          ) : (
            <div className="flex h-full flex-col justify-between border border-border-subtle bg-surface p-2">
              <div className="space-y-1">
                <div className="flex items-start justify-between gap-1">
                  <span className="line-clamp-1 text-[11px] font-semibold text-foreground">
                    {entry.card.name}
                  </span>
                  <ManaCost manaCost={entry.card.manaCost} size="sm" />
                </div>
                <p className="line-clamp-2 text-[10px] text-muted-foreground">
                  {entry.card.typeLine}
                </p>
              </div>
              {entry.card.oracleText && (
                <p className="line-clamp-4 text-[10px] leading-snug text-muted-foreground/90">
                  {entry.card.oracleText}
                </p>
              )}
            </div>
          )}

          {/* Antals-badge (syns i namnbården även i tät Arena-stapel) */}
          {entry.quantity > 1 && (
            <span className="pointer-events-none absolute right-1 top-1 rounded bg-black/85 px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums text-white shadow ring-1 ring-white/15">
              ×{entry.quantity}
            </span>
          )}

          {/* Varningsetikett */}
          {hasIssues && issueBadgeText && (
            <span
              title={issues!.map((i) => i.message).join(" • ")}
              className="pointer-events-none absolute left-1 top-1 inline-flex items-center gap-0.5 rounded bg-red-950/90 px-1 py-0.5 text-[9px] font-semibold text-red-200 shadow ring-1 ring-red-500/60"
            >
              <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
              <span>{issueBadgeText}</span>
            </span>
          )}
        </button>

        {/* Kompakt snabbmeny som lyfts fram på kortet vid hover/fokus */}
        <div
          className={`absolute inset-x-1.5 bottom-1.5 z-20 space-y-1 rounded-md border border-border-subtle/90 bg-background/95 p-1.5 shadow-xl backdrop-blur-xs transition-opacity duration-150 ${
            editingCategory
              ? "pointer-events-auto opacity-100"
              : "pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100"
          }`}
        >
          <div className="flex items-center justify-between gap-0.5">
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => onChangeQuantity(entry.quantity - 1)}
                aria-label={`Minska antal för ${entry.card.name}`}
                title="Minska antal"
                className="rounded p-1 text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-foreground"
              >
                <Minus className="h-3 w-3" aria-hidden="true" />
              </button>
              <span className="min-w-4 text-center font-mono text-[11px] font-semibold tabular-nums text-foreground">
                {entry.quantity}
              </span>
              <button
                type="button"
                onClick={() => onChangeQuantity(entry.quantity + 1)}
                aria-label={`Öka antal för ${entry.card.name}`}
                title="Öka antal"
                className="rounded p-1 text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-foreground"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>

            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setEditingCategory((prev) => !prev)}
                aria-label={`Kategori för ${entry.card.name}`}
                title={
                  entry.customCategory
                    ? `Kategori: ${entry.customCategory}`
                    : "Sätt kategori"
                }
                className={`rounded p-1 transition-colors hover:bg-surface-elevated ${
                  entry.customCategory
                    ? "text-accent"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Tag className="h-3 w-3" aria-hidden="true" />
              </button>

              {deckFormat === "commander" && entry.board !== "commander" && (
                <button
                  type="button"
                  onClick={() => onMoveBoard("commander")}
                  title="Sätt som Commander"
                  aria-label={`Sätt ${entry.card.name} som Commander`}
                  className="rounded p-1 text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-accent"
                >
                  <Crown className="h-3 w-3" aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                onClick={() => onInspect(entry.card)}
                title="Visa kortdetaljer"
                aria-label={`Detaljer för ${entry.card.name}`}
                className="rounded p-1 text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-foreground"
              >
                <Eye className="h-3 w-3" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onChangeQuantity(0)}
                aria-label={`Ta bort ${entry.card.name}`}
                title="Ta bort kort"
                className="rounded p-1 text-muted-foreground transition-colors hover:bg-red-500/15 hover:text-red-400"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          </div>

          <select
            value={entry.board}
            onChange={(e) => onMoveBoard(e.target.value as BoardZone)}
            aria-label={`Flytta ${entry.card.name} till zon`}
            className="w-full rounded border border-border-subtle bg-surface px-1.5 py-0.5 text-[10px] text-muted-foreground focus:border-accent focus:text-foreground focus:outline-none"
          >
            {BOARD_ZONES.map((zone) => (
              <option key={zone} value={zone}>
                {BOARD_ZONE_LABELS[zone]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Inline kategoriväljare under det lyfta kortet */}
      {editingCategory && (
        <div className="relative z-40 mt-2 w-56 max-w-[85vw]">
          <CardCategoryEditor
            cardName={entry.card.name}
            currentCategory={entry.customCategory}
            availableCategories={availableCategories}
            onSelectCategory={onSetCategory}
            onClose={() => setEditingCategory(false)}
          />
        </div>
      )}
    </li>
  );
}

interface ArenaLandStripProps {
  entry: DeckCard;
  availableCategories: string[];
  issues?: ValidationIssue[];
  onPreview: (card: MtgCard) => void;
  onInspect: (card: MtgCard) => void;
  onChangeQuantity: (nextQuantity: number) => void;
  onMoveBoard: (toBoard: BoardZone) => void;
  onSetCategory: (category?: string) => void;
}

function ArenaLandStrip({
  entry,
  availableCategories,
  issues,
  onPreview,
  onInspect,
  onChangeQuantity,
  onMoveBoard,
  onSetCategory,
}: ArenaLandStripProps) {
  const [editingCategory, setEditingCategory] = useState(false);

  const artUrl =
    entry.card.imageUris?.artCrop ??
    entry.card.cardFaces?.[0]?.imageUris?.artCrop ??
    entry.card.imageUris?.normal ??
    null;
  const issueBadgeText = getShortIssueLabel(issues);
  const hasIssues = Boolean(issueBadgeText);

  return (
    <li
      onMouseEnter={() => onPreview(entry.card)}
      className={`group relative ${editingCategory ? "z-40" : "hover:z-30 focus-within:z-30"}`}
    >
      <div
        className={`relative h-11 overflow-hidden rounded-md border bg-surface transition-all duration-150 ${
          hasIssues
            ? "border-red-500/70"
            : "border-border-subtle group-hover:border-accent/70"
        }`}
      >
        {artUrl && (
          <Image
            src={artUrl}
            alt=""
            fill
            unoptimized
            sizes="220px"
            className="object-cover object-center transition-transform duration-200 group-hover:scale-105"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/45 to-black/80" />

        <button
          type="button"
          onFocus={() => onPreview(entry.card)}
          onClick={() => onInspect(entry.card)}
          className="relative flex h-full w-full items-center justify-between gap-2 px-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <span className="flex min-w-0 items-center gap-1.5">
            {hasIssues && (
              <AlertTriangle
                className="h-3 w-3 shrink-0 text-red-400"
                aria-hidden="true"
              />
            )}
            <span className="truncate text-xs font-semibold text-white drop-shadow-xs">
              {entry.card.name}
            </span>
          </span>

          <span className="shrink-0 rounded bg-black/75 px-1.5 py-0.5 font-mono text-xs font-bold tabular-nums text-white ring-1 ring-white/15">
            ×{entry.quantity}
          </span>
        </button>

        {/* Snabbkontroller vid hover/fokus över land-remsan */}
        <div
          className={`absolute inset-y-1 right-1 z-20 flex items-center gap-0.5 rounded bg-background/95 px-1 shadow-lg ring-1 ring-border-subtle transition-opacity duration-150 ${
            editingCategory
              ? "pointer-events-auto opacity-100"
              : "pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100"
          }`}
        >
          <button
            type="button"
            onClick={() => onChangeQuantity(entry.quantity - 1)}
            aria-label={`Minska antal för ${entry.card.name}`}
            title="Minska antal"
            className="rounded p-1 text-muted-foreground hover:bg-surface-elevated hover:text-foreground"
          >
            <Minus className="h-3 w-3" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onChangeQuantity(entry.quantity + 1)}
            aria-label={`Öka antal för ${entry.card.name}`}
            title="Öka antal"
            className="rounded p-1 text-muted-foreground hover:bg-surface-elevated hover:text-foreground"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setEditingCategory((prev) => !prev)}
            aria-label={`Kategori för ${entry.card.name}`}
            title="Sätt kategori"
            className={`rounded p-1 hover:bg-surface-elevated ${
              entry.customCategory
                ? "text-accent"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Tag className="h-3 w-3" aria-hidden="true" />
          </button>
          <select
            value={entry.board}
            onChange={(e) => onMoveBoard(e.target.value as BoardZone)}
            aria-label={`Flytta ${entry.card.name} till zon`}
            className="max-w-14 rounded border border-border-subtle bg-surface px-1 py-0.5 text-[10px] text-muted-foreground focus:border-accent focus:text-foreground focus:outline-none"
          >
            {BOARD_ZONES.map((zone) => (
              <option key={zone} value={zone}>
                {BOARD_ZONE_LABELS[zone]}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => onInspect(entry.card)}
            aria-label={`Detaljer för ${entry.card.name}`}
            title="Visa kortdetaljer"
            className="rounded p-1 text-muted-foreground hover:bg-surface-elevated hover:text-foreground"
          >
            <Eye className="h-3 w-3" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onChangeQuantity(0)}
            aria-label={`Ta bort ${entry.card.name}`}
            title="Ta bort kort"
            className="rounded p-1 text-muted-foreground hover:bg-red-500/15 hover:text-red-400"
          >
            <Trash2 className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      </div>

      {editingCategory && (
        <div className="relative z-40 mt-1.5">
          <CardCategoryEditor
            cardName={entry.card.name}
            currentCategory={entry.customCategory}
            availableCategories={availableCategories}
            onSelectCategory={onSetCategory}
            onClose={() => setEditingCategory(false)}
          />
        </div>
      )}
    </li>
  );
}

interface DeckVisualStackProps {
  cards: DeckCard[];
  deckFormat: DeckFormat;
  availableCategories: string[];
  cardIssues?: Record<string, ValidationIssue[]>;
  layout?: "stack" | "row" | "lands";
  onPreviewCard: (card: MtgCard) => void;
  onInspectCard: (card: MtgCard) => void;
  onChangeQuantity: (
    scryfallId: string,
    board: BoardZone,
    nextQuantity: number
  ) => void;
  onMoveBoard: (
    scryfallId: string,
    fromBoard: BoardZone,
    toBoard: BoardZone
  ) => void;
  onSetCategory: (
    scryfallId: string,
    board: BoardZone,
    category?: string
  ) => void;
}

export function DeckVisualStack({
  cards,
  deckFormat,
  availableCategories,
  cardIssues,
  layout = "stack",
  onPreviewCard,
  onInspectCard,
  onChangeQuantity,
  onMoveBoard,
  onSetCategory,
}: DeckVisualStackProps) {
  if (layout === "lands") {
    return (
      <ul className="space-y-1.5">
        {cards.map((entry) => (
          <ArenaLandStrip
            key={`${entry.board}-${entry.scryfallId}`}
            entry={entry}
            availableCategories={availableCategories}
            issues={cardIssues?.[entry.card.name]}
            onPreview={onPreviewCard}
            onInspect={onInspectCard}
            onChangeQuantity={(qty) =>
              onChangeQuantity(entry.scryfallId, entry.board, qty)
            }
            onMoveBoard={(toBoard) =>
              onMoveBoard(entry.scryfallId, entry.board, toBoard)
            }
            onSetCategory={(cat) =>
              onSetCategory(entry.scryfallId, entry.board, cat)
            }
          />
        ))}
      </ul>
    );
  }

  const isStack = layout === "stack";

  return (
    <ul
      className={
        isStack
          ? "relative flex flex-col pt-1"
          : "grid grid-cols-2 gap-3 pb-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6"
      }
    >
      {cards.map((entry, index) => (
        <VisualCardItem
          key={`${entry.board}-${entry.scryfallId}`}
          entry={entry}
          deckFormat={deckFormat}
          availableCategories={availableCategories}
          issues={
            entry.board === "maybe" ? undefined : cardIssues?.[entry.card.name]
          }
          stacked={isStack && index > 0}
          onPreview={onPreviewCard}
          onInspect={onInspectCard}
          onChangeQuantity={(qty) =>
            onChangeQuantity(entry.scryfallId, entry.board, qty)
          }
          onMoveBoard={(toBoard) =>
            onMoveBoard(entry.scryfallId, entry.board, toBoard)
          }
          onSetCategory={(cat) =>
            onSetCategory(entry.scryfallId, entry.board, cat)
          }
        />
      ))}
    </ul>
  );
}
