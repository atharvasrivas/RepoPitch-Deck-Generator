import { Check, Loader2 } from "lucide-react";
import type { Progress } from "@/lib/client/generate";

const STEPS = ["Reading repository", "Drafting slides & diagrams", "Writing talking points"];

export default function GenerationProgress({ progress }: { progress: Progress }) {
  const { stage, slides } = progress;
  // Reading ends when drafting starts; drafting covers the first half of the slides,
  // talking points the second half (the model writes both together, slide by slide).
  const active =
    stage === "reading" ? 0 : slides < 4 ? 1 : slides < 8 ? 2 : 3;
  const percent = stage === "reading" ? 6 : Math.min(96, 12 + (slides / 8) * 84);

  return (
    <div className="space-y-5" aria-live="polite">
      <div className="rounded-xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-950">
        <ol className="grid gap-3 sm:grid-cols-3">
          {STEPS.map((label, i) => {
            const done = i < active;
            const current = i === active;
            return (
              <li
                key={label}
                className={`flex items-center gap-2.5 text-sm transition-colors ${
                  done || current
                    ? "text-neutral-900 dark:text-neutral-100"
                    : "text-neutral-400 dark:text-neutral-600"
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    done
                      ? "border-emerald-500 bg-emerald-500 text-white"
                      : current
                        ? "border-blue-500 text-blue-600"
                        : "border-neutral-300 dark:border-neutral-700"
                  }`}
                >
                  {done ? (
                    <Check size={14} aria-hidden="true" />
                  ) : current ? (
                    <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <span className="text-xs">{i + 1}</span>
                  )}
                </span>
                <span>{label}</span>
              </li>
            );
          })}
        </ol>

        <div
          role="progressbar"
          aria-label="Deck generation progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(percent)}
          className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800"
        >
          <div
            className="rp-bar h-full rounded-full bg-blue-600 transition-[width] duration-1000 ease-out"
            style={{ width: `${percent}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-neutral-500">
          {stage === "reading"
            ? "Reading the repository, folder structure and README… ⏳"
            : `${slides} of 8 slides drafted. This usually takes under a minute. ⏳`}
        </p>
      </div>

      {/* Skeleton shaped like a slide: title, bullets, and a diagram panel. */}
      <div
        aria-hidden="true"
        className="aspect-video w-full rounded-xl border border-neutral-200 bg-white p-[5%] dark:border-neutral-800 dark:bg-neutral-950"
      >
        <div className="flex h-full flex-col gap-[4%]">
          <div className="rp-shimmer h-[10%] w-1/2 rounded-md bg-neutral-200 dark:bg-neutral-800" />
          <div className="flex min-h-0 flex-1 gap-[4%]">
            <div className="flex w-2/5 flex-col gap-[6%]">
              {[90, 75, 85, 60].map((w, i) => (
                <div
                  key={i}
                  className="rp-shimmer h-[9%] rounded bg-neutral-200 dark:bg-neutral-800"
                  style={{ width: `${w}%`, animationDelay: `${i * 120}ms` }}
                />
              ))}
            </div>
            <div className="rp-shimmer flex-1 rounded-lg bg-neutral-200 dark:bg-neutral-800" />
          </div>
        </div>
      </div>
    </div>
  );
}
