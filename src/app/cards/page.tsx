import { CardSearchPanel } from "@/components/cards/CardSearchPanel";

export default function CardsPage() {
  return (
    <section className="space-y-4">
      <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
        Kortsök
      </h1>

      <CardSearchPanel />
    </section>
  );
}
