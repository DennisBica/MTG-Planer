"use client";

import { useParams } from "next/navigation";
import { PlaytestBoard } from "@/components/playtest/PlaytestBoard";

export default function DeckPlaytestPage() {
  const params = useParams<{ id: string }>();
  const deckId = typeof params?.id === "string" ? params.id : "";
  return <PlaytestBoard deckId={deckId} />;
}
