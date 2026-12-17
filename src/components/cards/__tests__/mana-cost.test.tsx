import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ManaCost, ManaSymbol } from "@/components/cards/ManaCost";
import { toScryfallSymbolUrl } from "@/lib/mtg-colors";

describe("Scryfall SVG-manasymboler", () => {
  it("mappar vanliga, hybrida och phyrexian-symboler till Scryfalls SVG-URL:er", () => {
    expect(toScryfallSymbolUrl("W")).toBe(
      "https://svgs.scryfall.io/card-symbols/W.svg"
    );
    expect(toScryfallSymbolUrl("{W/U}")).toBe(
      "https://svgs.scryfall.io/card-symbols/WU.svg"
    );
    expect(toScryfallSymbolUrl("U/P")).toBe(
      "https://svgs.scryfall.io/card-symbols/UP.svg"
    );
    expect(toScryfallSymbolUrl("2/R")).toBe(
      "https://svgs.scryfall.io/card-symbols/2R.svg"
    );
    expect(toScryfallSymbolUrl("???")).toBeNull();
  });

  it("renderar SVG-ikoner i ManaCost och behåller tillgänglig aria-label samt text-fallback vid bildfel", () => {
    const { container } = render(<ManaCost manaCost="{2}{W/U}{U/P}" />);

    expect(
      screen.getByLabelText("Mana cost {2}{W/U}{U/P}")
    ).toBeInTheDocument();

    const imgs = Array.from(container.querySelectorAll("img"));
    expect(imgs.map((img) => img.getAttribute("src"))).toEqual([
      "https://svgs.scryfall.io/card-symbols/2.svg",
      "https://svgs.scryfall.io/card-symbols/WU.svg",
      "https://svgs.scryfall.io/card-symbols/UP.svg",
    ]);

    // Verifiera text-fallback vid bildladdningsfel på ManaSymbol
    const { getByAltText, getByText } = render(<ManaSymbol symbol="W" />);
    const symbolImg = getByAltText("{W}");
    fireEvent.error(symbolImg);
    expect(getByText("W")).toBeInTheDocument();
  });
});
