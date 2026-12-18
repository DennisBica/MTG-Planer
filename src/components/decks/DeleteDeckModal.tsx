"use client";

import { AlertTriangle } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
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
  return (
    <Modal
      open={Boolean(deck)}
      onClose={onCancel}
      labelledBy="delete-deck-modal-title"
      closeLabel="Stäng dialog"
      maxWidthClass="max-w-md"
    >
      {deck && (
        <>
          <div className="space-y-2 pr-6">
            <h2
              id="delete-deck-modal-title"
              className="flex items-center gap-2 text-base font-semibold text-foreground"
            >
              <AlertTriangle
                className="h-4 w-4 shrink-0 text-red-400"
                aria-hidden="true"
              />
              <span>Ta bort deck?</span>
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Är du säker på att du vill ta bort{" "}
              <strong className="text-foreground">{deck.name}</strong>? Denna
              åtgärd går inte att ångra.
            </p>
          </div>

          <div className="mt-5 flex items-center justify-end gap-2 border-t border-border-subtle pt-4">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-md border border-border-subtle bg-surface-elevated px-3.5 py-1.5 text-sm font-medium text-foreground transition-colors hover:border-foreground/30"
            >
              Avbryt
            </button>
            <button
              type="button"
              onClick={() => onConfirm(deck.id)}
              className="rounded-md bg-red-600 px-3.5 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-red-500"
            >
              Ta bort deck
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
