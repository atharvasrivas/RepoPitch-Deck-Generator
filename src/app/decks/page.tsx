"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Download, Loader2, Pencil, RefreshCw, Trash2 } from "lucide-react";
import AppHeader from "@/components/AppHeader";
import Notice, { type NoticeState } from "@/components/Notice";
import { useAuth } from "@/components/AuthProvider";
import { backend, type SavedDeck } from "@/lib/backend";
import { checkRepo, generateDeck, GenerateError, MSG_SLOW } from "@/lib/client/generate";
import { getTheme } from "@/lib/themes";

const btn =
  "inline-flex items-center gap-1.5 rounded-md border border-neutral-300 px-2.5 py-1.5 text-xs font-medium transition hover:bg-neutral-50 disabled:opacity-50 dark:border-neutral-700 dark:hover:bg-neutral-900";

const fmt = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export default function DecksPage() {
  const { user, ready } = useAuth();
  const [decks, setDecks] = useState<SavedDeck[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [notice, setNotice] = useState<NoticeState | null>(null);

  const load = useCallback(async () => {
    try {
      setDecks(await backend.listDecks());
    } catch (err) {
      setDecks([]);
      setNotice({ kind: "info", text: err instanceof Error ? err.message : MSG_SLOW });
    }
  }, []);

  useEffect(() => {
    if (ready && user) queueMicrotask(() => void load());
  }, [ready, user, load]);

  async function checkUpdates(d: SavedDeck) {
    setBusyId(d.id);
    setNotice({ kind: "info", text: `Checking ${d.name} for new commits… ⏳` });
    try {
      const head = await checkRepo(d.repoUrl);
      if (head.latestCommitSha && head.latestCommitSha === d.deck.fingerprint?.latestCommitSha) {
        setNotice({
          kind: "success",
          text: "No new changes were found in this repository — your latest deck is already up to date. 📄",
        });
        return;
      }
      setNotice({ kind: "info", text: `New commits found. Refreshing ${d.name}… ⏳` });
      const fresh = await generateDeck(d.repoUrl, d.description, () => {});
      await backend.upsertDeck({
        repoUrl: d.repoUrl,
        themeId: d.themeId,
        description: d.description,
        deck: fresh,
        syncedAt: new Date().toISOString(),
      });
      await load();
      setNotice({ kind: "success", text: "New commits detected — your deck has been refreshed. 🔄" });
    } catch (err) {
      setNotice({
        kind: "info",
        text: err instanceof GenerateError && !err.transient ? err.message : MSG_SLOW,
      });
    } finally {
      setBusyId(null);
    }
  }

  async function exportPptx(d: SavedDeck) {
    setBusyId(d.id);
    try {
      const { exportPptx: build } = await import("@/lib/exportPptx");
      await build(d.deck, getTheme(d.themeId));
    } catch {
      setNotice({ kind: "info", text: "The .pptx is taking a moment to build. Please try again. 🔄" });
    } finally {
      setBusyId(null);
    }
  }

  async function saveRename() {
    if (!renaming || !renaming.name.trim()) return;
    try {
      await backend.renameDeck(renaming.id, renaming.name);
      setRenaming(null);
      await load();
      setNotice({ kind: "success", text: "Deck saved to your workspace — ready whenever you need it. ✅" });
    } catch (err) {
      setNotice({ kind: "info", text: err instanceof Error ? err.message : MSG_SLOW });
    }
  }

  async function remove(id: string) {
    try {
      await backend.deleteDeck(id);
      setConfirmId(null);
      await load();
    } catch (err) {
      setNotice({ kind: "info", text: err instanceof Error ? err.message : MSG_SLOW });
    }
  }

  return (
    <>
      <AppHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight">My Decks</h1>

        {!ready ? (
          <p className="mt-6 text-sm text-neutral-500">Loading your library… ⏳</p>
        ) : !user ? (
          <div className="mt-6 rounded-xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-950">
            <p className="text-sm">Sign in to see the decks you&apos;ve saved. ℹ️</p>
            <Link
              href="/signin?next=/decks"
              className="mt-3 inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Sign in
            </Link>
          </div>
        ) : (
          <>
            {notice && (
              <div className="mt-4">
                <Notice notice={notice} />
              </div>
            )}
            {decks === null ? (
              <p className="mt-6 text-sm text-neutral-500">Loading your library… ⏳</p>
            ) : decks.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-neutral-300 p-8 text-center dark:border-neutral-700">
                <p className="text-sm">No saved decks yet. Generate one and choose &quot;Save to library&quot;. 📄</p>
                <Link
                  href="/"
                  className="mt-3 inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Create a deck
                </Link>
              </div>
            ) : (
              <ul className="mt-6 grid gap-4 sm:grid-cols-2">
                {decks.map((d) => {
                  const t = getTheme(d.themeId);
                  const busy = busyId === d.id;
                  return (
                    <li
                      key={d.id}
                      className="rp-lift rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          {renaming?.id === d.id ? (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                void saveRename();
                              }}
                              className="flex gap-2"
                            >
                              <input
                                autoFocus
                                aria-label="Deck name"
                                maxLength={120}
                                value={renaming.name}
                                onChange={(e) => setRenaming({ id: d.id, name: e.target.value })}
                                className="min-w-0 flex-1 rounded-md border border-neutral-300 px-2 py-1 text-sm dark:border-neutral-700 dark:bg-neutral-900"
                              />
                              <button type="submit" className={btn}>
                                Save
                              </button>
                              <button type="button" onClick={() => setRenaming(null)} className={btn}>
                                Cancel
                              </button>
                            </form>
                          ) : (
                            <h2 className="truncate text-base font-semibold">{d.name}</h2>
                          )}
                          <p className="truncate text-xs text-neutral-500">{d.repoUrl.replace("https://github.com/", "")}</p>
                        </div>
                        <span
                          className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium"
                          style={{
                            background: `#${t.colors.bg}`,
                            color: `#${t.colors.accent}`,
                            border: `1px solid #${t.colors.accent}`,
                          }}
                        >
                          {t.name}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-neutral-500">Last synced {fmt(d.syncedAt)}</p>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <Link href={`/?open=${d.id}`} className={btn}>
                          Open
                        </Link>
                        <button type="button" disabled={busy} onClick={() => checkUpdates(d)} className={btn}>
                          {busy ? <Loader2 size={13} className="animate-spin" aria-hidden="true" /> : <RefreshCw size={13} aria-hidden="true" />}
                          Check for Updates
                        </button>
                        <button type="button" onClick={() => setRenaming({ id: d.id, name: d.name })} className={btn}>
                          <Pencil size={13} aria-hidden="true" /> Rename
                        </button>
                        <button type="button" disabled={busy} onClick={() => exportPptx(d)} className={btn}>
                          <Download size={13} aria-hidden="true" /> Export
                        </button>
                        {confirmId === d.id ? (
                          <>
                            <button type="button" onClick={() => remove(d.id)} className={`${btn} border-red-400 text-red-600`}>
                              Confirm delete
                            </button>
                            <button type="button" onClick={() => setConfirmId(null)} className={btn}>
                              Keep
                            </button>
                          </>
                        ) : (
                          <button type="button" onClick={() => setConfirmId(d.id)} className={btn}>
                            <Trash2 size={13} aria-hidden="true" /> Delete
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </main>
    </>
  );
}
