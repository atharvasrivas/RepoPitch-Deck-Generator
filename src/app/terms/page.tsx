import { CREATOR } from "@/lib/creator";
import AppHeader from "@/components/AppHeader";

export const metadata = { title: "Terms of Service - RepoPitch" };

export default function Page() {
  return (
    <>
      <AppHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight">Terms of Service</h1>
        <p className="mt-1 text-sm text-[var(--rp-muted)]">Last updated December 19, 2026</p>
        <div className="mt-6 space-y-4 text-sm leading-relaxed text-[var(--rp-soft)]">
          <p>By using RepoPitch you agree to these terms.</p>
          <h2 className="text-lg font-bold text-[var(--rp-ink)]">The service</h2>
          <p>RepoPitch generates draft pitch decks from public GitHub repositories using AI. Output can contain mistakes, so review every slide before you present or publish it.</p>
          <h2 className="text-lg font-bold text-[var(--rp-ink)]">Acceptable use</h2>
          <p>Only submit repositories you are allowed to summarize. Do not abuse the service, attempt to bypass rate limits, or submit unlawful or harmful content.</p>
          <h2 className="text-lg font-bold text-[var(--rp-ink)]">Your content</h2>
          <p>You keep ownership of your decks. You grant us permission to store and display them to you and to anyone you share a link with.</p>
          <h2 className="text-lg font-bold text-[var(--rp-ink)]">Availability</h2>
          <p>The service is provided as is, without warranties. Limits apply to protect everyone&apos;s access, and features may change.</p>
          <h2 className="text-lg font-bold text-[var(--rp-ink)]">Accounts</h2>
          <p>Keep your password private. You can delete your account at any time from the dashboard.</p>
          <h2 className="text-lg font-bold text-[var(--rp-ink)]">Contact</h2>
          <p>Questions about these terms or your account: <a href={`mailto:${CREATOR.email}`} className="font-semibold text-[var(--rp-accent)] hover:underline">{CREATOR.email}</a>.</p>
        </div>
      </main>
    </>
  );
}
