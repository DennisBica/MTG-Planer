"use client";

import { useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";
import type { Deck } from "@/types/mtg";

interface DeleteDeckModalProps {
  deck: Deck | null;
  onCancel: () => void;
  onConfirm: (deckId: string) => void;
}

export function DeleteDeckModal({
  deck,
  onCancel,
  onConfirm,
}: DeleteDeckModalProps) {
  useEffect(() => {
    if (!deck) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCancel();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [deck, onCancel]);

  if (!deck) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-deck-modal-title"
      onClick={onCancel}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-border-subtle bg-surface p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onCancel}
          aria-label="Stäng dialog"
          className="absolute right-4 top-4 rounded-lg p-2 text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-foreground"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500/15 text-red-400 ring-1 ring-red-500/30">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="delete-deck-modal-title"
              className="text-lg font-bold text-foreground"
            >
              Ta bort deck?
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Är du säker på att du vill ta bort{" "}
              <strong className="text-foreground">{deck.name}</strong>? Denna
              åtgärd går inte att ångra.
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-border-subtle bg-surface-elevated px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-foreground/30"
          >
            Avbryt
          </button>
          <button
            type="button"
            onClick={() => onConfirm(deck.id)}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-500"
          >
            Ta bort deck
          </button>
        </div>
      </div>
    </div>
  );
}
