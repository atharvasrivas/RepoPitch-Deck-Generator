"use client";

import Link from "next/link";
import SlideCanvas from "./SlideCanvas";
import DeckViewer from "./DeckViewer";
import ExportToolbar from "./ExportToolbar";
import { getTheme, type ThemeId } from "@/lib/themes";
import type { Deck } from "@/lib/types";

/** Read-only deck page used by both share-link routes. */
export default function SharedDeck({ deck, themeId }: { deck: Deck; themeId: ThemeId }) {
  const theme = getTheme(themeId);
  return (
    <>
      <main className="no-print mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight">{deck.title}</h1>
            <p className="text-sm text-neutral-500">
              Shared pitch deck · made with{" "}
              <Link href="/" className="text-blue-600 hover:underline">
                RepoPitch
              </Link>
            </p>
          </div>
          <ExportToolbar deck={deck} theme={theme} themeId={themeId} />
        </div>
        <DeckViewer deck={deck} theme={theme} />
      </main>
      <div className="print-deck" aria-hidden="true">
        {deck.slides.map((s) => (
          <div key={s.slideNumber} className="print-slide">
            <SlideCanvas slide={s} deck={deck} theme={theme} total={deck.slides.length} />
          </div>
        ))}
      </div>
    </>
  );
}
