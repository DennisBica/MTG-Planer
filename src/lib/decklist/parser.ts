import type { BoardZone, MtgCard } from "@/types/mtg";

export interface ParsedDecklistEntry {
  lineNumber: number;
  quantity: number;
  name: string;
  board: BoardZone;
  setCode?: string;
  collectorNumber?: string;
}

export interface ParsedDecklistError {
  lineNumber: number;
  rawLine: string;
  reason: string;
}

export interface ParsedDecklistResult {
  entries: ParsedDecklistEntry[];
  errors: ParsedDecklistError[];
}

const SECTION_MAP: Record<string, BoardZone> = {
  commander: "commander",
  deck: "main",
  mainboard: "main",
  main: "main",
  sideboard: "side",
  side: "side",
  maybeboard: "maybe",
  maybe: "maybe",
};

const SECTION_HEADER_REGEX =
  /^(commander|deck|mainboard|main|sideboard|side|maybeboard|maybe)\s*:?$/i;
const SB_PREFIX_REGEX = /^sb:\s*/i;
const CARD_LINE_REGEX = /^(\d+)\s*x?\s+(.+)$/i;
const SET_SUFFIX_REGEX =
  /^(.+?)\s*[\(\[]([a-z0-9]{2,6})[\)\]]\s*([a-z0-9★\-]+)?\s*$/i;

/**
 * Tolkar en text-decklista (Arena / MTGO / Moxfield-format) rad för rad.
 */
export function parseDecklistText(rawText: string): ParsedDecklistResult {
  const entries: ParsedDecklistEntry[] = [];
  const errors: ParsedDecklistError[] = [];
  let currentBoard: BoardZone = "main";

  const lines = rawText.split(/\r?\n/);

  for (let i = 0; i < lines.length; i += 1) {
    const lineNumber = i + 1;
    const trimmed = lines[i].trim();

    if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith("//")) {
      continue;
    }

    const sectionMatch = trimmed.match(SECTION_HEADER_REGEX);
    if (sectionMatch) {
      currentBoard = SECTION_MAP[sectionMatch[1].toLowerCase()] ?? "main";
      continue;
    }

    let lineBoard: BoardZone = currentBoard;
    let body = trimmed;

    if (SB_PREFIX_REGEX.test(body)) {
      lineBoard = "side";
      body = body.replace(SB_PREFIX_REGEX, "");
    }

    const cardMatch = body.match(CARD_LINE_REGEX);
    if (!cardMatch) {
      errors.push({
        lineNumber,
        rawLine: trimmed,
        reason: "Ogiltigt radformat (förväntade t.ex. '4 Lightning Bolt').",
      });
      continue;
    }

    const quantity = Number(cardMatch[1]);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      errors.push({
        lineNumber,
        rawLine: trimmed,
        reason: "Antalet kort måste vara minst 1.",
      });
      continue;
    }

    // Rensa vanliga valfria suffix som *F* (foil) i Moxfield/Arena-export
    const cleanedRest = cardMatch[2].replace(/\s+\*[a-z]+\*$/i, "").trim();
    const setMatch = cleanedRest.match(SET_SUFFIX_REGEX);

    const name = (setMatch ? setMatch[1] : cleanedRest).trim();
    const setCode = setMatch?.[2]?.toLowerCase();
    const collectorNumber = setMatch?.[3]?.trim();

    if (!name) {
      errors.push({
        lineNumber,
        rawLine: trimmed,
        reason: "Kortnamn saknas på raden.",
      });
      continue;
    }

    entries.push({
      lineNumber,
      quantity,
      name,
      board: lineBoard,
      ...(setCode ? { setCode } : {}),
      ...(collectorNumber ? { collectorNumber } : {}),
    });
  }

  return { entries, errors };
}

function normalizeNameKey(name: string): string {
  return name.trim().toLowerCase();
}

function frontFaceNameKey(name: string): string {
  return name.split("//")[0].trim().toLowerCase();
}

/**
 * Matchar en tolkad textrad mot listan med kort som returnerats från `/api/cards/collection`.
 */
export function matchCardForEntry(
  entry: ParsedDecklistEntry,
  foundCards: MtgCard[]
): MtgCard | null {
  if (entry.setCode && entry.collectorNumber) {
    const exactPrint = foundCards.find(
      (c) =>
        c.setCode.toLowerCase() === entry.setCode &&
        c.collectorNumber.toLowerCase() === entry.collectorNumber?.toLowerCase()
    );
    if (exactPrint) return exactPrint;
  }

  const targetFull = normalizeNameKey(entry.name);
  const exactName = foundCards.find(
    (c) => normalizeNameKey(c.name) === targetFull
  );
  if (exactName) return exactName;

  const targetFront = frontFaceNameKey(entry.name);
  return (
    foundCards.find((c) => frontFaceNameKey(c.name) === targetFront) ?? null
  );
}
