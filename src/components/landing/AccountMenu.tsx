"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "../AuthProvider";

export default function AccountMenu() {
  const { user, ready, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  if (!ready) return null;
  if (!user)
    return (
      <>
        <Link href="/signin" className="aa-btn aa-btn-line">
          Sign in
        </Link>
        <Link href="/signin?mode=up" className="aa-btn aa-btn-line">
          Sign up
        </Link>
      </>
    );
  const label = user.name || user.email;
  return (
    <div style={{ position: "relative" }}>
      <button type="button" className="aa-btn aa-btn-line" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {label.split(" ")[0]}
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-64 rounded-xl border-2 border-[var(--rp-frame)] bg-[var(--rp-card)] p-4 text-left text-sm text-[var(--rp-ink)] shadow-[4px_4px_0_0_var(--rp-frame)]"
        >
          <p className="font-semibold">{user.name || "Your account"}</p>
          <p className="truncate text-[var(--rp-muted)]">{user.email}</p>
          {user.phone && <p className="text-[var(--rp-muted)]">{user.phone}</p>}
          <div className="mt-3 flex gap-2">
            <Link href="/dashboard" className="rounded-lg bg-[var(--rp-accent)] px-3 py-1.5 font-medium text-white">
              Dashboard
            </Link>
            <button type="button" onClick={() => signOut()} className="rounded-lg border border-[var(--rp-line)] px-3 py-1.5">
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
