import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

describe("Baslayout – Navbar och Footer", () => {
  it("renderar applikationsnamnet och navigeringslänkar till Mina Decks och Kortsök", () => {
    render(<Navbar />);

    expect(screen.getByText("MTG-Planer")).toBeInTheDocument();

    const decksLink = screen.getByRole("link", { name: "Mina Decks" });
    const cardsLink = screen.getByRole("link", { name: "Kortsök" });

    expect(decksLink).toHaveAttribute("href", "/");
    expect(decksLink).toHaveAttribute("aria-current", "page");
    expect(cardsLink).toHaveAttribute("href", "/cards");
  });

  it("kan öppna och stänga mobilmenyn", () => {
    render(<Navbar />);

    const menuButton = screen.getByRole("button", { name: "Öppna meny" });
    expect(menuButton).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(menuButton);
    expect(
      screen.getByRole("navigation", { name: "Mobilnavigering" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Stäng meny" })
    ).toHaveAttribute("aria-expanded", "true");
  });

  it("renderar Wizards of the Coast Fan Content Policy-disclaimer och Scryfall-hänvisning i Footer", () => {
    render(<Footer />);

    expect(
      screen.getByText(/Wizards of the Coast Fan Content Policy/i)
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Scryfall" })).toHaveAttribute(
      "href",
      "https://scryfall.com"
    );
  });
});
