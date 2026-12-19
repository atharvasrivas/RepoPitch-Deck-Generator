import Link from "next/link";
import AppHeader from "@/components/AppHeader";

export default function NotFound() {
  return (
    <>
      <AppHeader />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
        <p className="text-7xl font-extrabold tracking-tight text-[var(--rp-accent)]">404</p>
        <h1 className="mt-3 text-2xl font-bold">We couldn&apos;t find that page.</h1>
        <p className="mt-2 text-sm text-[var(--rp-muted)]">
          The link may be out of date. Head back and pick up where you left off. ℹ️
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/" className="rp-btn">
            Back to home
          </Link>
          <Link href="/dashboard" className="rp-btn rp-btn-line">
            Go to dashboard
          </Link>
        </div>
      </main>
    </>
  );
}
