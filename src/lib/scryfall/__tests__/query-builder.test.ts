import { describe, expect, it } from "vitest";
import { buildScryfallQuery } from "@/lib/scryfall/query-builder";

describe("buildScryfallQuery", () => {
  it("returnerar tom sträng när inga filter anges", () => {
    expect(buildScryfallQuery({})).toBe("");
    expect(buildScryfallQuery({ query: "   ", format: "casual" })).toBe("");
  });

  it("bygger kombinerad Scryfall-syntax för alla filter i color-läge", () => {
    const q = buildScryfallQuery({
      query: "dragon",
      colors: ["R", "G"],
      colorMode: "color",
      cmcMin: 3,
      cmcMax: 6,
      cardType: "Legendary Creature",
      oracleText: 'flying "haste"',
      setCode: "TDM",
      format: "commander",
    });

    expect(q).toBe(
      'dragon c:rg mv>=3 mv<=6 t:"Legendary Creature" o:"flying \\"haste\\"" e:tdm f:commander'
    );
  });

  it("använder id:-prefix vid Commander Color Identity-läge", () => {
    expect(
      buildScryfallQuery({
        colors: ["W", "U", "B"],
        colorMode: "identity",
        format: "commander",
      })
    ).toBe("id:wub f:commander");
  });

  it("hanterar färglösa kort (C) både ensamt och i kombination med färger", () => {
    expect(
      buildScryfallQuery({ colors: ["C"], colorMode: "color" })
    ).toBe("c:c");

    expect(
      buildScryfallQuery({ colors: ["C"], colorMode: "identity" })
    ).toBe("id:c");

    expect(
      buildScryfallQuery({ colors: ["W", "C"], colorMode: "color" })
    ).toBe("(c:w or c:c)");
  });

  it("prioriterar cmcExact framför cmcMin/cmcMax och utelämnar casual-format", () => {
    expect(
      buildScryfallQuery({
        cmcExact: 2,
        cmcMin: 1,
        cmcMax: 5,
        cardType: "Instant",
        format: "casual",
      })
    ).toBe("mv=2 t:Instant");
  });
});
