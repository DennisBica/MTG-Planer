"use client";

import { useParams } from "next/navigation";
import { DeckWorkspace } from "@/components/deckbuilder/DeckWorkspace";

export default function DeckDetailPage() {
  const params = useParams<{ id: string }>();
  const deckId = typeof params?.id === "string" ? params.id : "";
  return <DeckWorkspace deckId={deckId} />;
}
