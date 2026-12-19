"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import AppHeader from "@/components/AppHeader";
import Notice, { type NoticeState } from "@/components/Notice";
import { useAuth } from "@/components/AuthProvider";
import { COUNTRIES, formatPhone } from "@/lib/phone";

const field =
  "w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-neutral-700 dark:bg-neutral-900";

export default function SignInPage() {
  const { signIn, signUp, kind } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">(() =>
    typeof window !== "undefined" && new URLSearchParams(window.location.search).get("mode") === "up" ? "up" : "in",
  );
  const [name, setName] = useState("");
  const [country, setCountry] = useState(COUNTRIES[0].code);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<NoticeState | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      if (mode === "up") {
        if (name.trim().length < 2) throw new Error("Please add your full name. ℹ️");
        const c = COUNTRIES.find((x) => x.code === country) ?? COUNTRIES[0];
        const p = formatPhone(c, phone);
        if (!p.ok) throw new Error(p.error);
        const result = await signUp(email, password, { name: name.trim(), phone: p.value });
        if (result.needsConfirmation) {
          setNotice({
            kind: "info",
            text: "Almost there. Check your inbox for a confirmation link, then sign in. ℹ️",
          });
          setMode("in");
          return;
        }
      } else {
        await signIn(email, password);
      }
      const next = new URLSearchParams(window.location.search).get("next");
      router.push(next && next.startsWith("/") ? next : "/dashboard");
    } catch (err) {
      setNotice({
        kind: "info",
        text: err instanceof Error ? err.message : "Something took a little longer than expected. Please try again. 🔄",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <AppHeader />
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-12">
        <h1 className="text-2xl font-bold tracking-tight">
          {mode === "in" ? "Sign in" : "Create your account"}
        </h1>
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
          Save your decks, PDFs and PPTs to your dashboard. You can still generate decks without an account.
        </p>

        <form
          onSubmit={submit}
          className="mt-6 space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-950"
        >
          {mode === "up" && (
            <>
              <div>
                <label htmlFor="name" className="mb-1.5 block text-sm font-medium">
                  Full name
                </label>
                <input id="name" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={field} />
              </div>
              <div>
                <label htmlFor="phone" className="mb-1.5 block text-sm font-medium">
                  Phone number
                </label>
                <div className="flex gap-2">
                  <select
                    aria-label="Country code"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className={field + " !w-28 shrink-0"}
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code} {c.dial}
                      </option>
                    ))}
                  </select>
                  <input id="phone" type="tel" required inputMode="tel" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} className={field} />
                </div>
              </div>
            </>
          )}
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium">
              {mode === "in" ? "Email or phone" : "Email"}
            </label>
            <input
              id="email"
              type={mode === "in" ? "text" : "email"}
              required
              autoComplete={mode === "in" ? "username" : "email"}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={field}
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              autoComplete={mode === "in" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={field}
            />
            {mode === "up" && (
              <p className="mt-1 text-xs text-neutral-500">Use at least 8 characters.</p>
            )}
          </div>

          {notice && <Notice notice={notice} />}

          <button
            type="submit"
            disabled={busy}
            className="rp-lift inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {busy && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
            {mode === "in" ? "Sign in" : "Create account"}
          </button>
        </form>

        <p className="mt-4 text-center text-sm">
          {mode === "in" ? "New here? " : "Already have an account? "}
          <button
            type="button"
            onClick={() => {
              setMode(mode === "in" ? "up" : "in");
              setNotice(null);
            }}
            className="font-medium text-blue-600 hover:underline"
          >
            {mode === "in" ? "Create an account" : "Sign in"}
          </button>
        </p>

        {kind === "local" && (
          <p className="mt-6 text-xs text-neutral-500">
            ℹ️ Local mode: accounts and decks are stored in this browser only. Set the Supabase
            variables in <code>.env.example</code> to sync across devices.
          </p>
        )}
      </main>
    </>
  );
}
