"use client";

import { useState } from "react";
import { AlertTriangle, Crown, Minus, Plus, Tag, Trash2 } from "lucide-react";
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

interface DeckCardRowProps {
  entry: DeckCard;
  deckFormat: DeckFormat;
  availableCategories: string[];
  issues?: ValidationIssue[];
  onPreview: (card: MtgCard) => void;
  onInspect: (card: MtgCard) => void;
  onChangeQuantity: (nextQuantity: number) => void;
  onMoveBoard: (toBoard: BoardZone) => void;
  onSetCategory: (category?: string) => void;
}

export function DeckCardRow({
  entry,
  deckFormat,
  availableCategories,
  issues,
  onPreview,
  onInspect,
  onChangeQuantity,
  onMoveBoard,
  onSetCategory,
}: DeckCardRowProps) {
  const [editingCategory, setEditingCategory] = useState(false);

  const issueBadgeText = getShortIssueLabel(issues);
  const hasIssues = Boolean(issueBadgeText);

  return (
    <li
      onMouseEnter={() => onPreview(entry.card)}
      className={`group relative rounded px-1.5 py-1 transition-colors hover:bg-surface-elevated/70 ${
        hasIssues ? "border-l-2 border-red-500/70 bg-red-500/5 pl-2" : ""
      }`}
    >
      <div className="relative">
        <div className="flex items-center gap-2">
          <span className="w-5 shrink-0 text-right font-mono text-xs tabular-nums text-muted-foreground">
            {entry.quantity}
          </span>

          <button
            type="button"
            onFocus={() => onPreview(entry.card)}
            onClick={() => onInspect(entry.card)}
            className="min-w-0 flex-1 truncate text-left text-[13px] text-foreground transition-colors hover:text-accent"
          >
            {entry.card.name}
          </button>

          {entry.customCategory && (
            <span className="hidden shrink-0 text-[10px] text-accent/80 sm:inline">
              {entry.customCategory}
            </span>
          )}

          {hasIssues && issueBadgeText && (
            <span
              title={issues!.map((i) => i.message).join(" • ")}
              className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-medium text-red-300"
            >
              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
              <span>{issueBadgeText}</span>
            </span>
          )}

          <ManaCost manaCost={entry.card.manaCost} size="sm" />
        </div>

        {/* Sekundära åtgärder: synliga direkt på touch/mobil, tysta tills hover/fokus på desktop */}
        <div className="mt-1 flex flex-wrap items-center gap-1 pl-7 md:pointer-events-none md:absolute md:right-0 md:top-1/2 md:mt-0 md:-translate-y-1/2 md:flex-nowrap md:rounded-md md:border md:border-border-subtle md:bg-surface-elevated md:px-1 md:py-0.5 md:pl-1 md:opacity-0 md:shadow-md md:transition-opacity md:group-hover:pointer-events-auto md:group-hover:opacity-100 md:group-focus-within:pointer-events-auto md:group-focus-within:opacity-100">
          <button
            type="button"
            onClick={() => onChangeQuantity(entry.quantity - 1)}
            aria-label={`Minska antal för ${entry.card.name}`}
            title="Minska antal"
            className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
          >
            <Minus className="h-3 w-3" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onChangeQuantity(entry.quantity + 1)}
            aria-label={`Öka antal för ${entry.card.name}`}
            title="Öka antal"
            className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setEditingCategory((prev) => !prev)}
            aria-label={`Kategori för ${entry.card.name}`}
            title={
              entry.customCategory
                ? `Kategori: ${entry.customCategory}`
                : "Sätt kategori"
            }
            className={`rounded p-0.5 transition-colors hover:bg-background ${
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
              className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-background hover:text-accent"
            >
              <Crown className="h-3 w-3" aria-hidden="true" />
            </button>
          )}

          <select
            value={entry.board}
            onChange={(e) => onMoveBoard(e.target.value as BoardZone)}
            aria-label={`Flytta ${entry.card.name} till zon`}
            className="rounded border border-border-subtle bg-background px-1 py-0.5 text-[10px] text-muted-foreground focus:border-accent focus:text-foreground focus:outline-none"
          >
            {BOARD_ZONES.map((zone) => (
              <option key={zone} value={zone}>
                {BOARD_ZONE_LABELS[zone]}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => onChangeQuantity(0)}
            aria-label={`Ta bort ${entry.card.name}`}
            title="Ta bort kort"
            className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-red-500/15 hover:text-red-400"
          >
            <Trash2 className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Inline kategoriväljare */}
      {editingCategory && (
        <div className="mt-2">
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
