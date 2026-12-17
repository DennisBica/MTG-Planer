"use client";

interface ManaCostProps {
  manaCost: string;
  size?: "sm" | "md";
}

const SYMBOL_STYLES: Record<string, string> = {
  W: "bg-amber-100 text-stone-900 border-amber-300",
  U: "bg-sky-500 text-slate-950 border-sky-300",
  B: "bg-zinc-800 text-zinc-100 border-zinc-500",
  R: "bg-red-500 text-white border-red-300",
  G: "bg-emerald-600 text-white border-emerald-400",
  C: "bg-slate-400 text-slate-950 border-slate-200",
};

function getSymbolStyle(token: string): string {
  const upper = token.toUpperCase();
  if (SYMBOL_STYLES[upper]) {
    return SYMBOL_STYLES[upper];
  }
  if (upper.includes("/")) {
    const primary = upper.split("/")[0];
    if (SYMBOL_STYLES[primary]) {
      return SYMBOL_STYLES[primary];
    }
  }
  return "bg-slate-600 text-slate-100 border-slate-400";
}

/**
 * Renderar Scryfalls mana-strängar (t.ex. "{2}{U}{B}") som tydliga mana-symboler.
 */
export function ManaCost({ manaCost, size = "sm" }: ManaCostProps) {
  if (!manaCost.trim()) {
    return null;
  }

  const tokens = Array.from(manaCost.matchAll(/\{([^}]+)\}/g)).map(
    (match) => match[1]
  );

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
          className={`inline-flex items-center justify-center rounded-full border font-mono font-bold leading-none shadow-xs ${sizeClass} ${getSymbolStyle(token)}`}
        >
          {token}
        </span>
      ))}
    </span>
  );
}
