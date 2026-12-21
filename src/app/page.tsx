"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, RefreshCw, Sparkles } from "lucide-react";
import Landing from "@/components/landing/Landing";
import HeroForm from "@/components/landing/HeroForm";
import AccountMenu from "@/components/landing/AccountMenu";
import SlideCanvas from "@/components/SlideCanvas";
import ExportToolbar from "@/components/ExportToolbar";
import DeckViewer from "@/components/DeckViewer";
import ThemePicker from "@/components/ThemePicker";
import GenerationProgress from "@/components/GenerationProgress";
import RevisionBox from "@/components/RevisionBox";
import SaveBar from "@/components/SaveBar";
import { useAuth } from "@/components/AuthProvider";
import { backend, type SavedDeck } from "@/lib/backend";
import Notice, { type NoticeState } from "@/components/Notice";
import { DEFAULT_THEME, getTheme, type ThemeId } from "@/lib/themes";
import { loadCached, repoKey, saveCached } from "@/lib/cache";
import {
  checkRepo,
  generateDeck,
  GenerateError,
  MSG_SLOW,
  MSG_SLOW_NO_DECK,
  type Progress,
} from "@/lib/client/generate";
import type { Deck } from "@/lib/types";

const SAMPLE_REPO = "https://github.com/expressjs/express";

const MSG_UNCHANGED =
  "No new changes were found in this repository — your latest deck is already up to date and ready below. 📄";
const MSG_REFRESHED = "New commits detected — your deck has been refreshed. 🔄";
const MSG_READY = "Your deck is ready below. ✅";
const MSG_NEED_URL =
  "Paste a public GitHub link like https://github.com/owner/repo to get started. ℹ️";

const field =
  "w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100";

function scrollToId(id: string) {
  setTimeout(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }, 60);
}

export default function Home() {
  const [repoUrl, setRepoUrl] = useState("");
  const [description, setDescription] = useState("");
  const [themeId, setThemeId] = useState<ThemeId>(DEFAULT_THEME);
  const [deck, setDeck] = useState<Deck | null>(null);
  const [undoDeck, setUndoDeck] = useState<Deck | null>(null);
  const [revised, setRevised] = useState<number[]>([]);
  const [focus, setFocus] = useState<{ slide: number; nonce: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<Progress>({ stage: "reading", slides: 0 });
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const busy = useRef(false);
  const { user, ready } = useAuth();
  const [saved, setSaved] = useState<SavedDeck | null>(null);

  // Open a deck from My Decks (/?open=<id>).
  useEffect(() => {
    if (!ready || !user) return;
    const id = new URLSearchParams(window.location.search).get("open");
    if (!id) return;
    const exportPdf = new URLSearchParams(window.location.search).get("export") === "pdf";
    window.history.replaceState(null, "", "/");
    backend
      .listDecks()
      .then((list) => {
        const d = list.find((x) => x.id === id);
        if (!d) {
          setNotice({ kind: "info", text: "We couldn't find that saved deck. It may have been deleted. ℹ️" });
          return;
        }
        setRepoUrl(d.repoUrl);
        setDescription(d.description);
        setThemeId(d.themeId);
        setDeck(d.deck);
        setSaved(d);
        const key = repoKey(d.repoUrl);
        if (key) saveCached(key, { deck: d.deck, themeId: d.themeId, description: d.description });
        scrollToId("deck");
        if (exportPdf) setTimeout(() => window.print(), 1800);
      })
      .catch(() => {});
  }, [ready, user]);

  // Find out whether the deck on screen is already in the user's library.
  const deckRepo = deck?.repoUrl;
  useEffect(() => {
    if (!ready || !user || !deckRepo) return;
    const key = repoKey(deckRepo);
    backend
      .listDecks()
      .then((list) => setSaved(list.find((d) => d.repoKey === key) ?? null))
      .catch(() => {});
  }, [ready, user, deckRepo]);

  const savedForDeck =
    user && saved && deck && repoKey(saved.repoUrl) === repoKey(deck.repoUrl) ? saved : null;

  /** Shows a deck and writes it to the local cache and, when signed in, the saved copy. */
  function commitDeck(next: Deck) {
    setDeck(next);
    const key = repoKey(next.repoUrl);
    if (key) saveCached(key, { deck: next, themeId, description });
    if (user) {
      backend
        .upsertDeck({ repoUrl: next.repoUrl, themeId, description, deck: next })
        .then(setSaved)
        .catch(() => {});
    }
  }

  function applyRevision(next: Deck, changed: number[]) {
    // Keep the previous version (one step) so the change can be undone.
    if (deck) setUndoDeck(deck);
    commitDeck(next);
    setRevised(changed);
    if (changed.length) setFocus((f) => ({ slide: changed[0], nonce: (f?.nonce ?? 0) + 1 }));
  }

  function undoRevision() {
    if (!undoDeck) return;
    commitDeck(undoDeck);
    setUndoDeck(null);
    setRevised([]);
    setNotice({ kind: "success", text: "Your previous version is back. ✅" });
  }

  const theme = getTheme(themeId);

  /** Generates a deck, or reuses the cached one when the repo has no new commits. */
  async function run(urlOverride?: string) {
    if (busy.current) return;
    const url = (urlOverride ?? repoUrl).trim();
    const key = repoKey(url);
    if (!key) {
      setNotice({ kind: "info", text: MSG_NEED_URL });
      return;
    }
    if (urlOverride) setRepoUrl(url);

    busy.current = true;
    setNotice(null);
    setUndoDeck(null);
    setRevised([]);
    const cached = loadCached(key);

    try {
      if (cached) {
        setDeck(cached.deck);
        setNotice({ kind: "info", text: "Checking for new commits… ⏳" });
        scrollToId("deck");
        try {
          const head = await checkRepo(url);
          const known = cached.deck.fingerprint?.latestCommitSha;
          if (head.latestCommitSha && head.latestCommitSha === known) {
            setNotice({ kind: "success", text: MSG_UNCHANGED });
            return;
          }
        } catch (err) {
          const e = err instanceof GenerateError ? err : null;
          setNotice({
            kind: "info",
            text: e?.message ?? MSG_SLOW,
          });
          return;
        }
        setNotice(null);
      }

      setLoading(true);
      setProgress({ stage: "reading", slides: 0 });
      scrollToId("status");
      try {
        const fresh = await generateDeck(url, description, setProgress);
        setDeck(fresh);
        saveCached(key, { deck: fresh, themeId, description });
        setNotice({
          kind: "success",
          text: fresh.codeOnly
            ? "Generated directly from your source code and project structure. 📄"
            : cached
              ? MSG_REFRESHED
              : MSG_READY,
        });
        if (user) {
          backend
            .upsertDeck({ repoUrl: fresh.repoUrl, themeId, description, deck: fresh, syncedAt: new Date().toISOString() })
            .then(setSaved)
            .catch(() => {});
        }
        scrollToId("deck");
      } catch (err) {
        const e = err instanceof GenerateError ? err : null;
        const base = e?.message ?? MSG_SLOW_NO_DECK;
        const friendly = cached ? `${base} Your last working deck is safe below.` : base;
        setNotice({ kind: cached ? "info" : "warn", text: friendly });
        if (cached) scrollToId("deck");
      } finally {
        setLoading(false);
      }
    } finally {
      busy.current = false;
    }
  }

  return (
    <>
      <div className="no-print">
        <Landing
          brand="REPOPITCH."
          palette="cobalt"
          defaultTheme="dark"
          onPaletteChange={(p) => document.documentElement.style.setProperty("--rp-accent", p.accent)}
          seed={102}
          navCta="Generate"
          nav={[
            { label: "How it works", target: "mission" },
            { label: "Features", target: "projects" },
            { label: "Generator", target: "#generator" },
            { label: "Dashboard", target: "/dashboard" },
          ]}
          onNavCta={() => scrollToId("generator")}
          hero={{
            wordmark: "Pitch",
            issue: "8 slides",
            title: "REPO\nPiTCH",
            blurb:
              "Turn any GitHub repo into a pitch deck. Paste a public link and get eight slides with architecture diagrams and talking points, ready to present, in PDF or PowerPoint.",
            credit: "RepoPitch · Free for public repositories",
            primaryCta: "Generate a deck",
            secondaryCta: "How it works",
            hint: "Pop a bubble or two.",
          }}
          heroSlot={
            <HeroForm
              url={repoUrl}
              onUrlChange={setRepoUrl}
              onGenerate={() => run()}
              onSample={() => run(SAMPLE_REPO)}
              loading={loading}
            />
          }
          navEnd={<AccountMenu />}
          mission={{
            bandTitle: "REPO\nPiTCH",
            kicker: "FROM GITHUB LINK TO PRESENTATION",
            meta: ["Paste a link", "Pick a theme", "Present or export"],
            title: "Read the repo. Draft the deck. Present in minutes.",
            body: "RepoPitch reads the README, file tree and stack of a public repository, then drafts a story-shaped deck with Mermaid architecture diagrams and speaker notes for every slide.",
            stats: [
              { value: "8", label: "Slides per deck" },
              { value: "6", label: "Themes" },
              { value: "2", label: "Export formats" },
              { value: "60s", label: "Typical build time" },
            ],
          }}
          projectsCopy={{ title: "WHAT YOU\nGET", issue: "01", ribbonText: "repopitch", heading: "Everything a repo pitch needs." }}
          projects={[
            { code: "#01", title: "Architecture diagrams", summary: "Flowcharts and sequence diagrams drawn from your real structure.", detail: "Mermaid diagrams render in every theme and export as images in PowerPoint.", status: "open", progress: 1, goal: "Included on every deck", cta: "Try it" },
            { code: "#02", title: "Talking points", summary: "Speaker notes for each slide, with a read-time estimate.", detail: "Copy them in one click or open the full-screen presenter mode with a notes drawer.", status: "open", progress: 1, goal: "Included on every deck", cta: "Try it" },
            { code: "#03", title: "Smart refresh", summary: "Come back later and only changed repos regenerate.", detail: "RepoPitch compares the latest commit first, so an unchanged repo opens instantly.", status: "ongoing", progress: 0.8, goal: "Free tier: unlimited public repos", cta: "Try it" },
          ]}
          onContribute={() => scrollToId("generator")}
          footer={{
            bandTitle: "REPO\nPiTCH",
            tagline: "PASTE A REPO.  PRESENT THE STORY.",
            credit: "REPOPITCH · FREE FOR PUBLIC REPOS",
            links: [
              { label: "Generator", href: "#generator" },
              { label: "Dashboard", href: "/dashboard" },
              { label: "Sign in", href: "/signin" },
              { label: "About & contact", href: "/about" },
              { label: "Privacy", href: "/privacy" },
              { label: "Terms", href: "/terms" },
            ],
          }}
          main={
            <div className="mx-auto w-full max-w-5xl scroll-mt-4">
              <h2 className="mb-4 text-2xl font-bold tracking-tight">Generator</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run();
          }}
          className="space-y-5 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-950 sm:p-6"
        >
          <div>
            <label htmlFor="repo" className="mb-1.5 block text-sm font-medium">
              GitHub repository URL
            </label>
            <input
              id="repo"
              type="text"
              inputMode="url"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/owner/repo"
              className={field}
            />
          </div>

          <div>
            <label htmlFor="desc" className="mb-1.5 block text-sm font-medium">
              Short description{" "}
              <span className="font-normal text-neutral-500">(optional)</span>
            </label>
            <textarea
              id="desc"
              rows={3}
              maxLength={600}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What problem does it solve, and for whom?"
              className={field}
            />
          </div>

          <ThemePicker value={themeId} onChange={setThemeId} />

          <button
            type="submit"
            disabled={loading || !repoUrl.trim()}
            className="rp-lift inline-flex items-center gap-2 rounded-full bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles size={16} aria-hidden="true" />
            )}
            {loading ? "Generating..." : "Generate deck"}
          </button>
        </form>

        <div id="status" className="mt-6 scroll-mt-4 space-y-4">
          {notice && !loading && (
            <Notice notice={notice}>
              {deck && notice.kind === "info" && notice.text !== MSG_NEED_URL && (
                <button
                  type="button"
                  onClick={() => run(deck.repoUrl)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-current px-2.5 py-1 text-xs font-medium hover:opacity-80"
                >
                  <RefreshCw size={13} aria-hidden="true" /> Refresh
                </button>
              )}
            </Notice>
          )}
          {loading && <GenerationProgress progress={progress} />}
        </div>

        {deck && !loading && (
          <section
            id="deck"
            className="mt-6 scroll-mt-4 space-y-4"
            aria-label="Generated deck"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">{deck.title}</h2>
              <ExportToolbar deck={deck} theme={theme} themeId={themeId} />
            </div>
            <SaveBar
              deck={deck}
              themeId={themeId}
              description={description}
              saved={savedForDeck}
              onSaved={setSaved}
              onNotice={setNotice}
            />
            <DeckViewer
              key={deck.fingerprint?.generatedAt ?? deck.repoUrl}
              deck={deck}
              theme={theme}
              focus={focus}
              changed={revised}
              footer={({ active }) => (
                <RevisionBox
                  deck={deck}
                  active={active}
                  onDeckChange={applyRevision}
                  onUndo={undoDeck && undoDeck.repoUrl === deck.repoUrl ? undoRevision : undefined}
                  onNotice={setNotice}
                />
              )}
            />
          </section>
        )}
            </div>
          }
        />
      </div>

      {deck && (
        <div className="print-deck" aria-hidden="true">
          {deck.slides.map((s) => (
            <div key={s.slideNumber} className="print-slide">
              <SlideCanvas
                slide={s}
                deck={deck}
                theme={theme}
                total={deck.slides.length}
              />
            </div>
          ))}
        </div>
      )}
    </>
  );
}
