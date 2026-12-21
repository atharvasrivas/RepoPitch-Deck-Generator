"use client";

import { useState } from "react";
import { ChevronDown, Loader2, MessageSquarePlus } from "lucide-react";
import { reviseDeck } from "@/lib/client/revise";
import { backend } from "@/lib/backend";
import type { Deck } from "@/lib/types";
import type { NoticeState } from "./Notice";

interface Props {
  deck: Deck;
  /** 0-based index of the slide being viewed. */
  active: number;
  onDeckChange: (deck: Deck) => void;
  onNotice: (n: NoticeState) => void;
}

const EXAMPLES = [
  "Make this slide less technical",
  "Add more detail on the database layer",
  "Shorten the talking points",
];

export default function RevisionBox({ deck, active, onDeckChange, onNotice }: Props) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [alt, setAlt] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = note.trim();
    if (!text || busy) return;
    setBusy(true);
    setAlt(null);
    try {
      const result = await reviseDeck(deck, text, active + 1);
      if (result.supported) {
        onDeckChange(result.deck);
        onNotice({
          kind: "success",
          text:
            result.changed.length === 1
              ? "Slide updated based on your note. ✅"
              : "Changes applied across your deck. ✅",
        });
        setNote("");
      } else {
        void backend
          .logNote({
            repoUrl: deck.repoUrl,
            slideNumber: active + 1,
            note: text,
            outcome: "not supported",
          })
          .catch(() => {});
        setAlt(result.alternative);
        onNotice({
          kind: "info",
          text: result.alternative
            ? "That change isn't supported yet, but we've saved your note and kept your current slide intact. 🛠️"
            : `${result.message || "No slide text needed to change for that note."} ℹ️`,
        });
      }
    } catch (err) {
      onNotice({
        kind: "info",
        text: err instanceof Error ? err.message : "Taking a little longer than usual. Please try again. 🔄",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-semibold"
      >
        <span className="inline-flex items-center gap-2">
          <MessageSquarePlus size={16} aria-hidden="true" /> Request a Change
        </span>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <form onSubmit={submit} className="rp-fade-up space-y-3 border-t border-neutral-200 px-4 py-4 dark:border-neutral-800">
          <label htmlFor="revise-note" className="block text-sm text-neutral-600 dark:text-neutral-400">
            Describe the edit in plain English. It applies to slide {active + 1} unless you name another.
          </label>
          <textarea
            id="revise-note"
            rows={3}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Make Slide 2 less technical"
            className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-neutral-700 dark:bg-neutral-900"
          />
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((x) => (
              <button
                key={x}
                type="button"
                onClick={() => setNote(x)}
                className="rounded-full border border-neutral-300 px-3 py-1 text-xs hover:bg-neutral-50 dark:border-neutral-700 dark:hover:bg-neutral-900"
              >
                {x}
              </button>
            ))}
          </div>
          {alt && (
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Closest option: {alt}
            </p>
          )}
          <button
            type="submit"
            disabled={busy || !note.trim()}
            className="rp-lift inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {busy && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
            {busy ? "Applying…" : "Apply change"}
          </button>
        </form>
      )}
    </div>
  );
}
