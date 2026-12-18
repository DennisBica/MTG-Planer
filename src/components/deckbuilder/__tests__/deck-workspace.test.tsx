import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DeckWorkspace } from "@/components/deckbuilder/DeckWorkspace";
import { localStorageDeckRepository } from "@/lib/storage/deck-repository";
import type { MtgCard } from "@/types/mtg";

const SAMPLE_SOL_RING: MtgCard = {
  scryfallId: "sol-ring",
  oracleId: "oracle-sol-ring",
  name: "Sol Ring",
  manaCost: "{1}",
  cmc: 1,
  typeLine: "Artifact",
  oracleText: "{T}: Add {C}{C}.",
  colors: [],
  colorIdentity: [],
  legalities: { commander: "legal" },
  setCode: "cmm",
  setName: "Commander Masters",
  collectorNumber: "396",
  rarity: "uncommon",
  imageUris: null,
};

const SAMPLE_ATRAXA: MtgCard = {
  scryfallId: "atraxa",
  oracleId: "oracle-atraxa",
  name: "Atraxa, Praetors' Voice",
  manaCost: "{G}{W}{U}{B}",
  cmc: 4,
  typeLine: "Legendary Creature — Phyrexian Angel Horror",
  oracleText: "Flying, vigilance, deathtouch, lifelink.",
  colors: ["W", "U", "B", "G"],
  colorIdentity: ["W", "U", "B", "G"],
  legalities: { commander: "legal" },
  setCode: "one",
  setName: "Phyrexia: All Will Be One",
  collectorNumber: "196",
  rarity: "mythic",
  imageUris: null,
};

describe("DeckWorkspace", () => {
  beforeEach(() => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ sets: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("visar tydlig felvy när ett deck-ID inte finns", () => {
    render(<DeckWorkspace deckId="finns-inte" />);
    expect(screen.getByText("Decket hittades inte")).toBeInTheDocument();
  });

  it("kan ändra antal, sätta Commander, tagga med egen kategori och växla gruppering", () => {
    const deck = localStorageDeckRepository.createDeck({
      name: "Atraxa Build",
      format: "commander",
      description: "Testbygge",
    });

    localStorageDeckRepository.updateDeck(deck.id, {
      cards: [
        {
          scryfallId: SAMPLE_SOL_RING.scryfallId,
          card: SAMPLE_SOL_RING,
          quantity: 1,
          board: "main",
        },
        {
          scryfallId: SAMPLE_ATRAXA.scryfallId,
          card: SAMPLE_ATRAXA,
          quantity: 1,
          board: "main",
        },
      ],
    });

    render(<DeckWorkspace deckId={deck.id} />);

    expect(
      screen.getByRole("heading", { name: "Atraxa Build" })
    ).toBeInTheDocument();

    // Sätt Atraxa som Commander
    fireEvent.click(
      screen.getByRole("button", {
        name: "Sätt Atraxa, Praetors' Voice som Commander",
      })
    );
    expect(
      screen.getByRole("heading", { name: "Commander (1)" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Mainboard (1)" })
    ).toBeInTheDocument();

    // Öka antal på Sol Ring -> Mainboard (2)
    fireEvent.click(
      screen.getByRole("button", { name: "Öka antal för Sol Ring" })
    );
    expect(
      screen.getByRole("heading", { name: "Mainboard (2)" })
    ).toBeInTheDocument();

    // Tilldela egen fritext-kategori "Fast Mana"
    fireEvent.click(
      screen.getByRole("button", { name: "Kategori för Sol Ring" })
    );
    fireEvent.change(screen.getByLabelText("Egen kategori för Sol Ring"), {
      target: { value: "Fast Mana" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Spara" }));

    // Byt gruppering till "Egen kategori" -> rubriken "Fast Mana" visas
    fireEvent.click(screen.getByRole("button", { name: "Egen kategori" }));
    expect(
      screen.getByRole("heading", { name: /Fast Mana/i })
    ).toBeInTheDocument();

    // Byt gruppering till "Mana Value" -> rubriken "Mana Value 1" visas
    fireEvent.click(screen.getByRole("button", { name: "Mana Value" }));
    expect(
      screen.getByRole("heading", { name: /Mana Value 1/i })
    ).toBeInTheDocument();
  });

  it("kan växla till MTG Arena-liknande Visuell vy, se kortstaplar och utföra kortåtgärder", () => {
    const deck = localStorageDeckRepository.createDeck({
      name: "Arena Stack Test",
      format: "commander",
      description: "",
    });

    localStorageDeckRepository.updateDeck(deck.id, {
      cards: [
        {
          scryfallId: SAMPLE_SOL_RING.scryfallId,
          card: SAMPLE_SOL_RING,
          quantity: 1,
          board: "main",
        },
        {
          scryfallId: SAMPLE_ATRAXA.scryfallId,
          card: SAMPLE_ATRAXA,
          quantity: 1,
          board: "commander",
        },
      ],
    });

    render(<DeckWorkspace deckId={deck.id} />);

    const listToggle = screen.getByRole("button", { name: "Listvy" });
    const visualToggle = screen.getByRole("button", { name: "Visuell vy" });
    expect(listToggle).toHaveAttribute("aria-pressed", "true");
    expect(visualToggle).toHaveAttribute("aria-pressed", "false");

    // Växla till Visuell vy
    fireEvent.click(visualToggle);
    expect(visualToggle).toHaveAttribute("aria-pressed", "true");
    expect(listToggle).toHaveAttribute("aria-pressed", "false");

    // Gruppering & kort visas i stapelvyn
    expect(
      screen.getByRole("heading", { name: /Artifact/i })
    ).toBeInTheDocument();
    expect(screen.getByText("Sol Ring")).toBeInTheDocument();

    // Öka antal via snabbmenyn på kortet i Visuell vy -> ×2 badge & Mainboard (2)
    fireEvent.click(
      screen.getByRole("button", { name: "Öka antal för Sol Ring" })
    );
    expect(screen.getByText("×2")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Mainboard (2)" })
    ).toBeInTheDocument();

    // Öppna kortdetaljer från snabbmenyn i Visuell vy
    fireEvent.click(
      screen.getByRole("button", { name: "Detaljer för Sol Ring" })
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
