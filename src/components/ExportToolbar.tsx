"use client";

import { useState } from "react";
import { Download, FileText, Loader2, Printer } from "lucide-react";
import { exportPptx } from "@/lib/exportPptx";
import type { Deck } from "@/lib/types";
import type { Theme } from "@/lib/themes";

interface Props {
  deck: Deck;
  theme: Theme;
}

const button =
  "inline-flex items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-sm font-medium text-neutral-900 shadow-sm transition hover:bg-neutral-50 disabled:opacity-60 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800";

export default function ExportToolbar({ deck, theme }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePptx() {
    setBusy(true);
    setError(null);
    try {
      await exportPptx(deck, theme);
    } catch {
      setError("The .pptx is taking a moment to build. Please try again. 🔄");
    } finally {
      setBusy(false);
    }
  }

  function handleNotes() {
    const text = deck.slides
      .map(
        (s) =>
          `## ${s.slideNumber}. ${s.heading}\n\n${s.talkingPoints || "(no notes)"}\n`,
      )
      .join("\n");
    const blob = new Blob([`# ${deck.title} - talking points\n\n${text}`], {
      type: "text/markdown",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "talking-points.md";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="no-print flex flex-wrap items-center gap-2">
      <button type="button" className={button} onClick={() => window.print()}>
        <Printer size={16} /> Save as PDF
      </button>
      <button type="button" className={button} onClick={handlePptx} disabled={busy}>
        {busy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
        Download .pptx
      </button>
      <button type="button" className={button} onClick={handleNotes}>
        <FileText size={16} /> Talking points
      </button>
      {error && (
        <span role="alert" className="text-sm text-red-600">
          {error}
        </span>
      )}
    </div>
  );
}
