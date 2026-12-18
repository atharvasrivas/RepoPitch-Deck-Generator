"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { NotebookPen, X } from "lucide-react";
import SlideCanvas from "./SlideCanvas";
import type { Deck } from "@/lib/types";
import type { Theme } from "@/lib/themes";

interface Props {
  deck: Deck;
  theme: Theme;
  start: number;
  onClose: (lastIndex: number) => void;
}

export default function PresenterMode({ deck, theme, start, onClose }: Props) {
  const [index, setIndex] = useState(start);
  const [notesOpen, setNotesOpen] = useState(false);
  // Keeps the latest index available to the fullscreen listener.
  const indexRef = useRef(start);
  useEffect(() => {
    indexRef.current = index;
  }, [index]);
  const last = deck.slides.length - 1;
  const slide = deck.slides[index];

  const close = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    onClose(index);
  }, [index, onClose]);

  useEffect(() => {
    document.documentElement.requestFullscreen?.().catch(() => {});
    const onFs = () => {
      if (!document.fullscreenElement) onClose(indexRef.current);
    };
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        setIndex((i) => Math.min(i + 1, last));
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        setIndex((i) => Math.max(i - 1, 0));
      } else if (e.key.toLowerCase() === "n") {
        setNotesOpen((o) => !o);
      } else if (e.key === "Escape") {
        close();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [last, close]);

  const reserved = notesOpen ? "30vh" : "0px";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Presenter mode"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black"
    >
      <div
        key={index}
        className="rp-fade-up"
        style={{ width: `min(100vw, calc((100vh - ${reserved}) * 16 / 9))` }}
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

      <div className="absolute right-3 top-3 flex gap-2 opacity-60 transition-opacity hover:opacity-100 focus-within:opacity-100">
        <button
          type="button"
          onClick={() => setNotesOpen((o) => !o)}
          aria-pressed={notesOpen}
          className="inline-flex items-center gap-1.5 rounded-md bg-white/15 px-3 py-1.5 text-sm text-white hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white"
        >
          <NotebookPen size={15} aria-hidden="true" /> Notes (N)
        </button>
        <button
          type="button"
          onClick={close}
          aria-label="Exit presenter mode"
          className="inline-flex items-center gap-1.5 rounded-md bg-white/15 px-3 py-1.5 text-sm text-white hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white"
        >
          <X size={15} aria-hidden="true" /> Exit (Esc)
        </button>
      </div>

      {notesOpen && (
        <aside
          aria-label="Speaker notes"
          className="rp-fade-up absolute inset-x-0 bottom-0 h-[30vh] overflow-auto bg-neutral-900 px-8 py-5 text-lg leading-relaxed text-neutral-100"
        >
          <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-neutral-400">
            Slide {slide.slideNumber} · {slide.heading}
          </p>
          {slide.talkingPoints || "Talking points for this slide are on their way. ℹ️"}
        </aside>
      )}
    </div>
  );
}
