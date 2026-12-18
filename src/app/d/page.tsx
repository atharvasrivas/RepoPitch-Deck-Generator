"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import SharedDeck from "@/components/SharedDeck";
import { decodeShare } from "@/lib/share";
import type { ThemeId } from "@/lib/themes";
import type { Deck } from "@/lib/types";

/** Share links that carry the deck itself in the URL fragment. */
export default function SharedFromHash() {
  const [state, setState] = useState<"loading" | "missing" | { deck: Deck; themeId: ThemeId }>("loading");

  useEffect(() => {
    const payload = window.location.hash.slice(1);
    let live = true;
    const run = async () => {
      const r = payload ? await decodeShare(payload) : null;
      if (live) setState(r ?? "missing");
    };
    void run();
    return () => {
      live = false;
    };
  }, []);

  if (state === "loading") return <p className="p-8 text-sm text-neutral-500">Opening the deck… ⏳</p>;
  if (state === "missing") {
    return (
      <main className="mx-auto max-w-md flex-1 px-4 py-16 text-center">
        <p className="text-sm">We couldn&apos;t open that deck link. It may be incomplete — ask for a fresh one. ℹ️</p>
        <Link href="/" className="mt-4 inline-block text-sm font-medium text-blue-600 hover:underline">
          Create your own deck
        </Link>
      </main>
    );
  }
  return <SharedDeck deck={state.deck} themeId={state.themeId} />;
}
