"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2, Sparkles } from "lucide-react";
import SlideCanvas from "@/components/SlideCanvas";
import Hero from "@/components/Hero";
import ExportToolbar from "@/components/ExportToolbar";
import { DEFAULT_THEME, getTheme, THEMES, type ThemeId } from "@/lib/themes";
import type { Deck } from "@/lib/types";

const STATUS_STEPS = [
  "Reading the repository...",
  "Mapping the folder structure...",
  "Drafting slides and diagrams...",
  "Writing talking points...",
];

const EXAMPLE_REPO = "https://github.com/expressjs/express";

const field =
  "w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100";

export default function Home() {
  const [repoUrl, setRepoUrl] = useState("");
  const [description, setDescription] = useState("");
  const [themeId, setThemeId] = useState<ThemeId>(DEFAULT_THEME);
  const [deck, setDeck] = useState<Deck | null>(null);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState(0);

  const theme = getTheme(themeId);

  useEffect(() => {
    if (!loading) return;
    const id = setInterval(
      () => setStep((s) => Math.min(s + 1, STATUS_STEPS.length - 1)),
      3000,
    );
    return () => clearInterval(id);
  }, [loading]);

  useEffect(() => {
    if (!deck) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowRight")
        setActive((i) => Math.min(i + 1, deck.slides.length - 1));
      if (e.key === "ArrowLeft") setActive((i) => Math.max(i - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [deck]);

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setStep(0);
    setError(null);
    try {
      const res = await fetch("/api/generate-deck", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repoUrl, description }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || data.error) {
        throw new Error(data?.error ?? "Could not generate the deck.");
      }
      setDeck(data as Deck);
      setActive(0);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not generate the deck.",
      );
    } finally {
      setLoading(false);
    }
  }

  const slide = deck?.slides[active];

  return (
    <>
      <div className="no-print">
        <Hero />
      </div>
      <div
        id="generator"
        className="no-print mx-auto w-full max-w-5xl flex-1 scroll-mt-4 px-4 py-10 sm:px-6"
      >
        <header className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">RepoPitch</h1>
          <p className="mt-2 max-w-2xl text-neutral-600 dark:text-neutral-400">
            Paste a public GitHub repository and get an 8-slide pitch deck with
            architecture diagrams and talking points, ready to present or export.
          </p>
        </header>

        <form
          onSubmit={generate}
          className="space-y-5 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-950 sm:p-6"
        >
          <div>
            <label htmlFor="repo" className="mb-1.5 block text-sm font-medium">
              GitHub repository URL
            </label>
            <input
              id="repo"
              type="url"
              required
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/owner/repo"
              className={field}
            />
            <button
              type="button"
              onClick={() => setRepoUrl(EXAMPLE_REPO)}
              className="mt-1.5 text-xs text-blue-600 hover:underline dark:text-blue-400"
            >
              Use an example repository
            </button>
          </div>

          <div>
            <label htmlFor="desc" className="mb-1.5 block text-sm font-medium">
              Short description <span className="font-normal text-neutral-500">(optional)</span>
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

          <fieldset>
            <legend className="mb-2 text-sm font-medium">Theme</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {THEMES.map((t) => {
                const selected = t.id === themeId;
                return (
                  <label
                    key={t.id}
                    className={`cursor-pointer rounded-xl border p-3 transition ${
                      selected
                        ? "border-blue-500 ring-2 ring-blue-500/30"
                        : "border-neutral-300 hover:border-neutral-400 dark:border-neutral-700"
                    }`}
                  >
                    <input
                      type="radio"
                      name="theme"
                      value={t.id}
                      checked={selected}
                      onChange={() => setThemeId(t.id)}
                      className="sr-only"
                    />
                    <div
                      className="mb-2 flex h-14 items-end gap-1.5 rounded-md p-2"
                      style={{ background: `#${t.colors.bg}`, border: `1px solid #${t.colors.border}` }}
                    >
                      <span className="h-1.5 w-8 rounded" style={{ background: `#${t.colors.accent}` }} />
                      <span className="h-1.5 w-12 rounded" style={{ background: `#${t.colors.text}` }} />
                      <span className="h-1.5 w-6 rounded" style={{ background: `#${t.colors.muted}` }} />
                    </div>
                    <div className="text-sm font-medium">{t.name}</div>
                    <div className="text-xs text-neutral-500">{t.blurb}</div>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <button
            type="submit"
            disabled={loading || !repoUrl.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Sparkles size={16} />
            )}
            {loading ? "Generating..." : "Generate deck"}
          </button>
        </form>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
          >
            {error}
          </div>
        )}

        {loading && (
          <div className="mt-8" aria-live="polite">
            <p className="mb-3 text-sm text-neutral-600 dark:text-neutral-400">
              {STATUS_STEPS[step]}
            </p>
            <div className="aspect-video w-full animate-pulse rounded-xl bg-neutral-200 dark:bg-neutral-800" />
          </div>
        )}

        {deck && slide && !loading && (
          <section className="mt-8 space-y-4" aria-label="Generated deck">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">{deck.title}</h2>
              <ExportToolbar deck={deck} theme={theme} />
            </div>

            <div className="overflow-hidden rounded-xl border border-neutral-200 shadow-md dark:border-neutral-800">
              <SlideCanvas
                slide={slide}
                deck={deck}
                theme={theme}
                total={deck.slides.length}
              />
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setActive((i) => Math.max(i - 1, 0))}
                disabled={active === 0}
                aria-label="Previous slide"
                className="rounded-lg border border-neutral-300 p-2 disabled:opacity-40 dark:border-neutral-700"
              >
                <ChevronLeft size={18} />
              </button>
              <span className="text-sm text-neutral-600 dark:text-neutral-400">
                Slide {active + 1} of {deck.slides.length}
              </span>
              <button
                type="button"
                onClick={() =>
                  setActive((i) => Math.min(i + 1, deck.slides.length - 1))
                }
                disabled={active === deck.slides.length - 1}
                aria-label="Next slide"
                className="rounded-lg border border-neutral-300 p-2 disabled:opacity-40 dark:border-neutral-700"
              >
                <ChevronRight size={18} />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
              {deck.slides.map((s, i) => (
                <button
                  key={s.slideNumber}
                  type="button"
                  onClick={() => setActive(i)}
                  aria-current={i === active}
                  title={s.heading}
                  className={`truncate rounded-md border px-2 py-1.5 text-left text-xs transition ${
                    i === active
                      ? "border-blue-500 bg-blue-50 text-blue-900 dark:bg-blue-950 dark:text-blue-100"
                      : "border-neutral-300 hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
                  }`}
                >
                  {s.slideNumber}. {s.heading}
                </button>
              ))}
            </div>

            <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
              <h3 className="mb-1 text-sm font-semibold">Talking points</h3>
              <p className="text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
                {slide.talkingPoints || "No talking points for this slide."}
              </p>
            </div>
          </section>
        )}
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
