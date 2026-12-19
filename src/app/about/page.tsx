import AppHeader from "@/components/AppHeader";
import { CREATOR } from "@/lib/creator";

export const metadata = { title: "About & contact - RepoPitch" };

const link = "font-semibold text-[var(--rp-accent)] underline-offset-2 hover:underline";

export default function About() {
  return (
    <>
      <AppHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight">About &amp; contact</h1>
        <div className="rp-surface mt-6 space-y-4 p-5 text-sm leading-relaxed text-[var(--rp-soft)] sm:p-6">
          <p>
            RepoPitch is built and maintained by <strong className="text-[var(--rp-ink)]">{CREATOR.name}</strong>. It turns a public GitHub repository into an
            8-slide pitch deck with diagrams and talking points.
          </p>
          <p>Found a bug, have feedback, or want to collaborate? I&apos;d love to hear from you.</p>
          <ul className="space-y-2">
            <li>
              Email: <a href={`mailto:${CREATOR.email}`} className={link}>{CREATOR.email}</a>
            </li>
            <li>
              GitHub: <a href={CREATOR.github} target="_blank" rel="noopener noreferrer" className={link}>github.com/atharvasrivas</a>
            </li>
            <li>
              LinkedIn: <a href={CREATOR.linkedin} target="_blank" rel="noopener noreferrer" className={link}>Atharva Srivastava</a>
            </li>
          </ul>
        </div>
      </main>
    </>
  );
}
