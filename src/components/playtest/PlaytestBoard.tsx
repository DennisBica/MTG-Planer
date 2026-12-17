"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Crown,
  Eye,
  Heart,
  Layers,
  Minus,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  SkipForward,
  Unlock,
} from "lucide-react";
import { CardDetailModal } from "@/components/cards/CardDetailModal";
import { PlaytestCardTile } from "@/components/playtest/PlaytestCardTile";
import { Modal } from "@/components/ui/Modal";
import {
  adjustLife,
  drawCard,
  isLandInstance,
  keepHand,
  moveCard,
  nextTurn,
  putHandCardOnBottom,
  resolveScryTop,
  setPeekingTop,
  shuffleLibrary,
  startNewGame,
  takeMulligan,
  toggleCardFace,
  toggleTap,
  untapAll,
  type PlaytestState,
  type PlaytestZone,
} from "@/lib/playtest/engine";
import { useDeck } from "@/lib/storage/use-decks";
import type { Deck, MtgCard } from "@/types/mtg";

interface PlaytestBoardProps {
  deckId: string;
}

export function PlaytestBoard({ deckId }: PlaytestBoardProps) {
  const deck = useDeck(deckId);

  if (!deck) {
    return (
      <section className="mx-auto max-w-xl rounded-2xl border border-border-subtle bg-surface p-8 text-center">
        <h1 className="text-xl font-bold text-foreground">
          Decket hittades inte
        </h1>
        <div className="mt-6 flex justify-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Tillbaka till Mina Decks</span>
          </Link>
        </div>
      </section>
    );
  }

  const mainCount = deck.cards.reduce(
    (sum, c) => (c.board === "main" ? sum + c.quantity : sum),
    0
  );

  if (mainCount === 0) {
    return (
      <section className="mx-auto max-w-xl rounded-2xl border border-border-subtle bg-surface p-8 text-center">
        <h1 className="text-xl font-bold text-foreground">
          Lägg till kort i Mainboard först
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {deck.name} har inga kort i Mainboard ännu. Gå tillbaka till
          deckbuildern och lägg till kort för att kunna provspela.
        </p>
        <div className="mt-6 flex justify-center">
          <Link
            href={`/decks/${deck.id}`}
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Tillbaka till Deckbuilder</span>
          </Link>
        </div>
      </section>
    );
  }

  return <ActivePlaytestSession key={deck.id} deck={deck} />;
}

function ActivePlaytestSession({ deck }: { deck: Deck }) {
  const [game, setGame] = useState<PlaytestState>(() => startNewGame(deck));
  const [inspectedCard, setInspectedCard] = useState<MtgCard | null>(null);
  const [openPile, setOpenPile] = useState<"graveyard" | "exile" | null>(null);

  const hasCommandZone =
    deck.format === "commander" ||
    game.commandZone.length > 0 ||
    deck.cards.some((c) => c.board === "commander");

  const battlefieldLands = game.battlefield.filter(isLandInstance);
  const battlefieldPermanents = game.battlefield.filter(
    (c) => !isLandInstance(c)
  );
  const topLibraryCard = game.library[0] ?? null;

  return (
    <section className="space-y-5">
      {/* Header & Kontrollrad */}
      <div className="rounded-xl border border-border-subtle bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href={`/decks/${deck.id}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-accent"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tillbaka till Deckbuilder</span>
            </Link>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Playtest: {deck.name}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Rundräknare */}
            <div className="rounded-lg border border-border-subtle bg-background px-3 py-1.5 text-xs font-semibold text-foreground">
              Runda <span className="font-mono text-accent">{game.turn}</span>
            </div>

            {/* Livräknare */}
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-background px-2 py-1 text-xs">
              <Heart className="h-3.5 w-3.5 text-red-400" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setGame((s) => adjustLife(s, -1))}
                aria-label="Minska liv"
                className="rounded p-0.5 text-muted-foreground hover:bg-surface-elevated hover:text-foreground"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <span className="min-w-6 text-center font-mono font-bold text-foreground">
                {game.life}
              </span>
              <button
                type="button"
                onClick={() => setGame((s) => adjustLife(s, 1))}
                aria-label="Öka liv"
                className="rounded p-0.5 text-muted-foreground hover:bg-surface-elevated hover:text-foreground"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Spelknappar */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3.5">
          <button
            type="button"
            onClick={() => setGame((s) => nextTurn(s))}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
          >
            <SkipForward className="h-4 w-4" aria-hidden="true" />
            <span>Nästa runda (Untap & Dra)</span>
          </button>

          <button
            type="button"
            onClick={() => setGame((s) => drawCard(s))}
            disabled={game.library.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface-elevated px-3 py-2 text-xs font-medium text-foreground hover:border-accent/50 disabled:opacity-50"
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Dra kort</span>
          </button>

          <button
            type="button"
            onClick={() => setGame((s) => untapAll(s))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface-elevated px-3 py-2 text-xs font-medium text-foreground hover:border-accent/50"
          >
            <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Untap alla</span>
          </button>

          <button
            type="button"
            onClick={() => setGame((s) => shuffleLibrary(s))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface-elevated px-3 py-2 text-xs font-medium text-foreground hover:border-accent/50"
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Blanda lek</span>
          </button>

          <button
            type="button"
            onClick={() => setGame(startNewGame(deck))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-background px-3 py-2 text-xs font-medium text-muted-foreground hover:border-accent/50 hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Starta om</span>
          </button>
        </div>
      </div>

      {/* Mulligan-banner */}
      {game.mulliganPhase !== "playing" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
          <div>
            {game.mulliganPhase === "opening" ? (
              <p className="font-semibold text-amber-200">
                Starthand ({game.hand.length} kort) — vill du behålla eller ta
                mulligan?
              </p>
            ) : (
              <p className="font-semibold text-amber-200">
                London Mulligan #{game.mulliganCount}: Klicka på{" "}
                <strong className="text-white">
                  {game.cardsToBottomRemaining}
                </strong>{" "}
                kort på handen för att lägga i botten av leken.
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            {game.mulliganPhase === "opening" && (
              <button
                type="button"
                onClick={() => setGame((s) => keepHand(s))}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Behåll hand</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setGame((s) => takeMulligan(s))}
              className="rounded-lg border border-amber-400/50 bg-amber-500/20 px-3.5 py-1.5 text-xs font-semibold text-amber-100 hover:bg-amber-500/30"
            >
              Ta Mulligan
            </button>
          </div>
        </div>
      )}

      {/* Huvudspelplan + Sidopanel */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_240px]">
        {/* Battlefield */}
        <div className="space-y-4 rounded-xl border border-border-subtle bg-surface/70 p-4">
          <div>
            <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Battlefield – Spells & Permanenter ({battlefieldPermanents.length}
              )
            </h2>
            {battlefieldPermanents.length > 0 ? (
              <div className="flex flex-wrap gap-3">
                {battlefieldPermanents.map((inst) => (
                  <PlaytestCardTile
                    key={inst.instanceId}
                    instance={inst}
                    zone="battlefield"
                    hasCommandZone={hasCommandZone}
                    onPrimaryClick={() =>
                      setGame((s) => toggleTap(s, inst.instanceId))
                    }
                    onMove={(to, pos) =>
                      setGame((s) =>
                        moveCard(s, inst.instanceId, "battlefield", to, pos)
                      )
                    }
                    onFlip={() =>
                      setGame((s) =>
                        toggleCardFace(s, inst.instanceId, "battlefield")
                      )
                    }
                    onInspect={setInspectedCard}
                  />
                ))}
              </div>
            ) : (
              <p className="rounded-lg border border-dashed border-border-subtle p-4 text-xs text-muted-foreground">
                Klicka på ett kort på handen nedan för att spela ut det hit.
                Klicka på utspelade kort för att tappa/untappa.
              </p>
            )}
          </div>

          <div className="border-t border-border-subtle pt-4">
            <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Battlefield – Lands ({battlefieldLands.length})
            </h2>
            {battlefieldLands.length > 0 ? (
              <div className="flex flex-wrap gap-3">
                {battlefieldLands.map((inst) => (
                  <PlaytestCardTile
                    key={inst.instanceId}
                    instance={inst}
                    zone="battlefield"
                    hasCommandZone={hasCommandZone}
                    onPrimaryClick={() =>
                      setGame((s) => toggleTap(s, inst.instanceId))
                    }
                    onMove={(to, pos) =>
                      setGame((s) =>
                        moveCard(s, inst.instanceId, "battlefield", to, pos)
                      )
                    }
                    onFlip={() =>
                      setGame((s) =>
                        toggleCardFace(s, inst.instanceId, "battlefield")
                      )
                    }
                    onInspect={setInspectedCard}
                  />
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Inga länder utspelade ännu.
              </p>
            )}
          </div>
        </div>

        {/* Sidopanel: Command Zone, Library, Graveyard, Exile */}
        <aside className="space-y-4">
          {hasCommandZone && (
            <div className="rounded-xl border border-accent/30 bg-surface p-3.5">
              <h2 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent">
                <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Command Zone ({game.commandZone.length})</span>
              </h2>
              {game.commandZone.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {game.commandZone.map((inst) => (
                    <PlaytestCardTile
                      key={inst.instanceId}
                      instance={inst}
                      zone="commandZone"
                      hasCommandZone={hasCommandZone}
                      onPrimaryClick={() =>
                        setGame((s) =>
                          moveCard(
                            s,
                            inst.instanceId,
                            "commandZone",
                            "battlefield"
                          )
                        )
                      }
                      onMove={(to, pos) =>
                        setGame((s) =>
                          moveCard(s, inst.instanceId, "commandZone", to, pos)
                        )
                      }
                      onFlip={() =>
                        setGame((s) =>
                          toggleCardFace(s, inst.instanceId, "commandZone")
                        )
                      }
                      onInspect={setInspectedCard}
                    />
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Commander är ute på spelplanen.
                </p>
              )}
            </div>
          )}

          {/* Library & Scry 1 */}
          <div className="space-y-2.5 rounded-xl border border-border-subtle bg-surface p-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Library
              </h2>
              <span className="font-mono text-sm font-bold text-accent">
                {game.library.length}
              </span>
            </div>

            <button
              type="button"
              disabled={game.library.length === 0}
              onClick={() => setGame((s) => setPeekingTop(s, !s.peekingTop))}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-border-subtle bg-surface-elevated px-2.5 py-1.5 text-xs font-medium text-foreground hover:border-accent/50 disabled:opacity-50"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {game.peekingTop ? "Dölj översta" : "Scry 1 / Titta överst"}
              </span>
            </button>

            {game.peekingTop && topLibraryCard && (
              <div className="space-y-2 rounded-lg border border-accent/40 bg-background p-2.5 text-xs">
                <p className="font-semibold text-foreground">
                  Överst: {topLibraryCard.card.name}
                </p>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setGame((s) => resolveScryTop(s, "top"))}
                    className="flex-1 rounded bg-surface-elevated px-2 py-1 font-medium text-foreground hover:bg-accent hover:text-accent-foreground"
                  >
                    Behåll överst
                  </button>
                  <button
                    type="button"
                    onClick={() => setGame((s) => resolveScryTop(s, "bottom"))}
                    className="flex-1 rounded bg-surface-elevated px-2 py-1 font-medium text-foreground hover:bg-accent hover:text-accent-foreground"
                  >
                    Lägg i botten
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Graveyard & Exile */}
          <div className="grid grid-cols-2 gap-2.5">
            {(
              [
                ["graveyard", "Graveyard", game.graveyard.length],
                ["exile", "Exile", game.exile.length],
              ] as const
            ).map(([pile, label, count]) => (
              <button
                key={pile}
                type="button"
                onClick={() => setOpenPile(pile)}
                className="flex flex-col items-center justify-center rounded-xl border border-border-subtle bg-surface p-3 text-center transition-colors hover:border-accent/50"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {label}
                </span>
                <span className="mt-1 font-mono text-lg font-bold text-foreground">
                  {count}
                </span>
              </button>
            ))}
          </div>
        </aside>
      </div>

      {/* Hand */}
      <div className="rounded-xl border border-border-subtle bg-surface p-4">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-foreground">
          Hand ({game.hand.length})
        </h2>
        {game.hand.length > 0 ? (
          <div className="flex flex-wrap gap-3">
            {game.hand.map((inst) => (
              <PlaytestCardTile
                key={inst.instanceId}
                instance={inst}
                zone="hand"
                hasCommandZone={hasCommandZone}
                bottomingMode={game.mulliganPhase === "bottoming"}
                onPrimaryClick={() =>
                  setGame((s) =>
                    s.mulliganPhase === "bottoming"
                      ? putHandCardOnBottom(s, inst.instanceId)
                      : moveCard(s, inst.instanceId, "hand", "battlefield")
                  )
                }
                onMove={(to, pos) =>
                  setGame((s) => moveCard(s, inst.instanceId, "hand", to, pos))
                }
                onFlip={() =>
                  setGame((s) => toggleCardFace(s, inst.instanceId, "hand"))
                }
                onInspect={setInspectedCard}
              />
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Handen är tom.</p>
        )}
      </div>

      {/* Graveyard / Exile Modal */}
      <Modal
        open={openPile !== null}
        onClose={() => setOpenPile(null)}
        labelledBy="pile-modal-title"
        closeLabel="Stäng hög"
      >
        {openPile && (
          <div className="space-y-4">
            <h2
              id="pile-modal-title"
              className="text-lg font-bold text-foreground"
            >
              {openPile === "graveyard" ? "Graveyard" : "Exile"} (
              {game[openPile].length})
            </h2>

            {game[openPile].length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Inga kort i denna zon ännu.
              </p>
            ) : (
              <ul className="space-y-2">
                {game[openPile].map((inst) => (
                  <li
                    key={inst.instanceId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-subtle bg-background px-3 py-2 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => setInspectedCard(inst.card)}
                      className="font-semibold text-foreground hover:text-accent"
                    >
                      {inst.card.name}
                    </button>
                    <div className="flex items-center gap-1.5">
                      {(
                        [
                          ["hand", "Till Hand"],
                          ["battlefield", "Till Battlefield"],
                        ] as const
                      ).map(([targetZone, btnLabel]) => (
                        <button
                          key={targetZone}
                          type="button"
                          onClick={() =>
                            setGame((s) =>
                              moveCard(
                                s,
                                inst.instanceId,
                                openPile,
                                targetZone as PlaytestZone
                              )
                            )
                          }
                          className="rounded border border-border-subtle bg-surface-elevated px-2 py-1 text-[11px] font-medium text-foreground hover:border-accent/50"
                        >
                          {btnLabel}
                        </button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Modal>

      <CardDetailModal
        card={inspectedCard}
        onClose={() => setInspectedCard(null)}
      />
    </section>
  );
}
