"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import type { DeckValidationResult } from "@/lib/legality/validate-deck";
import { DECK_FORMAT_LABELS, type DeckFormat } from "@/types/mtg";

interface DeckLegalityPanelProps {
  validation: DeckValidationResult;
  legalFormats: DeckFormat[];
}

export function DeckLegalityPanel({
  validation,
  legalFormats,
}: DeckLegalityPanelProps) {
  const [expanded, setExpanded] = useState(!validation.isLegal);

  const formatLabel = DECK_FORMAT_LABELS[validation.format];
  const otherLegalFormats = legalFormats.filter(
    (fmt) => fmt !== validation.format
  );

  return (
    <div
      className={`rounded-xl border p-4 ${
        validation.isLegal
          ? "border-emerald-500/30 bg-emerald-500/5"
          : "border-red-500/30 bg-red-500/5"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {validation.isLegal ? (
            <CheckCircle2
              className="h-5 w-5 shrink-0 text-emerald-400"
              aria-hidden="true"
            />
          ) : (
            <AlertCircle
              className="h-5 w-5 shrink-0 text-red-400"
              aria-hidden="true"
            />
          )}

          <div>
            <p
              className={`text-sm font-semibold ${
                validation.isLegal ? "text-emerald-300" : "text-red-300"
              }`}
            >
              {validation.isLegal
                ? `Legalt i ${formatLabel}`
                : `Ej legalt i ${formatLabel} (${validation.issues.length} problem)`}
            </p>
            {validation.format === "casual" && (
              <p className="text-xs text-muted-foreground">
                Casual har inga hårda storleks- eller bannlysningskrav.
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-accent/50"
        >
          <span>{expanded ? "Dölj detaljer" : "Visa detaljer"}</span>
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {expanded && (
        <div className="mt-3 space-y-3 border-t border-border-subtle/70 pt-3">
          {validation.issues.length > 0 && (
            <ul className="space-y-1.5 text-xs text-red-200">
              {validation.issues.map((issue, idx) => (
                <li
                  key={`${issue.code}-${issue.cardName ?? idx}`}
                  className="flex items-start gap-2"
                >
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-red-400" />
                  <span>{issue.message}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-medium text-muted-foreground">
              Även legalt i:
            </span>
            {otherLegalFormats.length > 0 ? (
              otherLegalFormats.map((fmt) => (
                <span
                  key={fmt}
                  className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-medium text-emerald-300"
                >
                  {DECK_FORMAT_LABELS[fmt].replace(" / EDH", "")}
                </span>
              ))
            ) : (
              <span className="text-muted-foreground">
                Inga andra tävlingsformat just nu
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
