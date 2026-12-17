"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import {
  DECK_FORMATS,
  DECK_FORMAT_LABELS,
  type Deck,
  type DeckFormat,
} from "@/types/mtg";

export interface DeckFormValues {
  name: string;
  format: DeckFormat;
  description: string;
}

interface DeckFormModalProps {
  isOpen: boolean;
  initialDeck?: Deck | null;
  onClose: () => void;
  onSubmit: (values: DeckFormValues) => void;
}

const MAX_NAME_LENGTH = 80;
const MAX_DESCRIPTION_LENGTH = 500;

export function DeckFormModal({
  isOpen,
  initialDeck,
  onClose,
  onSubmit,
}: DeckFormModalProps) {
  const [name, setName] = useState(initialDeck?.name ?? "");
  const [format, setFormat] = useState<DeckFormat>(
    initialDeck?.format ?? "commander"
  );
  const [description, setDescription] = useState(
    initialDeck?.description ?? ""
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const isEditing = Boolean(initialDeck);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Ange ett namn för ditt deck.");
      return;
    }

    setError(null);
    onSubmit({
      name: trimmedName,
      format,
      description: description.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="deck-form-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl border border-border-subtle bg-surface p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Stäng formulär"
          className="absolute right-4 top-4 rounded-lg p-2 text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-foreground"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <h2
          id="deck-form-modal-title"
          className="text-xl font-bold tracking-tight text-foreground"
        >
          {isEditing ? "Redigera deck" : "Skapa nytt deck"}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {isEditing
            ? "Uppdatera namn, format eller strategianteckning för ditt bygge."
            : "Välj namn och format för att komma igång med ett nytt bygge."}
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div className="space-y-1.5">
            <label
              htmlFor="deck-name-input"
              className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground"
            >
              Decknamn *
            </label>
            <input
              id="deck-name-input"
              type="text"
              maxLength={MAX_NAME_LENGTH}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="t.ex. Atraxa Superfriends eller Mono Red Aggro"
              autoFocus
              className="w-full rounded-lg border border-border-subtle bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            />
            <div className="flex items-center justify-between text-xs">
              {error ? (
                <span role="alert" className="font-medium text-red-400">
                  {error}
                </span>
              ) : (
                <span className="text-muted-foreground">
                  Obligatoriskt fält
                </span>
              )}
              <span className="text-muted-foreground">
                {name.trim().length}/{MAX_NAME_LENGTH}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="deck-format-select"
              className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground"
            >
              Format *
            </label>
            <select
              id="deck-format-select"
              value={format}
              onChange={(e) => setFormat(e.target.value as DeckFormat)}
              className="w-full rounded-lg border border-border-subtle bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            >
              {DECK_FORMATS.map((fmt) => (
                <option key={fmt} value={fmt}>
                  {DECK_FORMAT_LABELS[fmt]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="deck-description-input"
              className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground"
            >
              Beskrivning / Strategi (valfritt)
            </label>
            <textarea
              id="deck-description-input"
              rows={3}
              maxLength={MAX_DESCRIPTION_LENGTH}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Beskriv kort din spelplan, wincon eller idé med bygget..."
              className="w-full resize-none rounded-lg border border-border-subtle bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-border-subtle bg-surface-elevated px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-foreground/30"
            >
              Avbryt
            </button>
            <button
              type="submit"
              className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
            >
              {isEditing ? "Spara ändringar" : "Skapa deck"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
