"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Loader2,
  Upload,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { addCardToDeck } from "@/lib/deckbuilder/deck-operations";
import { exportDecklistText } from "@/lib/decklist/exporter";
import {
  matchCardForEntry,
  parseDecklistText,
  type ParsedDecklistEntry,
  type ParsedDecklistError,
} from "@/lib/decklist/parser";
import type { Deck, DeckCard, MtgCard } from "@/types/mtg";

interface ImportExportModalProps {
  open: boolean;
  deck: Deck;
  onClose: () => void;
  onImportCards: (nextCards: DeckCard[]) => void;
}

type ModalTab = "import" | "export";
type ImportMode = "append" | "replace";

interface PendingReview {
  matched: Array<{ entry: ParsedDecklistEntry; card: MtgCard }>;
  syntaxErrors: ParsedDecklistError[];
  notFoundLines: string[];
}

function toCollectionIdentifier(entry: ParsedDecklistEntry) {
  if (entry.setCode && entry.collectorNumber) {
    return { set: entry.setCode, collectorNumber: entry.collectorNumber };
  }
  if (entry.setCode) {
    return { name: entry.name, set: entry.setCode };
  }
  return { name: entry.name };
}

function slugifyFilename(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${slug || "deck"}.txt`;
}

export function ImportExportModal({
  open,
  deck,
  onClose,
  onImportCards,
}: ImportExportModalProps) {
  const [tab, setTab] = useState<ModalTab>("import");
  const [rawText, setRawText] = useState("");
  const [importMode, setImportMode] = useState<ImportMode>("append");
  const [isImporting, setIsImporting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [pendingReview, setPendingReview] = useState<PendingReview | null>(
    null
  );

  const [includeSetInfo, setIncludeSetInfo] = useState(false);
  const [copied, setCopied] = useState(false);

  const exportedText = useMemo(
    () => exportDecklistText(deck, { includeSetInfo }),
    [deck, includeSetInfo]
  );

  const applyImportedEntries = (
    matched: Array<{ entry: ParsedDecklistEntry; card: MtgCard }>
  ) => {
    let nextCards = importMode === "replace" ? [] : [...deck.cards];
    for (const { entry, card } of matched) {
      nextCards = addCardToDeck(nextCards, card, entry.board, entry.quantity);
    }
    onImportCards(nextCards);
    setRawText("");
    setPendingReview(null);
    setApiError(null);
    onClose();
  };

  const handleImportSubmit = async () => {
    setApiError(null);
    setPendingReview(null);

    const parsed = parseDecklistText(rawText);
    if (parsed.entries.length === 0) {
      if (parsed.errors.length > 0) {
        setPendingReview({
          matched: [],
          syntaxErrors: parsed.errors,
          notFoundLines: [],
        });
      } else {
        setApiError("Klistra in minst ett kort att importera.");
      }
      return;
    }

    // Deduplicera identifierare för effektiv batch-uppslagning
    const uniqueMap = new Map<
      string,
      ReturnType<typeof toCollectionIdentifier>
    >();
    for (const entry of parsed.entries) {
      const id = toCollectionIdentifier(entry);
      uniqueMap.set(JSON.stringify(id).toLowerCase(), id);
    }

    setIsImporting(true);
    try {
      const res = await fetch("/api/cards/collection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifiers: Array.from(uniqueMap.values()) }),
      });
      const data = (await res.json()) as {
        found?: MtgCard[];
        notFound?: string[];
        error?: string;
      };

      if (!res.ok) {
        throw new Error(
          data.error ?? "Kunde inte slå upp korten mot Scryfall."
        );
      }

      const foundCards = data.found ?? [];
      const matched: Array<{ entry: ParsedDecklistEntry; card: MtgCard }> = [];
      const notFoundLines: string[] = [];

      for (const entry of parsed.entries) {
        const card = matchCardForEntry(entry, foundCards);
        if (card) {
          matched.push({ entry, card });
        } else {
          notFoundLines.push(`Rad ${entry.lineNumber}: ${entry.name}`);
        }
      }

      if (parsed.errors.length === 0 && notFoundLines.length === 0) {
        applyImportedEntries(matched);
      } else {
        setPendingReview({
          matched,
          syntaxErrors: parsed.errors,
          notFoundLines,
        });
      }
    } catch (err: unknown) {
      setApiError(
        err instanceof Error ? err.message : "Ett fel uppstod vid import."
      );
    } finally {
      setIsImporting(false);
    }
  };

  const handleCopy = async () => {
    if (!exportedText) return;
    try {
      await navigator.clipboard.writeText(exportedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setApiError("Kunde inte kopiera till urklipp i denna webbläsare.");
    }
  };

  const handleDownload = () => {
    if (!exportedText) return;
    const blob = new Blob([exportedText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = slugifyFilename(deck.name);
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      labelledBy="import-export-modal-title"
      closeLabel="Stäng import/export"
      maxWidthClass="max-w-2xl"
    >
      <h2
        id="import-export-modal-title"
        className="text-xl font-bold tracking-tight text-foreground"
      >
        Importera & Exportera decklista
      </h2>

      {/* Flikar */}
      <div
        role="tablist"
        aria-label="Import eller export"
        className="mt-4 inline-flex rounded-lg border border-border-subtle bg-background p-1 text-xs"
      >
        {(
          [
            ["import", "Importera textlista"],
            ["export", "Exportera textlista"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => {
              setTab(key);
              setApiError(null);
            }}
            className={`rounded-md px-3.5 py-1.5 font-semibold transition-colors ${
              tab === key
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "import" ? (
        <div className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="decklist-import-textarea"
              className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground"
            >
              Klistra in decklista (Arena / MTGO / Moxfield-format)
            </label>
            <textarea
              id="decklist-import-textarea"
              rows={9}
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                if (pendingReview) setPendingReview(null);
                if (apiError) setApiError(null);
              }}
              placeholder={
                "Commander\n1 Atraxa, Praetors' Voice (ONE) 196\n\nDeck\n1 Sol Ring\n4 Lightning Bolt\n\nSideboard\n2 Rest in Peace"
              }
              className="w-full rounded-lg border border-border-subtle bg-background p-3 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="inline-flex cursor-pointer items-center gap-2 text-foreground">
              <input
                type="radio"
                name="import-mode"
                checked={importMode === "append"}
                onChange={() => setImportMode("append")}
                className="accent-accent"
              />
              <span>Lägg till i nuvarande deck</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-foreground">
              <input
                type="radio"
                name="import-mode"
                checked={importMode === "replace"}
                onChange={() => setImportMode("replace")}
                className="accent-accent"
              />
              <span>Ersätt nuvarande kort i decket</span>
            </label>
          </div>

          {apiError && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200"
            >
              {apiError}
            </div>
          )}

          {pendingReview && (
            <div
              role="alert"
              className="space-y-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-100"
            >
              <div className="flex items-center gap-2 font-semibold text-amber-300">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>
                  Vissa rader kunde inte importeras (
                  {pendingReview.matched.length} matchade kort hittades)
                </span>
              </div>

              {pendingReview.syntaxErrors.length > 0 && (
                <div>
                  <p className="font-semibold">Ogiltigt radformat:</p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4">
                    {pendingReview.syntaxErrors.map((err) => (
                      <li key={`${err.lineNumber}-${err.rawLine}`}>
                        Rad {err.lineNumber}: &quot;{err.rawLine}&quot; —{" "}
                        {err.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {pendingReview.notFoundLines.length > 0 && (
                <div>
                  <p className="font-semibold">Hittades inte hos Scryfall:</p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4">
                    {pendingReview.notFoundLines.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
              )}

              {pendingReview.matched.length > 0 && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => applyImportedEntries(pendingReview.matched)}
                    className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-stone-950 transition-colors hover:bg-amber-400"
                  >
                    Importera {pendingReview.matched.length} matchade kort ändå
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-border-subtle bg-surface-elevated px-4 py-2 text-sm font-medium text-foreground"
            >
              Avbryt
            </button>
            <button
              type="button"
              disabled={isImporting}
              onClick={handleImportSubmit}
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-60"
            >
              {isImporting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {isImporting ? "Hämtar kort..." : "Importera decklista"}
              </span>
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-foreground">
            <input
              type="checkbox"
              checked={includeSetInfo}
              onChange={(e) => setIncludeSetInfo(e.target.checked)}
              className="accent-accent"
            />
            <span>Inkludera set-kod och samlarnummer (Arena-format)</span>
          </label>

          {exportedText ? (
            <textarea
              readOnly
              rows={10}
              value={exportedText}
              aria-label="Exporterad decklista"
              className="w-full rounded-lg border border-border-subtle bg-background p-3 font-mono text-xs text-foreground focus:border-accent focus:outline-none"
            />
          ) : (
            <p className="rounded-lg border border-dashed border-border-subtle p-6 text-center text-sm text-muted-foreground">
              Decket innehåller inga kort att exportera ännu.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              disabled={!exportedText}
              onClick={handleCopy}
              className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-surface-elevated px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-accent/50 disabled:opacity-50"
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{copied ? "Kopierat!" : "Kopiera till urklipp"}</span>
            </button>

            <button
              type="button"
              disabled={!exportedText}
              onClick={handleDownload}
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Ladda ner .txt</span>
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
