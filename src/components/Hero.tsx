"use client";

import Link from "next/link";
import { Loader2, Sparkles } from "lucide-react";
import { useAuth } from "./AuthProvider";

const focus =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#050505]";

/** Subtle upward text swap on hover; disabled when the user prefers reduced motion. */
function AnimatedText({ text }: { text: string }) {
  return (
    <span className="relative inline-flex overflow-hidden">
      <span className="whitespace-nowrap transition-transform duration-500 ease-in-out group-hover:-translate-y-[120%] group-focus-visible:-translate-y-[120%] motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 motion-reduce:group-focus-visible:translate-y-0">
        {text}
      </span>
      <span
        aria-hidden="true"
        className="absolute inset-0 flex translate-y-[120%] items-center justify-center whitespace-nowrap transition-transform duration-500 ease-in-out group-hover:translate-y-0 group-focus-visible:translate-y-0 motion-reduce:hidden"
      >
        {text}
      </span>
    </span>
  );
}

const STEPS = [
  {
    title: "Paste a repository",
    body: "Any public GitHub link. RepoPitch reads the README, folder structure and dependencies.",
  },
  {
    title: "Pick a theme",
    body: "Minimal light, midnight dark or warm editorial. Switch instantly after generating.",
  },
  {
    title: "Present or export",
    body: "Eight slides with architecture diagrams and talking points. Save as PDF or PowerPoint.",
  },
];

interface Props {
  url: string;
  onUrlChange: (value: string) => void;
  onGenerate: () => void;
  onSample: () => void;
  loading: boolean;
}

export default function Hero({ url, onUrlChange, onGenerate, onSample, loading }: Props) {
  const { user, ready, signOut } = useAuth();
  return (
    <div className="w-full bg-[#050505] text-white">
      <div className="relative flex min-h-screen flex-col overflow-hidden">
        {/* Faint structural grid, drawn with translucent white lines only. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
            maskImage:
              "radial-gradient(ellipse at center, black 30%, transparent 75%)",
            WebkitMaskImage:
              "radial-gradient(ellipse at center, black 30%, transparent 75%)",
          }}
        />

        <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-5 py-6 sm:px-8">
          <a
            href="#top"
            className={`text-2xl font-semibold tracking-tight ${focus} rounded-sm`}
          >
            RepoPitch
          </a>

          <nav
            aria-label="Primary"
            className="hidden gap-8 text-sm font-medium text-[#D1D5DB] md:flex"
          >
            <a
              href="#generator"
              className={`group transition-colors hover:text-white ${focus} rounded-sm`}
            >
              <AnimatedText text="Generator" />
            </a>
            <a
              href="#how-it-works"
              className={`group transition-colors hover:text-white ${focus} rounded-sm`}
            >
              <AnimatedText text="How it works" />
            </a>
            <Link
              href="/decks"
              className={`group transition-colors hover:text-white ${focus} rounded-sm`}
            >
              <AnimatedText text="My Decks" />
            </Link>
          </nav>

          <div className="flex items-center gap-3 text-sm font-medium sm:gap-5">
            {ready &&
              (user ? (
                <button
                  type="button"
                  onClick={() => signOut()}
                  title={user.email}
                  className={`hidden rounded-sm text-[#D1D5DB] transition-colors hover:text-white sm:inline ${focus}`}
                >
                  Sign out
                </button>
              ) : (
                <Link
                  href="/signin"
                  className={`rounded-sm text-[#D1D5DB] transition-colors hover:text-white ${focus}`}
                >
                  Sign in
                </Link>
              ))}
            <a
              href="#generator"
              className={`group rounded-md border border-white/20 px-4 py-2.5 transition-colors hover:bg-white/10 sm:px-5 ${focus}`}
            >
              <AnimatedText text="Generate a deck" />
            </a>
          </div>
        </header>

        <main
          id="top"
          className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-5 pb-20 pt-8 text-center sm:px-8"
        >
          <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.06] px-4 py-2 text-xs font-medium text-[#9CA3AF] backdrop-blur-md">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-white" />
            Works with any public GitHub repository
          </p>

          <h1 className="text-balance text-[clamp(2.25rem,7vw,5rem)] font-bold leading-[1.1] tracking-tight">
            Turn any GitHub repo
            <br />
            into a pitch deck
          </h1>

          <p className="mt-5 max-w-xl text-base font-light leading-relaxed text-[#D1D5DB] sm:text-lg">
            Paste a repository link and get eight slides with architecture
            diagrams and talking points, ready to present or export.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              onGenerate();
            }}
            className="mt-8 flex w-full max-w-xl flex-col gap-3 sm:flex-row"
          >
            <label htmlFor="hero-repo" className="sr-only">
              GitHub repository URL
            </label>
            <input
              id="hero-repo"
              type="text"
              inputMode="url"
              autoComplete="off"
              value={url}
              onChange={(e) => onUrlChange(e.target.value)}
              placeholder="https://github.com/owner/repo"
              className={`min-w-0 flex-1 rounded-lg border border-white/20 bg-white/[0.06] px-4 py-4 text-white placeholder:text-[#9CA3AF] backdrop-blur-md transition-colors hover:bg-white/10 ${focus}`}
            />
            <button
              type="submit"
              disabled={loading}
              className={`group inline-flex items-center justify-center gap-2 rounded-lg bg-white px-7 py-4 font-semibold text-[#050505] transition-colors hover:bg-[#F3F4F6] disabled:opacity-70 ${focus}`}
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              )}
              <AnimatedText text={loading ? "Generating" : "Generate"} />
            </button>
          </form>
          <button
            type="button"
            onClick={onSample}
            disabled={loading}
            className={`mt-4 rounded-full border border-white/20 bg-white/[0.06] px-4 py-1.5 text-xs font-medium text-[#D1D5DB] transition-colors hover:bg-white/15 hover:text-white disabled:opacity-60 ${focus}`}
          >
            Try a sample repo
          </button>
        </main>
      </div>

      <section
        id="how-it-works"
        aria-labelledby="how-heading"
        className="mx-auto w-full max-w-5xl scroll-mt-6 px-5 pb-16 pt-4 sm:px-8"
      >
        <h2 id="how-heading" className="sr-only">
          How it works
        </h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              className="rounded-xl border border-white/20 bg-white/[0.06] p-5 text-left"
            >
              <span className="text-xs font-medium text-[#9CA3AF]">
                0{i + 1}
              </span>
              <h3 className="mt-2 text-lg font-semibold">{s.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-[#D1D5DB]">
                {s.body}
              </p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
