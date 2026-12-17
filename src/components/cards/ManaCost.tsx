"use client";

import { getManaSymbolStyle } from "@/lib/mtg-colors";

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

  const sizeClass =
    size === "md"
      ? "h-6 min-w-6 px-1 text-xs"
      : "h-5 min-w-5 px-0.5 text-[10px]";

  return (
    <span
      className="inline-flex flex-wrap items-center gap-1"
      aria-label={`Mana cost ${manaCost}`}
    >
      {tokens.map((token, idx) => (
        <span
          key={`${token}-${idx}`}
          className={`inline-flex items-center justify-center rounded-full border font-mono font-bold leading-none shadow-xs ${sizeClass} ${getManaSymbolStyle(token)}`}
        >
          {token}
        </span>
      ))}
    </span>
  );
}
