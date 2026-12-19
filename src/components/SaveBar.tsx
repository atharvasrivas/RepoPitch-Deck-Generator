"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Loader2, Save } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { backend, type SavedDeck } from "@/lib/backend";
import type { Deck } from "@/lib/types";
import type { ThemeId } from "@/lib/themes";
import type { NoticeState } from "./Notice";

interface Props {
  deck: Deck;
  themeId: ThemeId;
  description: string;
  saved: SavedDeck | null;
  onSaved: (s: SavedDeck) => void;
  onNotice: (n: NoticeState) => void;
}

export default function SaveBar({ deck, themeId, description, saved, onSaved, onNotice }: Props) {
  const { user, ready } = useAuth();
  const [busy, setBusy] = useState(false);
  if (!ready) return null;

  if (!user) {
    return (
      <p className="rounded-lg border border-neutral-200 bg-white px-4 py-3 text-sm dark:border-neutral-800 dark:bg-neutral-950">
        Sign in to save your deck, PDF, and PPT to your dashboard. 📄{" "}
        <Link href="/signin?next=/" className="font-medium text-blue-600 hover:underline">
          Sign in
        </Link>
      </p>
    );
  }

  const upToDate =
    !!saved && saved.themeId === themeId && JSON.stringify(saved.deck) === JSON.stringify(deck);

  async function save() {
    setBusy(true);
    try {
      const s = await backend.upsertDeck({
        repoUrl: deck.repoUrl,
        themeId,
        description,
        deck,
        syncedAt: saved?.deck.fingerprint?.generatedAt === deck.fingerprint?.generatedAt ? saved?.syncedAt : undefined,
      });
      onSaved(s);
      onNotice({ kind: "success", text: "Deck saved to your workspace — ready whenever you need it. ✅" });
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
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={save}
        disabled={busy || upToDate}
        className="rp-lift inline-flex items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-sm font-medium shadow-sm hover:bg-neutral-50 disabled:opacity-70 dark:border-neutral-700 dark:bg-neutral-900 dark:hover:bg-neutral-800"
      >
        {busy ? (
          <Loader2 size={16} className="animate-spin" aria-hidden="true" />
        ) : upToDate ? (
          <Check size={16} aria-hidden="true" />
        ) : (
          <Save size={16} aria-hidden="true" />
        )}
        {upToDate ? "Saved to library" : saved ? "Update saved deck" : "Save to library"}
      </button>
      <Link href="/dashboard" className="text-sm text-blue-600 hover:underline">
        Dashboard
      </Link>
    </div>
  );
}
