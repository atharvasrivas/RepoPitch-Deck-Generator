import Link from "next/link";
import { CREATOR } from "@/lib/creator";

const icon = "inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--rp-line)] text-[var(--rp-ink)] transition hover:border-[var(--rp-accent)] hover:text-[var(--rp-accent)]";

export default function AppFooter() {
  return (
    <footer className="no-print mt-auto border-t border-[var(--rp-line)] px-4 py-6 text-center text-xs text-[var(--rp-muted)]">
      <p className="text-sm font-medium text-[var(--rp-ink)]">Built by {CREATOR.name}</p>
      <div className="mt-3 flex items-center justify-center gap-2">
        <a href={`mailto:${CREATOR.email}`} aria-label="Email Atharva Srivastava" title={CREATOR.email} className={icon}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="m3 7 9 6 9-6" />
          </svg>
        </a>
        <a href={CREATOR.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub profile" title="GitHub" className={icon}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.76 2.69 1.25 3.35.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.4-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
          </svg>
        </a>
        <a href={CREATOR.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn profile" title="LinkedIn" className={icon}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4V21H3V9.75Zm6.5 0h3.83v1.54h.05c.53-.96 1.84-1.98 3.78-1.98 4.04 0 4.79 2.5 4.79 5.75V21h-4v-5.1c0-1.22-.02-2.78-1.8-2.78-1.8 0-2.07 1.35-2.07 2.69V21h-4V9.75Z" />
          </svg>
        </a>
      </div>
      <p className="mt-3">
        © RepoPitch ·{" "}
        <Link href="/about" className="font-medium underline-offset-2 hover:underline">About &amp; contact</Link> ·{" "}
        <Link href="/privacy" className="font-medium underline-offset-2 hover:underline">Privacy</Link> ·{" "}
        <Link href="/terms" className="font-medium underline-offset-2 hover:underline">Terms</Link>
      </p>
    </footer>
  );
}
