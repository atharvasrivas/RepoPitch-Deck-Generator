import { ArrowRight } from "lucide-react";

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

export default function Hero() {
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
          </nav>

          <a
            href="#generator"
            className={`group rounded-md border border-white/20 px-5 py-2.5 text-sm font-medium transition-colors hover:bg-white/10 ${focus}`}
          >
            <AnimatedText text="Generate a deck" />
          </a>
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

          <div className="mt-8 flex w-full flex-col gap-4 sm:w-auto sm:flex-row">
            <a
              href="#generator"
              className={`group inline-flex items-center justify-center rounded-lg bg-white px-8 py-4 font-semibold text-[#050505] transition-colors hover:bg-[#F3F4F6] ${focus}`}
            >
              <AnimatedText text="Generate a deck" />
            </a>
            <a
              href="#how-it-works"
              className={`group inline-flex items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/[0.06] px-8 py-4 font-medium text-white backdrop-blur-md transition-colors hover:bg-white/15 ${focus}`}
            >
              <AnimatedText text="See how it works" />
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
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
