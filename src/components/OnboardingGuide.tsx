"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "./AuthProvider";

const STEPS = [
  { t: "Generate", d: "Paste a public GitHub link on the home page and press Generate." },
  { t: "Tweak", d: "Open Request a Change under the deck and describe edits in plain English." },
  { t: "Export", d: "Download a PDF or PowerPoint, or copy a share link." },
  { t: "Revisit", d: "Every deck is saved to your dashboard, where you can check for updates." },
];

const key = (uid: string) => `rp.onboarded.${uid}`;

export default function OnboardingGuide() {
  const { user, ready } = useAuth();
  const [dismissed, setDismissed] = useState(false);
  const [step, setStep] = useState(0);
  if (!ready || !user || dismissed) return null;
  try {
    if (localStorage.getItem(key(user.id))) return null;
  } catch {
    /* storage unavailable: show the guide once per page load */
  }
  const done = () => {
    try {
      localStorage.setItem(key(user.id), "1");
    } catch {}
    setDismissed(true);
  };
  const s = STEPS[step];
  return (
    <div role="dialog" aria-label="Welcome to RepoPitch" className="no-print fixed bottom-4 right-4 z-50 w-[min(92vw,22rem)] rp-surface p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-[var(--rp-accent)]">
        Welcome{user.name ? `, ${user.name.split(" ")[0]}` : ""} · {step + 1}/{STEPS.length}
      </p>
      <h2 className="mt-1 text-lg font-bold">{s.t}</h2>
      <p className="mt-1 text-sm text-[var(--rp-soft)]">{s.d}</p>
      <div className="mt-4 flex items-center justify-between gap-2">
        <button type="button" onClick={done} className="text-xs font-medium text-[var(--rp-muted)] hover:underline">
          Skip
        </button>
        {step < STEPS.length - 1 ? (
          <button type="button" onClick={() => setStep(step + 1)} className="rp-btn !px-4 !py-1.5 !text-xs">
            Next
          </button>
        ) : (
          <Link href="/dashboard" onClick={done} className="rp-btn !px-4 !py-1.5 !text-xs">
            Got it
          </Link>
        )}
      </div>
    </div>
  );
}
