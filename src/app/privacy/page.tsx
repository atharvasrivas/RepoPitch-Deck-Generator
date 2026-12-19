import { CREATOR } from "@/lib/creator";
import AppHeader from "@/components/AppHeader";

export const metadata = { title: "Privacy Policy - RepoPitch" };

export default function Page() {
  return (
    <>
      <AppHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight">Privacy Policy</h1>
        <p className="mt-1 text-sm text-[var(--rp-muted)]">Last updated December 19, 2026</p>
        <div className="mt-6 space-y-4 text-sm leading-relaxed text-[var(--rp-soft)]">
          <p>RepoPitch turns a public GitHub repository into a pitch deck. This page explains what we handle and why.</p>
          <h2 className="text-lg font-bold text-[var(--rp-ink)]">What we collect</h2>
          <p>If you create an account: your name, phone number, email and a hashed password. For signed-in users we also store the decks you generate (slide text, diagrams, theme) and the notes you send through Request a Change. Guests are not asked for any personal data; their recent decks stay in their own browser.</p>
          <h2 className="text-lg font-bold text-[var(--rp-ink)]">How repository content is used</h2>
          <p>Only public repository data (README, file tree, languages) is read from GitHub and sent to Google&apos;s Gemini API to write the deck. Do not submit private information in your description or change requests.</p>
          <h2 className="text-lg font-bold text-[var(--rp-ink)]">Sharing</h2>
          <p>A deck is public to anyone with its share link. We do not sell personal data or use it for advertising.</p>
          <h2 className="text-lg font-bold text-[var(--rp-ink)]">Your choices</h2>
          <p>You can rename or delete decks any time and delete your account from the dashboard, which removes your profile and saved decks. Share links you created are removed with them where possible.</p>
          <h2 className="text-lg font-bold text-[var(--rp-ink)]">Providers</h2>
          <p>Hosting on Vercel, database and sign-in on Supabase, AI generation by Google Gemini, optional privacy-friendly analytics by Plausible.</p>
          <h2 className="text-lg font-bold text-[var(--rp-ink)]">Contact</h2>
          <p>Questions, data or account requests: email <a href={`mailto:${CREATOR.email}`} className="font-semibold text-[var(--rp-accent)] hover:underline">{CREATOR.email}</a>.</p>
        </div>
      </main>
    </>
  );
}
