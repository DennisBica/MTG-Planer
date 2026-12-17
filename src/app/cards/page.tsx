import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";

export default function CardsPage() {
  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Kortsök
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Sök bland alla Magic: The Gathering-kort med filter för färger, mana
          value, korttyp, regeltext, set och format-legalitet.
        </p>
      </div>

      <div className="rounded-xl border border-border-subtle bg-surface p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-accent/15 text-accent ring-1 ring-accent/30">
          <Search className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="text-lg font-semibold text-foreground">
          Kortsöket kopplas på i kommande steg
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          Scryfall-integration och avancerade sökfilter implementeras i nästa
          issues i Fas 1.
        </p>
        <div className="mt-6 flex justify-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-surface-elevated px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-accent/50 hover:text-accent"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Tillbaka till Mina Decks</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
