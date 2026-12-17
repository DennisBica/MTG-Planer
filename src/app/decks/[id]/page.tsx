"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Layers, Search } from "lucide-react";
import { useDeck } from "@/lib/storage/use-decks";
import { DECK_FORMAT_LABELS } from "@/types/mtg";

export default function DeckDetailPlaceholderPage() {
  const params = useParams<{ id: string }>();
  const deckId = typeof params?.id === "string" ? params.id : "";
  const deck = useDeck(deckId);

  if (!deck) {
    return (
      <section className="mx-auto max-w-xl rounded-2xl border border-border-subtle bg-surface p-8 text-center">
        <h1 className="text-xl font-bold text-foreground">
          Decket hittades inte
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Det kan ha tagits bort eller sparats i en annan webbläsare.
        </p>
        <div className="mt-6 flex justify-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Tillbaka till Mina Decks</span>
          </Link>
        </div>
      </section>
    );
  }

  const totalCards = deck.cards.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <section className="space-y-6">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-accent"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Tillbaka till Mina Decks</span>
        </Link>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            {deck.name}
          </h1>
          <span className="inline-flex items-center rounded-md border border-accent/30 bg-accent/10 px-2.5 py-0.5 text-xs font-semibold text-accent">
            {DECK_FORMAT_LABELS[deck.format]}
          </span>
        </div>

        {deck.description && (
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">
            {deck.description}
          </p>
        )}
      </div>

      <div className="rounded-xl border border-border-subtle bg-surface p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-accent/15 text-accent ring-1 ring-accent/30">
          <Layers className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="text-lg font-semibold text-foreground">
          Deckbuilder-arbetsytan byggs i nästa steg (Issue #6)
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          Detta deck har för närvarande{" "}
          <strong className="text-foreground">{totalCards}</strong> kort. I
          Issue #6 kopplar vi in kortsök, zoner (Commander, Mainboard,
          Sideboard, Maybeboard) och egna kategorier direkt här.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-surface-elevated px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-accent/50 hover:text-accent"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Mina Decks</span>
          </Link>
          <Link
            href="/cards"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Utforska Kortsök</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
