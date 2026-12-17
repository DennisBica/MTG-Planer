"use client";

import { useState } from "react";
import Image from "next/image";
import { getManaSymbolStyle, toScryfallSymbolUrl } from "@/lib/mtg-colors";

interface ManaSymbolProps {
  symbol: string;
  size?: "sm" | "md";
  decorative?: boolean;
}

export function ManaSymbol({
  symbol,
  size = "sm",
  decorative = false,
}: ManaSymbolProps) {
  const [failed, setFailed] = useState(false);
  const cleaned = symbol.trim().replace(/^\{|\}$/g, "");
  const svgUrl = failed ? null : toScryfallSymbolUrl(cleaned);
  const px = size === "md" ? 20 : 16;

  if (svgUrl) {
    return (
      <Image
        src={svgUrl}
        alt={decorative ? "" : `{${cleaned}}`}
        aria-hidden={decorative || undefined}
        width={px}
        height={px}
        unoptimized
        onError={() => setFailed(true)}
        className="inline-block shrink-0 select-none"
      />
    );
  }

  const fallbackClass =
    size === "md"
      ? "h-5 min-w-5 px-1 text-[11px]"
      : "h-4 min-w-4 px-0.5 text-[9px]";

  return (
    <span
      aria-hidden={decorative || undefined}
      className={`inline-flex items-center justify-center rounded-full border font-mono font-bold leading-none ${fallbackClass} ${getManaSymbolStyle(cleaned)}`}
    >
      {cleaned}
    </span>
  );
}

interface ManaCostProps {
  manaCost: string;
  size?: "sm" | "md";
}

export function ManaCost({ manaCost, size = "sm" }: ManaCostProps) {
  if (!manaCost.trim()) return null;

  const tokens = Array.from(manaCost.matchAll(/\{([^}]+)\}/g), (m) => m[1]);
  if (tokens.length === 0) {
    return (
      <span className="font-mono text-xs text-muted-foreground">{manaCost}</span>
    );
  }

  return (
    <span
      className="inline-flex flex-wrap items-center gap-0.5"
      aria-label={`Mana cost ${manaCost}`}
    >
      {tokens.map((token, idx) => (
        <ManaSymbol key={`${token}-${idx}`} symbol={token} size={size} decorative />
      ))}
    </span>
  );
}
