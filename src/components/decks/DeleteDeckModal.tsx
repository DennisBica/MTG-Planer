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
          <div className="flex items-start gap-3 pr-6">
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
        </>
      )}
    </Modal>
  );
}
