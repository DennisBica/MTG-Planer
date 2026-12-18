"use client";

import { useState } from "react";
import { X } from "lucide-react";
import type { ValidationIssue } from "@/lib/legality/validate-deck";
import { DEFAULT_CUSTOM_CATEGORIES } from "@/types/mtg";

const SHORT_ISSUE_LABELS: Record<string, string> = {
  CARD_BANNED: "Banned",
  CARD_NOT_LEGAL: "Ej legal",
  CARD_RESTRICTED_LIMIT: "Restricted",
  COPY_LIMIT_EXCEEDED: "För många",
  COLOR_IDENTITY_VIOLATION: "Fel färg",
  INVALID_COMMANDER: "Ogiltig Commander",
};

export function getShortIssueLabel(issues?: ValidationIssue[]): string | null {
  if (!issues || issues.length === 0) return null;
  return SHORT_ISSUE_LABELS[issues[0].code] ?? "Ej legal";
}

interface CardCategoryEditorProps {
  cardName: string;
  currentCategory?: string;
  availableCategories: string[];
  onSelectCategory: (category?: string) => void;
  onClose: () => void;
}

export function CardCategoryEditor({
  cardName,
  currentCategory,
  availableCategories,
  onSelectCategory,
  onClose,
}: CardCategoryEditorProps) {
  const [customInput, setCustomInput] = useState(currentCategory ?? "");

  const categoryChoices = Array.from(
    new Set([...DEFAULT_CUSTOM_CATEGORIES, ...availableCategories])
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSelectCategory(customInput);
    onClose();
  };

  return (
    <div className="space-y-2 rounded-md border border-border-subtle bg-surface p-2 shadow-lg">
      <div className="flex flex-wrap gap-1">
        {categoryChoices.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              onSelectCategory(cat);
              onClose();
            }}
            className={`rounded border px-2 py-0.5 text-[11px] transition-colors ${
              currentCategory === cat
                ? "border-accent bg-accent font-semibold text-accent-foreground"
                : "border-border-subtle bg-background text-muted-foreground hover:border-accent/50 hover:text-foreground"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
        <input
          type="text"
          value={customInput}
          onChange={(e) => setCustomInput(e.target.value)}
          placeholder="Egen kategori (t.ex. Combo)..."
          aria-label={`Egen kategori för ${cardName}`}
          className="min-w-0 flex-1 rounded border border-border-subtle bg-background px-2 py-1 text-xs text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none"
        />
        <button
          type="submit"
          className="rounded bg-accent px-2 py-1 text-xs font-semibold text-accent-foreground hover:bg-accent-hover"
        >
          Spara
        </button>
        {currentCategory && (
          <button
            type="button"
            onClick={() => {
              onSelectCategory(undefined);
              onClose();
            }}
            className="rounded border border-border-subtle px-2 py-1 text-xs text-muted-foreground hover:text-foreground"
          >
            Rensa
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label="Stäng kategoriväljare"
          className="rounded p-1 text-muted-foreground hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}
