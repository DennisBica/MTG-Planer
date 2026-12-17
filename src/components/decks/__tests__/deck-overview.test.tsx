import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DeckOverview } from "@/components/decks/DeckOverview";
import { DECK_FORMATS, DECK_FORMAT_LABELS } from "@/types/mtg";

describe("DeckOverview (Mina Decks)", () => {
  it("visar tom-tillstånd initialt, validerar tomt namn och skapar ett nytt deck med alla 8 format valbara", () => {
    render(<DeckOverview />);

    expect(
      screen.getByText(/Du har inga sparade decks ännu/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Nytt deck" }));

    const dialog = screen.getByRole("dialog");
    const formatSelect = within(dialog).getByLabelText(/Format/i);

    // Alla 8 format från specifikationen ska vara valbara
    for (const fmt of DECK_FORMATS) {
      expect(
        within(formatSelect).getByRole("option", {
          name: DECK_FORMAT_LABELS[fmt],
        })
      ).toBeInTheDocument();
    }

    // Försök skicka in tomt namn -> ska ge felmeddelande
    fireEvent.click(within(dialog).getByRole("button", { name: "Skapa deck" }));
    expect(within(dialog).getByRole("alert")).toHaveTextContent(
      /Ange ett namn/i
    );

    // Fyll i giltiga värden och skapa
    fireEvent.change(within(dialog).getByLabelText(/Decknamn/i), {
      target: { value: "Atraxa Superfriends" },
    });
    fireEvent.change(formatSelect, { target: { value: "commander" } });
    fireEvent.change(within(dialog).getByLabelText(/Beskrivning/i), {
      target: { value: "Kontroll med planeswalkers" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Skapa deck" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const deckLink = screen.getByRole("link", { name: "Atraxa Superfriends" });
    expect(deckLink).toHaveAttribute("href", expect.stringMatching(/^\/decks\//));
    expect(screen.getByText("Kontroll med planeswalkers")).toBeInTheDocument();
  });

  it("kan redigera metadata, duplicera och radera ett deck med bekräftelsedialog", () => {
    render(<DeckOverview />);

    // Skapa ett första deck
    fireEvent.click(screen.getByRole("button", { name: "Nytt deck" }));
    fireEvent.change(screen.getByLabelText(/Decknamn/i), {
      target: { value: "Mono Red" },
    });
    fireEvent.change(screen.getByLabelText(/Format/i), {
      target: { value: "standard" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Skapa deck" }));

    // Redigera namn & format
    fireEvent.click(screen.getByRole("button", { name: "Redigera Mono Red" }));
    const editDialog = screen.getByRole("dialog");
    fireEvent.change(within(editDialog).getByLabelText(/Decknamn/i), {
      target: { value: "Boros Burn" },
    });
    fireEvent.change(within(editDialog).getByLabelText(/Format/i), {
      target: { value: "modern" },
    });
    fireEvent.click(
      within(editDialog).getByRole("button", { name: "Spara ändringar" })
    );

    expect(
      screen.getByRole("link", { name: "Boros Burn" })
    ).toBeInTheDocument();
    expect(screen.queryByText("Mono Red")).not.toBeInTheDocument();

    // Duplicera
    fireEvent.click(
      screen.getByRole("button", { name: "Duplicera Boros Burn" })
    );
    expect(
      screen.getByRole("link", { name: "Boros Burn (Kopia)" })
    ).toBeInTheDocument();

    // Ta bort med bekräftelse -> först avbryt
    fireEvent.click(
      screen.getByRole("button", { name: "Ta bort Boros Burn (Kopia)" })
    );
    const deleteDialog = screen.getByRole("dialog");
    expect(
      within(deleteDialog).getByText("Boros Burn (Kopia)")
    ).toBeInTheDocument();
    fireEvent.click(within(deleteDialog).getByRole("button", { name: "Avbryt" }));
    expect(
      screen.getByRole("link", { name: "Boros Burn (Kopia)" })
    ).toBeInTheDocument();

    // Ta bort -> bekräfta
    fireEvent.click(
      screen.getByRole("button", { name: "Ta bort Boros Burn (Kopia)" })
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Ta bort deck",
      })
    );
    expect(
      screen.queryByRole("link", { name: "Boros Burn (Kopia)" })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Boros Burn" })
    ).toBeInTheDocument();
  });

  it("kan filtrera sparade decks på namn och format", () => {
    render(<DeckOverview />);

    // Skapa två decks i olika format
    fireEvent.click(screen.getByRole("button", { name: "Nytt deck" }));
    fireEvent.change(screen.getByLabelText(/Decknamn/i), {
      target: { value: "Ur-Dragon Tribal" },
    });
    fireEvent.change(screen.getByLabelText(/Format/i), {
      target: { value: "commander" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Skapa deck" }));

    fireEvent.click(screen.getByRole("button", { name: "Nytt deck" }));
    const secondDialog = screen.getByRole("dialog");
    fireEvent.change(within(secondDialog).getByLabelText(/Decknamn/i), {
      target: { value: "Azorius Control" },
    });
    fireEvent.change(within(secondDialog).getByLabelText(/Format/i), {
      target: { value: "pioneer" },
    });
    fireEvent.click(
      within(secondDialog).getByRole("button", { name: "Skapa deck" })
    );

    // Filtrera på format Pioneer
    fireEvent.change(screen.getByLabelText("Filtrera på format"), {
      target: { value: "pioneer" },
    });
    expect(
      screen.getByRole("link", { name: "Azorius Control" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Ur-Dragon Tribal" })
    ).not.toBeInTheDocument();

    // Sök något som inte matchar -> tom filter-vy
    fireEvent.change(screen.getByLabelText("Sök bland dina decks"), {
      target: { value: "finns-inte" },
    });
    expect(
      screen.getByText("Inga decks matchade ditt filter")
    ).toBeInTheDocument();

    // Rensa filter -> båda syns igen
    fireEvent.click(screen.getByRole("button", { name: "Rensa filter" }));
    expect(
      screen.getByRole("link", { name: "Ur-Dragon Tribal" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Azorius Control" })
    ).toBeInTheDocument();
  });
});
