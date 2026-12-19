"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Crown, Eye, Heart, Minus, Plus } from "lucide-react";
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
      <section className="mx-auto max-w-md py-12 text-center">
        <h1 className="text-xl font-semibold text-foreground">
          Decket hittades inte
        </h1>
        <div className="mt-5 flex justify-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3.5 py-2 text-xs font-semibold text-accent-foreground hover:bg-accent-hover"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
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
      <section className="mx-auto max-w-md py-12 text-center">
        <h1 className="text-xl font-semibold text-foreground">
          Lägg till kort i Mainboard först
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {deck.name} har inga kort i Mainboard ännu. Gå tillbaka till
          deckbuildern och lägg till kort för att kunna provspela.
        </p>
        <div className="mt-5 flex justify-center">
          <Link
            href={`/decks/${deck.id}`}
            className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3.5 py-2 text-xs font-semibold text-accent-foreground hover:bg-accent-hover"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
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
    <section className="space-y-4">
      {/* Kompakt enkelrads verktygslist */}
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 border-b border-border-subtle pb-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <Link
            href={`/decks/${deck.id}`}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Deckbuilder</span>
          </Link>
          <span aria-hidden="true" className="text-border-subtle">
            /
          </span>
          <h1 className="truncate text-base font-semibold tracking-tight text-foreground sm:text-lg">
            Playtest: {deck.name}
          </h1>

          <div className="flex items-center gap-2.5 pl-1 text-xs tabular-nums">
            <span className="text-muted-foreground">
              Runda{" "}
              <strong className="font-mono font-semibold text-accent">
                {game.turn}
              </strong>
            </span>

            <div className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-surface px-1.5 py-0.5">
              <Heart className="h-3 w-3 text-red-400" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setGame((s) => adjustLife(s, -1))}
                aria-label="Minska liv"
                className="rounded p-0.5 text-muted-foreground hover:bg-surface-elevated hover:text-foreground"
              >
                <Minus className="h-3 w-3" aria-hidden="true" />
              </button>
              <span className="min-w-5 text-center font-mono font-semibold text-foreground">
                {game.life}
              </span>
              <button
                type="button"
                onClick={() => setGame((s) => adjustLife(s, 1))}
                aria-label="Öka liv"
                className="rounded p-0.5 text-muted-foreground hover:bg-surface-elevated hover:text-foreground"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setGame((s) => nextTurn(s))}
            title="Untap alla och dra ett kort"
            className="h-8 rounded-md bg-accent px-3 text-xs font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
          >
            Nästa runda
          </button>

          <button
            type="button"
            onClick={() => setGame((s) => drawCard(s))}
            disabled={game.library.length === 0}
            className="h-8 rounded-md border border-border-subtle bg-surface px-2.5 text-xs font-medium text-foreground transition-colors hover:border-accent/50 disabled:opacity-50"
          >
            Dra kort
          </button>

          <button
            type="button"
            onClick={() => setGame((s) => untapAll(s))}
            className="h-8 rounded-md border border-border-subtle bg-surface px-2.5 text-xs font-medium text-foreground transition-colors hover:border-accent/50"
          >
            Untap alla
          </button>

          <button
            type="button"
            onClick={() => setGame((s) => shuffleLibrary(s))}
            className="h-8 rounded-md border border-border-subtle bg-surface px-2.5 text-xs font-medium text-foreground transition-colors hover:border-accent/50"
          >
            Blanda lek
          </button>

          <button
            type="button"
            onClick={() => setGame(startNewGame(deck))}
            className="h-8 rounded-md border border-border-subtle bg-background px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground"
          >
            Starta om
          </button>
        </div>
      </header>

      {/* Mulligan-rad */}
      {game.mulliganPhase !== "playing" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-accent/35 bg-accent/10 px-3.5 py-2.5 text-xs">
          <div>
            {game.mulliganPhase === "opening" ? (
              <p className="font-medium text-foreground">
                Starthand ({game.hand.length} kort) — vill du behålla eller ta
                mulligan?
              </p>
            ) : (
              <p className="font-medium text-foreground">
                London Mulligan #{game.mulliganCount}: Klicka på{" "}
                <strong className="font-mono text-accent">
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
                className="h-7 rounded-md bg-emerald-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-500"
              >
                Behåll hand
              </button>
            )}
            <button
              type="button"
              onClick={() => setGame((s) => takeMulligan(s))}
              className="h-7 rounded-md border border-accent/50 bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:border-accent"
            >
              Ta Mulligan
            </button>
          </div>
        </div>
      )}

      {/* Spelplan + Sidopanel */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_224px]">
        {/* Battlefield (texturerad spelmatta) */}
        <div
          style={{ backgroundImage: "url('/images/playmat-bg.jpg')" }}
          className="flex min-h-[360px] flex-col justify-between gap-6 rounded-lg border border-border-subtle bg-surface bg-cover bg-center p-5 shadow-inner"
        >
          <div>
            <h2 className="mb-3 text-xs font-medium tabular-nums text-muted-foreground">
              Battlefield – Spells & Permanenter ({battlefieldPermanents.length}
              )
            </h2>
            {battlefieldPermanents.length > 0 ? (
              <div className="flex flex-wrap items-center gap-3">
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
              <p className="py-8 text-xs text-muted-foreground">
                Klicka på ett kort på handen nedan för att spela ut det hit.
                Klicka på utspelade kort för att tappa/untappa.
              </p>
            )}
          </div>

          <div className="border-t border-border-subtle/70 pt-3">
            <h2 className="mb-3 text-xs font-medium tabular-nums text-muted-foreground">
              Battlefield – Lands ({battlefieldLands.length})
            </h2>
            {battlefieldLands.length > 0 ? (
              <div className="flex flex-wrap items-center gap-3">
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
              <p className="py-2 text-xs text-muted-foreground">
                Inga länder utspelade ännu.
              </p>
            )}
          </div>
        </div>

        {/* Sidopanel: Command Zone, Library, Graveyard, Exile */}
        <aside className="space-y-3">
          {hasCommandZone && (
            <div className="rounded-lg border border-accent/30 bg-surface p-3">
              <h2 className="mb-2 flex items-center gap-1.5 text-xs font-semibold tabular-nums text-accent">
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
          <div className="space-y-2.5 rounded-lg border border-border-subtle bg-surface p-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-foreground">Library</h2>
              <span className="font-mono text-sm font-semibold tabular-nums text-accent">
                {game.library.length}
              </span>
            </div>

            {game.library.length > 0 ? (
              <button
                type="button"
                onClick={() => setGame((s) => drawCard(s))}
                title="Klicka för att dra ett kort"
                aria-label={`Dra kort från Library (${game.library.length} kort kvar)`}
                className="group relative mx-auto block aspect-[488/680] w-24 overflow-hidden rounded-[4.75%/3.5%] bg-surface-elevated shadow-[3px_3px_0_#1e1e23,6px_6px_0_#0f0f11] transition-transform duration-150 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Image
                  src="/images/card-back.jpg"
                  alt=""
                  fill
                  unoptimized
                  sizes="96px"
                  className="object-cover"
                />
                <span className="absolute inset-x-1.5 bottom-1.5 rounded bg-background/85 px-1.5 py-0.5 text-center text-[10px] font-medium text-foreground opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  Dra kort
                </span>
              </button>
            ) : (
              <div className="mx-auto flex aspect-[488/680] w-24 items-center justify-center rounded-[4.75%/3.5%] border border-border-subtle bg-background/50 text-[11px] text-muted-foreground">
                Tom lek
              </div>
            )}

            <button
              type="button"
              disabled={game.library.length === 0}
              onClick={() => setGame((s) => setPeekingTop(s, !s.peekingTop))}
              className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-border-subtle bg-surface-elevated px-2.5 text-xs font-medium text-foreground transition-colors hover:border-accent/50 disabled:opacity-50"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {game.peekingTop ? "Dölj översta" : "Scry 1 / Titta överst"}
              </span>
            </button>

            {game.peekingTop && topLibraryCard && (
              <div className="space-y-2 rounded-md border border-accent/35 bg-background p-2.5 text-xs">
                <p className="font-medium text-foreground">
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
          <div className="grid grid-cols-2 gap-2">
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
                className="flex flex-col items-center justify-center rounded-lg border border-border-subtle bg-surface p-2.5 text-center transition-colors hover:border-accent/50"
              >
                <span className="text-[11px] font-medium text-muted-foreground">
                  {label}
                </span>
                <span className="mt-0.5 font-mono text-base font-semibold tabular-nums text-foreground">
                  {count}
                </span>
              </button>
            ))}
          </div>
        </aside>
      </div>

      {/* Hand */}
      <div className="border-t border-border-subtle pt-3">
        <h2 className="mb-3 text-xs font-semibold tabular-nums text-foreground">
          Hand ({game.hand.length})
        </h2>
        {game.hand.length > 0 ? (
          <div className="flex flex-wrap items-center gap-3">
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
              className="text-base font-semibold tabular-nums text-foreground"
            >
              {openPile === "graveyard" ? "Graveyard" : "Exile"} (
              {game[openPile].length})
            </h2>

            {game[openPile].length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Inga kort i denna zon ännu.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {game[openPile].map((inst) => (
                  <li
                    key={inst.instanceId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border-subtle bg-background px-3 py-2 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => setInspectedCard(inst.card)}
                      className="font-medium text-foreground hover:text-accent"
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
