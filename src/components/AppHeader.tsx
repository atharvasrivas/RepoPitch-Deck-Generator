"use client";

import Link from "next/link";
import { useAuth } from "./AuthProvider";

export default function AppHeader() {
  const { user, ready, signOut } = useAuth();
  const link =
    "rounded-full px-3 py-1.5 text-xs font-semibold uppercase tracking-wide transition-colors hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-blue-500";
  return (
    <header className="no-print border-b border-[var(--rp-line)] bg-white/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="text-lg font-extrabold tracking-tight">
          REPOPITCH.
        </Link>
        <nav aria-label="Primary" className="flex flex-wrap items-center justify-end gap-1">
          <Link href="/" className={link}>
            New deck
          </Link>
          <Link href="/dashboard" className={link}>
            Dashboard
          </Link>
          {ready &&
            (user ? (
              <button type="button" onClick={() => signOut()} className={link}>
                Sign out
              </button>
            ) : (
              <Link href="/signin" className="rp-btn !px-4 !py-1.5 !text-xs">
                Sign in
              </Link>
            ))}
        </nav>
      </div>
    </header>
  );
}
