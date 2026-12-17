import {
  DECK_FORMAT_LABELS,
  MANA_COLORS,
  type Deck,
  type DeckCard,
  type DeckFormat,
  type ManaColor,
  type MtgCard,
} from "@/types/mtg";

export type ValidationSeverity = "error" | "warning";

export interface ValidationIssue {
  severity: ValidationSeverity;
  code: string;
  message: string;
  cardName?: string;
}

export interface DeckValidationResult {
  isLegal: boolean;
  format: DeckFormat;
  issues: ValidationIssue[];
  cardIssues: Record<string, ValidationIssue[]>;
}

export const COMPETITIVE_FORMATS: readonly Exclude<DeckFormat, "casual">[] = [
  "commander",
  "standard",
  "modern",
  "pioneer",
  "pauper",
  "legacy",
  "vintage",
];

function frontTypeLine(card: MtgCard): string {
  return card.typeLine.split("//")[0].toLowerCase();
}

function isBasicLand(card: MtgCard): boolean {
  const type = frontTypeLine(card);
  return (
    (type.includes("basic") && type.includes("land")) ||
    card.name.trim().toLowerCase() === "wastes"
  );
}

function isLegendaryBackground(card: MtgCard): boolean {
  const type = frontTypeLine(card);
  return (
    type.includes("legendary") &&
    type.includes("enchantment") &&
    type.includes("background")
  );
}

function hasStandalonePartner(card: MtgCard): boolean {
  const text = card.oracleText.toLowerCase();
  return (
    /\bpartner\b/.test(text) && !/\bpartner with\b/.test(text)
  );
}

function hasPartnerWith(card: MtgCard, otherName: string): boolean {
  const text = card.oracleText.toLowerCase();
  const frontOther = otherName.split("//")[0].trim().toLowerCase();
  return text.includes(`partner with ${frontOther}`);
}

function isValidCommanderCard(card: MtgCard, allowBackground: boolean): boolean {
  const type = frontTypeLine(card);
  const text = card.oracleText.toLowerCase();

  if (
    type.includes("legendary") &&
    (type.includes("creature") ||
      type.includes("vehicle") ||
      type.includes("spacecraft"))
  ) {
    return true;
  }

  if (text.includes("can be your commander")) {
    return true;
  }

  return allowBackground && isLegendaryBackground(card);
}

function isValidCommanderPair(a: MtgCard, b: MtgCard): boolean {
  if (hasStandalonePartner(a) && hasStandalonePartner(b)) return true;
  if (hasPartnerWith(a, b.name) && hasPartnerWith(b, a.name)) return true;

  const textA = a.oracleText.toLowerCase();
  const textB = b.oracleText.toLowerCase();

  if (
    textA.includes("friends forever") &&
    textB.includes("friends forever")
  ) {
    return true;
  }

  if (
    (textA.includes("choose a background") && isLegendaryBackground(b)) ||
    (textB.includes("choose a background") && isLegendaryBackground(a))
  ) {
    return true;
  }

  const isDoctor = (c: MtgCard) => {
    const t = frontTypeLine(c);
    return t.includes("time lord") && t.includes("doctor");
  };
  if (
    (isDoctor(a) && textB.includes("doctor's companion")) ||
    (isDoctor(b) && textA.includes("doctor's companion"))
  ) {
    return true;
  }

  return false;
}

export function getCardCopyLimit(card: MtgCard, format: DeckFormat): number {
  if (format === "casual" || isBasicLand(card)) return Infinity;

  const text = card.oracleText.toLowerCase();
  if (text.includes("a deck can have any number of cards named")) {
    return Infinity;
  }
  if (text.includes("a deck can have up to seven cards named")) return 7;
  if (text.includes("a deck can have up to nine cards named")) return 9;

  return format === "commander" ? 1 : 4;
}

function formatIdentityLabel(colors: Set<ManaColor>): string {
  const ordered = MANA_COLORS.filter((c) => colors.has(c));
  return ordered.length > 0 ? ordered.join(", ") : "Färglös";
}

function sumQuantities(cards: DeckCard[]): number {
  return cards.reduce((sum, entry) => sum + entry.quantity, 0);
}

/**
 * Validerar ett deck mot reglerna för valt MTG-format.
 * Kort i `maybe` (Maybeboard) räknas aldrig in och orsakar aldrig fel.
 */
export function validateDeck(
  deck: Deck,
  targetFormat: DeckFormat = deck.format
): DeckValidationResult {
  const issues: ValidationIssue[] = [];
  const addIssue = (issue: ValidationIssue) => issues.push(issue);

  // Maybeboard ignoreras alltid i format- och legalitetskontroller
  const commanderEntries = deck.cards.filter((c) => c.board === "commander");
  const mainEntries = deck.cards.filter((c) => c.board === "main");
  const sideEntries = deck.cards.filter((c) => c.board === "side");
  const activeEntries = [...commanderEntries, ...mainEntries, ...sideEntries];

  const commanderCount = sumQuantities(commanderEntries);
  const mainCount = sumQuantities(mainEntries);
  const sideCount = sumQuantities(sideEntries);

  // 1. Storleks- och zonregler
  if (targetFormat === "commander") {
    const totalDeckSize = commanderCount + mainCount;
    if (totalDeckSize !== 100) {
      addIssue({
        severity: "error",
        code: "COMMANDER_DECK_SIZE",
        message: `Commander-deck måste innehålla exakt 100 kort (just nu ${totalDeckSize}).`,
      });
    }

    if (commanderCount === 0) {
      addIssue({
        severity: "error",
        code: "MISSING_COMMANDER",
        message: "Välj minst en Commander i Commander-zonen.",
      });
    } else if (commanderCount > 2) {
      addIssue({
        severity: "error",
        code: "TOO_MANY_COMMANDERS",
        message: `Ett Commander-deck får ha max 2 Commanders (just nu ${commanderCount}).`,
      });
    } else {
      const commanderCards = commanderEntries.flatMap((entry) =>
        Array.from({ length: entry.quantity }, () => entry.card)
      );
      const allowBackground = commanderCards.length === 2;

      for (const cmd of commanderCards) {
        if (!isValidCommanderCard(cmd, allowBackground)) {
          addIssue({
            severity: "error",
            code: "INVALID_COMMANDER",
            cardName: cmd.name,
            message: `${cmd.name} kan inte användas som Commander.`,
          });
        }
      }

      if (
        commanderCards.length === 2 &&
        !isValidCommanderPair(commanderCards[0], commanderCards[1])
      ) {
        addIssue({
          severity: "error",
          code: "INVALID_COMMANDER_PAIR",
          message: `${commanderCards[0].name} och ${commanderCards[1].name} har inte en giltig Partner/Background-kombination.`,
        });
      }
    }

    if (sideCount > 0) {
      addIssue({
        severity: "error",
        code: "COMMANDER_NO_SIDEBOARD",
        message: `Officiell Commander använder inte sideboard (${sideCount} kort i Sideboard — flytta till Mainboard eller Maybeboard).`,
      });
    }
  } else if (targetFormat !== "casual") {
    if (commanderCount > 0) {
      addIssue({
        severity: "error",
        code: "COMMANDER_NOT_ALLOWED",
        message: `${DECK_FORMAT_LABELS[targetFormat]} använder inte Commander-zonen (${commanderCount} kort).`,
      });
    }
    if (mainCount < 60) {
      addIssue({
        severity: "error",
        code: "MIN_DECK_SIZE",
        message: `Mainboard måste innehålla minst 60 kort i ${DECK_FORMAT_LABELS[targetFormat]} (just nu ${mainCount}).`,
      });
    }
    if (sideCount > 15) {
      addIssue({
        severity: "error",
        code: "MAX_SIDEBOARD_SIZE",
        message: `Sideboard får innehålla max 15 kort (just nu ${sideCount}).`,
      });
    }
  }

  // 2. Aggregera aktiva kort per engelskt kortnamn för kopie- och legalitetskontroll
  const cardsByName = new Map<string, { card: MtgCard; totalQty: number }>();
  for (const entry of activeEntries) {
    const existing = cardsByName.get(entry.card.name);
    if (existing) {
      existing.totalQty += entry.quantity;
    } else {
      cardsByName.set(entry.card.name, {
        card: entry.card,
        totalQty: entry.quantity,
      });
    }
  }

  // 3. Kortlegalitet & kopiegräns
  if (targetFormat !== "casual") {
    const formatName = DECK_FORMAT_LABELS[targetFormat];

    for (const { card, totalQty } of cardsByName.values()) {
      const status = card.legalities[targetFormat] ?? "not_legal";

      if (status === "banned") {
        addIssue({
          severity: "error",
          code: "CARD_BANNED",
          cardName: card.name,
          message: `${card.name} är bannlyst (banned) i ${formatName}.`,
        });
      } else if (status === "not_legal") {
        addIssue({
          severity: "error",
          code: "CARD_NOT_LEGAL",
          cardName: card.name,
          message: `${card.name} är inte legalt i ${formatName}.`,
        });
      } else if (status === "restricted" && totalQty > 1) {
        addIssue({
          severity: "error",
          code: "CARD_RESTRICTED_LIMIT",
          cardName: card.name,
          message: `${card.name} är restricted i ${formatName} (max 1 kopia, just nu ${totalQty}).`,
        });
      }

      const copyLimit = getCardCopyLimit(card, targetFormat);
      if (totalQty > copyLimit) {
        addIssue({
          severity: "error",
          code: "COPY_LIMIT_EXCEEDED",
          cardName: card.name,
          message: `${card.name} överstiger kopiegränsen i ${formatName} (max ${copyLimit}, just nu ${totalQty}).`,
        });
      }
    }
  }

  // 4. Commander Color Identity-kontroll
  if (targetFormat === "commander" && commanderEntries.length > 0) {
    const allowedIdentity = new Set<ManaColor>(
      commanderEntries.flatMap((entry) => entry.card.colorIdentity)
    );
    const allowedLabel = formatIdentityLabel(allowedIdentity);

    for (const { card } of cardsByName.values()) {
      const disallowed = card.colorIdentity.filter(
        (color) => !allowedIdentity.has(color)
      );
      if (disallowed.length > 0) {
        addIssue({
          severity: "error",
          code: "COLOR_IDENTITY_VIOLATION",
          cardName: card.name,
          message: `${card.name} (${disallowed.join(", ")}) matchar inte din Commanders färgidentitet (${allowedLabel}).`,
        });
      }
    }
  }

  const cardIssues: Record<string, ValidationIssue[]> = {};
  for (const issue of issues) {
    if (!issue.cardName) continue;
    cardIssues[issue.cardName] = [...(cardIssues[issue.cardName] ?? []), issue];
  }

  return {
    isLegal: issues.every((issue) => issue.severity !== "error"),
    format: targetFormat,
    issues,
    cardIssues,
  };
}

/**
 * Returnerar vilka tävlingsformat som decket i sitt nuvarande skick är 100 % legalt i.
 */
export function getLegalFormatsOverview(deck: Deck): DeckFormat[] {
  return COMPETITIVE_FORMATS.filter((fmt) => validateDeck(deck, fmt).isLegal);
}
