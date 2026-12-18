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
  const [expanded, setExpanded] = useState(false);

  const formatLabel = DECK_FORMAT_LABELS[validation.format];
  const otherLegalFormats = legalFormats.filter(
    (fmt) => fmt !== validation.format
  );

  return (
    <div className="border-b border-border-subtle pb-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {validation.isLegal ? (
            <CheckCircle2
              className="h-3.5 w-3.5 shrink-0 text-emerald-400"
              aria-hidden="true"
            />
          ) : (
            <AlertCircle
              className="h-3.5 w-3.5 shrink-0 text-red-400"
              aria-hidden="true"
            />
          )}

          <span
            className={`font-medium ${
              validation.isLegal ? "text-emerald-300" : "text-red-300"
            }`}
          >
            {validation.isLegal
              ? `Legalt i ${formatLabel}`
              : `Ej legalt i ${formatLabel} (${validation.issues.length} problem)`}
          </span>

          {validation.format === "casual" && (
            <span className="text-muted-foreground">
              · Inga hårda storleks- eller bannlysningskrav
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-foreground"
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
        <div className="mt-2.5 space-y-2.5 rounded-md border border-border-subtle bg-surface/60 px-3 py-2.5">
          {validation.issues.length > 0 && (
            <ul className="space-y-1 text-red-200/90">
              {validation.issues.map((issue, idx) => (
                <li
                  key={`${issue.code}-${issue.cardName ?? idx}`}
                  className="flex items-start gap-2"
                >
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-red-400" />
                  <span>{issue.message}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-muted-foreground">Även legalt i:</span>
            {otherLegalFormats.length > 0 ? (
              otherLegalFormats.map((fmt) => (
                <span
                  key={fmt}
                  className="rounded border border-border-subtle bg-background px-1.5 py-0.5 text-[11px] font-medium text-emerald-300/90"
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
