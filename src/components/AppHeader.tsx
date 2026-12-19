"use client";

import Link from "next/link";
import { useAuth } from "./AuthProvider";

export default function AppHeader() {
  const { user, ready, signOut } = useAuth();
  const link =
    "rounded-md px-2 py-1 text-sm font-medium text-neutral-700 transition-colors hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-blue-500 dark:text-neutral-300";
  return (
    <header className="no-print border-b border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          RepoPitch
        </Link>
        <nav aria-label="Primary" className="flex items-center gap-2">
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
              <Link href="/signin" className={link}>
                Sign in
              </Link>
            ))}
        </nav>
      </div>
    </header>
  );
}
