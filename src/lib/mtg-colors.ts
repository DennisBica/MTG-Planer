import type { ManaColor } from "@/types/mtg";

export type ManaColorOrColorless = ManaColor | "C";

export const MANA_COLOR_STYLES: Record<ManaColorOrColorless, string> = {
  W: "bg-amber-100 text-stone-900 border-amber-300",
  U: "bg-sky-500 text-slate-950 border-sky-300",
  B: "bg-zinc-800 text-zinc-100 border-zinc-500",
  R: "bg-red-500 text-white border-red-300",
  G: "bg-emerald-600 text-white border-emerald-400",
  C: "bg-slate-400 text-slate-950 border-slate-200",
};

export const MANA_FILTER_OPTIONS: ReadonlyArray<{
  value: ManaColorOrColorless;
  label: string;
}> = [
  { value: "W", label: "Vit (W)" },
  { value: "U", label: "Blå (U)" },
  { value: "B", label: "Svart (B)" },
  { value: "R", label: "Röd (R)" },
  { value: "G", label: "Grön (G)" },
  { value: "C", label: "Färglös (C)" },
];

export function getManaSymbolStyle(token: string): string {
  const primary = token.toUpperCase().split("/")[0] as ManaColorOrColorless;
  return (
    MANA_COLOR_STYLES[primary] ??
    "bg-slate-600 text-slate-100 border-slate-400"
  );
}
