"use client";

import { useState } from "react";
import { AlertTriangle, Crown, Minus, Plus, Tag, Trash2, X } from "lucide-react";
import { ManaCost } from "@/components/cards/ManaCost";
import type { ValidationIssue } from "@/lib/legality/validate-deck";
import {
  BOARD_ZONES,
  BOARD_ZONE_LABELS,
  DEFAULT_CUSTOM_CATEGORIES,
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

const SHORT_ISSUE_LABELS: Record<string, string> = {
  CARD_BANNED: "Banned",
  CARD_NOT_LEGAL: "Ej legal",
  CARD_RESTRICTED_LIMIT: "Restricted",
  COPY_LIMIT_EXCEEDED: "För många",
  COLOR_IDENTITY_VIOLATION: "Fel färg",
  INVALID_COMMANDER: "Ogiltig Commander",
};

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
  const [customInput, setCustomInput] = useState(entry.customCategory ?? "");

  const categoryChoices = Array.from(
    new Set([...DEFAULT_CUSTOM_CATEGORIES, ...availableCategories])
  );

  const saveCustomCategory = (e: React.FormEvent) => {
    e.preventDefault();
    onSetCategory(customInput);
    setEditingCategory(false);
  };

  const hasIssues = Boolean(issues && issues.length > 0);
  const issueBadgeText = hasIssues
    ? SHORT_ISSUE_LABELS[issues![0].code] ?? "Ej legal"
    : null;

  return (
    <li
      onMouseEnter={() => onPreview(entry.card)}
      className={`rounded-lg border px-2.5 py-2 transition-colors hover:bg-surface-elevated/70 ${
        hasIssues
          ? "border-red-500/35 bg-red-500/5 hover:border-red-500/60"
          : "border-transparent bg-background/60 hover:border-border-subtle"
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        {/* Antal (- / qty / +) */}
        <div className="inline-flex items-center rounded-md border border-border-subtle bg-surface">
          <button
            type="button"
            onClick={() => onChangeQuantity(entry.quantity - 1)}
            aria-label={`Minska antal för ${entry.card.name}`}
            className="p-1 text-muted-foreground transition-colors hover:text-foreground"
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <span className="min-w-6 text-center font-mono text-xs font-bold text-foreground">
            {entry.quantity}
          </span>
          <button
            type="button"
            onClick={() => onChangeQuantity(entry.quantity + 1)}
            aria-label={`Öka antal för ${entry.card.name}`}
            className="p-1 text-muted-foreground transition-colors hover:text-foreground"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Kortnamn + Mana Cost */}
        <button
          type="button"
          onFocus={() => onPreview(entry.card)}
          onClick={() => onInspect(entry.card)}
          className="min-w-0 flex-1 truncate text-left text-sm font-medium text-foreground transition-colors hover:text-accent"
        >
          {entry.card.name}
        </button>

        <ManaCost manaCost={entry.card.manaCost} size="sm" />

        {hasIssues && issueBadgeText && (
          <span
            title={issues!.map((i) => i.message).join(" • ")}
            className="inline-flex items-center gap-1 rounded-full border border-red-500/40 bg-red-500/15 px-2 py-0.5 text-[10px] font-semibold text-red-300"
          >
            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
            <span>{issueBadgeText}</span>
          </span>
        )}

        {/* Kategori-knapp */}
        <button
          type="button"
          onClick={() => {
            setCustomInput(entry.customCategory ?? "");
            setEditingCategory((prev) => !prev);
          }}
          aria-label={`Kategori för ${entry.card.name}`}
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors ${
            entry.customCategory
              ? "border-accent/40 bg-accent/15 text-accent"
              : "border-border-subtle bg-surface text-muted-foreground hover:text-foreground"
          }`}
        >
          <Tag className="h-3 w-3" aria-hidden="true" />
          <span>{entry.customCategory ?? "Kategori"}</span>
        </button>

        {/* Snabbknapp: Sätt som Commander */}
        {deckFormat === "commander" && entry.board !== "commander" && (
          <button
            type="button"
            onClick={() => onMoveBoard("commander")}
            title="Sätt som Commander"
            aria-label={`Sätt ${entry.card.name} som Commander`}
            className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent/15 hover:text-accent"
          >
            <Crown className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}

        {/* Flytta mellan zoner */}
        <select
          value={entry.board}
          onChange={(e) => onMoveBoard(e.target.value as BoardZone)}
          aria-label={`Flytta ${entry.card.name} till zon`}
          className="rounded-md border border-border-subtle bg-surface px-1.5 py-1 text-[11px] text-muted-foreground focus:border-accent focus:text-foreground focus:outline-none"
        >
          {BOARD_ZONES.map((zone) => (
            <option key={zone} value={zone}>
              {BOARD_ZONE_LABELS[zone]}
            </option>
          ))}
        </select>

        {/* Ta bort */}
        <button
          type="button"
          onClick={() => onChangeQuantity(0)}
          aria-label={`Ta bort ${entry.card.name}`}
          title="Ta bort kort"
          className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-red-500/15 hover:text-red-400"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Inline kategoriväljare */}
      {editingCategory && (
        <div className="mt-2.5 space-y-2 rounded-lg border border-border-subtle bg-surface p-2.5">
          <div className="flex flex-wrap gap-1.5">
            {categoryChoices.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  onSetCategory(cat);
                  setEditingCategory(false);
                }}
                className={`rounded-full border px-2 py-0.5 text-xs transition-colors ${
                  entry.customCategory === cat
                    ? "border-accent bg-accent text-accent-foreground font-semibold"
                    : "border-border-subtle bg-background text-muted-foreground hover:border-accent/50 hover:text-foreground"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <form onSubmit={saveCustomCategory} className="flex items-center gap-2">
            <input
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              placeholder="Skriv egen kategori (t.ex. Combo)..."
              aria-label={`Egen kategori för ${entry.card.name}`}
              className="flex-1 rounded-md border border-border-subtle bg-background px-2.5 py-1 text-xs text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-md bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground hover:bg-accent-hover"
            >
              Spara
            </button>
            {entry.customCategory && (
              <button
                type="button"
                onClick={() => {
                  onSetCategory(undefined);
                  setEditingCategory(false);
                }}
                className="rounded-md border border-border-subtle px-2 py-1 text-xs text-muted-foreground hover:text-foreground"
              >
                Rensa
              </button>
            )}
            <button
              type="button"
              onClick={() => setEditingCategory(false)}
              aria-label="Stäng kategoriväljare"
              className="rounded-md p-1 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>
        </div>
      )}
    </li>
  );
}
