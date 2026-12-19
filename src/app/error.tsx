"use client";

import { useEffect } from "react";
import Link from "next/link";
import { reportError } from "@/lib/errorTracking";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => reportError(error, "route-error"), [error]);
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">Something took a wrong turn. 🛠️</h1>
      <p className="mt-2 text-sm text-[var(--rp-muted)]">Your saved decks are safe. A quick retry usually does it. 🔄</p>
      <div className="mt-6 flex gap-3">
        <button type="button" onClick={reset} className="rp-btn">
          Try again
        </button>
        <Link href="/" className="rp-btn rp-btn-line">
          Back to home
        </Link>
      </div>
    </main>
  );
}
