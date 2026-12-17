import Link from "next/link";
import { Layers, Search } from "lucide-react";

export default function HomePage() {
  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Mina Decks
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Välkommen till MTG-Planer. Här kommer du kunna skapa, strukturera,
          kontrollera format-legalitet och testa dina Magic: The
          Gathering-builds.
        </p>
      </div>

      <div className="rounded-xl border border-border-subtle bg-surface p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-accent/15 text-accent ring-1 ring-accent/30">
          <Layers className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="text-lg font-semibold text-foreground">
          Deck-översikten är under uppbyggnad
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          Projektgrunden är nu på plats. I kommande steg läggs datamodell,
          Scryfall-kortsök och full deckhantering till.
        </p>
        <div className="mt-6 flex justify-center">
          <Link
            href="/cards"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Gå till Kortsök</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
