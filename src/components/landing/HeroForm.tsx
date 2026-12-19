"use client";

import { Loader2, Sparkles } from "lucide-react";

interface Props {
  url: string;
  onUrlChange: (v: string) => void;
  onGenerate: () => void;
  onSample: () => void;
  loading: boolean;
}

export default function HeroForm({ url, onUrlChange, onGenerate, onSample, loading }: Props) {
  return (
    <div className="mx-auto mt-10 w-full max-w-3xl" style={{ position: "relative", zIndex: 2 }}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onGenerate();
        }}
        className="flex flex-col gap-3 rounded-2xl border-2 border-current bg-white/90 p-3 text-neutral-900 shadow-[6px_6px_0_0_currentColor] sm:flex-row"
      >
        <label htmlFor="hero-repo" className="sr-only">
          GitHub repository URL
        </label>
        <input
          id="hero-repo"
          type="text"
          inputMode="url"
          value={url}
          onChange={(e) => onUrlChange(e.target.value)}
          placeholder="https://github.com/owner/repo"
          className="min-w-0 flex-1 rounded-xl bg-transparent px-4 py-3 text-base outline-none placeholder:text-neutral-500"
        />
        <button
          type="submit"
          disabled={loading || !url.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-neutral-900 px-6 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
        >
          {loading ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Sparkles size={16} aria-hidden="true" />}
          {loading ? "Generating…" : "Generate"}
        </button>
      </form>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span style={{ opacity: 0.75 }}>No repo handy?</span>
        <button
          type="button"
          onClick={onSample}
          disabled={loading}
          className="rounded-full border-2 border-current px-3 py-1 font-semibold transition hover:-translate-y-0.5 disabled:opacity-60 motion-reduce:transition-none"
        >
          Try a sample repo
        </button>
      </div>
    </div>
  );
}
