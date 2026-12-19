import Link from "next/link";

export default function AppFooter() {
  return (
    <footer className="no-print mt-auto border-t border-[var(--rp-line)] px-4 py-5 text-center text-xs text-[var(--rp-muted)]">
      © RepoPitch ·{" "}
      <Link href="/privacy" className="font-medium underline-offset-2 hover:underline">
        Privacy
      </Link>{" "}
      ·{" "}
      <Link href="/terms" className="font-medium underline-offset-2 hover:underline">
        Terms
      </Link>
    </footer>
  );
}
