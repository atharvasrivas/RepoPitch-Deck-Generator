"use client";

import Link from "next/link";
import AppHeader from "@/components/AppHeader";
import { useAuth } from "@/components/AuthProvider";

/** Where the confirmation email link lands. Supabase signs the user in from the URL. */
export default function Verified() {
  const { user, ready } = useAuth();
  return (
    <>
      <AppHeader />
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-16 text-center">
        {!ready ? (
          <p className="text-sm">Confirming your email… ⏳</p>
        ) : user ? (
          <>
            <h1 className="text-2xl font-extrabold">Email confirmed ✅</h1>
            <p className="mt-2 text-sm text-[var(--rp-muted)]">You&apos;re signed in and ready to go.</p>
            <Link href="/dashboard" className="rp-btn mt-6">Open dashboard</Link>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-extrabold">Almost done ℹ️</h1>
            <p className="mt-2 text-sm text-[var(--rp-muted)]">Your email is confirmed. Sign in to continue.</p>
            <Link href="/signin" className="rp-btn mt-6">Sign in</Link>
          </>
        )}
      </main>
    </>
  );
}
