"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Check, ChevronLeft, ChevronRight, Copy, Maximize2 } from "lucide-react";
import SlideCanvas from "./SlideCanvas";
import PresenterMode from "./PresenterMode";
import type { Deck } from "@/lib/types";
import type { Theme } from "@/lib/themes";

interface Props {
  deck: Deck;
  theme: Theme;
  /** Rendered below the talking points, with the active slide number. */
  footer?: (ctx: { active: number }) => ReactNode;
  /** Jump to a slide (1-based); a new nonce triggers a new jump. */
  focus?: { slide: number; nonce: number } | null;
  /** Slide numbers to mark as just updated. */
  changed?: number[];
}

const ghost =
  "inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-medium shadow-sm transition hover:bg-neutral-50 disabled:opacity-40 dark:border-neutral-700 dark:bg-neutral-900 dark:hover:bg-neutral-800";

function readTime(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  if (!words) return "~0 sec";
  const secs = Math.max(5, Math.round(words / 2.5 / 5) * 5);
  return secs >= 60 ? `~${Math.round(secs / 60)} min` : `~${secs} sec`;
}

export default function DeckViewer({ deck, theme, footer, focus, changed = [] }: Props) {
  const [active, setActive] = useState(0);
  const [dir, setDir] = useState<"next" | "prev">("next");
  const [presenting, setPresenting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [seenFocus, setSeenFocus] = useState(focus?.nonce);
  const last = deck.slides.length - 1;

  // Jump to the updated slide when a new revision lands (adjusting state during render).
  if (focus && focus.nonce !== seenFocus) {
    const target = Math.max(0, Math.min(focus.slide - 1, last));
    setSeenFocus(focus.nonce);
    setDir(target >= active ? "next" : "prev");
    setActive(target);
  }
  const slide = deck.slides[Math.min(active, last)];

  const go = (target: number) => {
    const next = Math.max(0, Math.min(target, last));
    setDir(next >= active ? "next" : "prev");
    setActive(next);
  };

  useEffect(() => {
    if (presenting) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowRight") {
        setDir("next");
        setActive((i) => Math.min(i + 1, last));
      }
      if (e.key === "ArrowLeft") {
        setDir("prev");
        setActive((i) => Math.max(i - 1, 0));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [last, presenting]);

  async function copyNotes() {
    try {
      await navigator.clipboard.writeText(slide.talkingPoints);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard can be blocked; the text is still on screen to select.
    }
  }

  return (
    <div className="space-y-4">
      <div
        key={`${slide.slideNumber}-${theme.id}`}
        className={`overflow-hidden rounded-xl border border-neutral-200 shadow-md dark:border-neutral-800 ${
          dir === "next" ? "rp-dir-next" : "rp-dir-prev"
        }`}
      >
        <SlideCanvas
          slide={slide}
          deck={deck}
          theme={theme}
          total={deck.slides.length}
          animate
          interactive
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => go(active - 1)}
            disabled={active === 0}
            aria-label="Previous slide"
            className={ghost}
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>

          <ol className="flex flex-wrap items-center gap-1.5" aria-label="Slides">
            {deck.slides.map((s, i) => (
              <li key={s.slideNumber} className="group relative">
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-current={i === active ? "step" : undefined}
                  aria-label={`Slide ${s.slideNumber}: ${s.heading}`}
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-full border text-sm font-medium tabular-nums transition focus-visible:outline-2 focus-visible:outline-blue-500 ${
                    i === active
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "border-neutral-300 hover:border-blue-500 hover:text-blue-600 dark:border-neutral-700"
                  } ${changed.includes(s.slideNumber) ? "ring-2 ring-emerald-400 ring-offset-1 ring-offset-transparent" : ""}`}
                >
                  {s.slideNumber}
                </button>
                <span
                  role="tooltip"
                  className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 w-max max-w-[220px] -translate-x-1/2 rounded-md bg-neutral-900 px-2.5 py-1.5 text-xs text-white opacity-0 shadow-lg transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 dark:bg-neutral-100 dark:text-neutral-900"
                >
                  {s.heading}
                </span>
              </li>
            ))}
          </ol>

          <button
            type="button"
            onClick={() => go(active + 1)}
            disabled={active === last}
            aria-label="Next slide"
            className={ghost}
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>

        <button type="button" onClick={() => setPresenting(true)} className={ghost}>
          <Maximize2 size={15} aria-hidden="true" /> Present
        </button>
      </div>

      <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            Talking points
            <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-normal text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
              {readTime(slide.talkingPoints)}
            </span>
          </h3>
          <button
            type="button"
            onClick={copyNotes}
            disabled={!slide.talkingPoints}
            className={ghost}
            aria-live="polite"
          >
            {copied ? (
              <>
                <Check size={15} aria-hidden="true" /> Copied ✅
              </>
            ) : (
              <>
                <Copy size={15} aria-hidden="true" /> Copy Talking Points
              </>
            )}
          </button>
        </div>
        <p
          key={slide.slideNumber}
          className="rp-fade-up text-sm leading-relaxed text-neutral-700 dark:text-neutral-300"
        >
          {slide.talkingPoints ||
            "Talking points for this slide are on their way. Regenerate the deck to refresh them. ℹ️"}
        </p>
      </div>

      {footer?.({ active })}

      {presenting && (
        <PresenterMode
          deck={deck}
          theme={theme}
          start={active}
          onClose={(i) => {
            setPresenting(false);
            setActive(i);
          }}
        />
      )}
    </div>
  );
}
