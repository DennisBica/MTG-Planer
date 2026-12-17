import { CardSearchPanel } from "@/components/cards/CardSearchPanel";

export default function CardsPage() {
  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Kortsök
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Sök bland samtliga Magic: The Gathering-kort via Scryfall med filter
          för färger, Color Identity, mana value, korttyp, regeltext, set och
          format-legalitet.
        </p>
      </div>

      <CardSearchPanel />
    </section>
  );
}
