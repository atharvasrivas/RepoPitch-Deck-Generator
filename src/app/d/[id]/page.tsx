"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import SharedDeck from "@/components/SharedDeck";
import { backend } from "@/lib/backend";
import type { ThemeId } from "@/lib/themes";
import type { Deck } from "@/lib/types";

/** Share links hosted in the database, e.g. /d/3f9a1c0b7d2e. */
export default function SharedById() {
  const { id } = useParams<{ id: string }>();
  const [state, setState] = useState<"loading" | "missing" | { deck: Deck; themeId: ThemeId }>("loading");

  useEffect(() => {
    backend
      .getShare(id)
      .then((r) => setState(r ?? "missing"))
      .catch(() => setState("missing"));
  }, [id]);

  if (state === "loading") return <p className="p-8 text-sm text-neutral-500">Opening the deck… ⏳</p>;
  if (state === "missing") {
    return (
      <main className="mx-auto max-w-md flex-1 px-4 py-16 text-center">
        <p className="text-sm">We couldn&apos;t find that deck. The link may be mistyped or no longer available. ℹ️</p>
        <Link href="/" className="mt-4 inline-block text-sm font-medium text-blue-600 hover:underline">
          Create your own deck
        </Link>
      </main>
    );
  }
  return <SharedDeck deck={state.deck} themeId={state.themeId} />;
}
