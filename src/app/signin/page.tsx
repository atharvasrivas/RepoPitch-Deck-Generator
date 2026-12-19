"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import AppHeader from "@/components/AppHeader";
import Notice, { type NoticeState } from "@/components/Notice";
import { useAuth } from "@/components/AuthProvider";
import Link from "next/link";
import PasswordChecklist from "@/components/PasswordChecklist";
import { COUNTRIES, formatPhone } from "@/lib/phone";
import { passwordError } from "@/lib/password";
import { tooMany } from "@/lib/throttle";
import { backend } from "@/lib/backend";
import { track } from "@/lib/analytics";

const field =
  "w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-neutral-700 dark:bg-neutral-900";

export default function SignInPage() {
  const { signIn, signUp, kind } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">("in");
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("mode") === "up") queueMicrotask(() => setMode("up"));
  }, []);
  const [name, setName] = useState("");
  const [country, setCountry] = useState(COUNTRIES[0].code);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pending, setPending] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<NoticeState | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (tooMany("auth")) {
      setNotice({ kind: "info", text: "That's a few attempts in a row. Please wait a minute and try again. ⏳" });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      if (mode === "up") {
        const pwBad = passwordError(password);
        if (pwBad) throw new Error(pwBad);
        if (password !== confirm) throw new Error("Your passwords don't match yet. Please re-enter them. ℹ️");
        if (name.trim().length < 2) throw new Error("Please add your full name. ℹ️");
        const c = COUNTRIES.find((x) => x.code === country) ?? COUNTRIES[0];
        const p = formatPhone(c, phone);
        if (!p.ok) throw new Error(p.error);
        const result = await signUp(email, password, { name: name.trim(), phone: p.value });
        if (result.needsConfirmation) {
          setPending(true);
          setNotice({
            kind: "info",
            text: "Almost there. Check your inbox for a confirmation link, then sign in. ℹ️",
          });
          return;
        }
      } else {
        await signIn(email, password);
      }
      track(mode === "up" ? "signup" : "login");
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
          className="mt-6 space-y-4 rp-surface p-5"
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
              autoComplete={mode === "in" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={field}
            />
            {mode === "up" && <PasswordChecklist password={password} confirm={confirm} />}
            {mode === "in" && (
              <Link href="/forgot-password" className="mt-1.5 inline-block text-xs font-medium text-blue-600 hover:underline">
                Forgot your password?
              </Link>
            )}
          </div>
          {mode === "up" && (
            <div>
              <label htmlFor="confirm" className="mb-1.5 block text-sm font-medium">
                Confirm password
              </label>
              <input id="confirm" type="password" required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={field} />
            </div>
          )}

          {notice && <Notice notice={notice} />}
          {pending && (
            <button
              type="button"
              onClick={async () => {
                try {
                  await backend.resendVerification(email);
                  setNotice({ kind: "success", text: "A fresh confirmation email is on its way. ✅" });
                } catch (err) {
                  setNotice({ kind: "info", text: err instanceof Error ? err.message : "Please try again shortly. 🔄" });
                }
              }}
              className="text-sm font-medium text-blue-600 hover:underline"
            >
              Resend confirmation email
            </button>
          )}

          <button
            type="submit"
            disabled={busy}
            className="rp-lift inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {busy && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
            {busy ? (mode === "in" ? "Signing in…" : "Creating account…") : mode === "in" ? "Sign in" : "Create account"}
          </button>
          {mode === "up" && (
            <p className="text-center text-xs text-[var(--rp-muted)]">
              By creating an account you agree to our{" "}
              <Link href="/terms" className="underline">Terms</Link> and{" "}
              <Link href="/privacy" className="underline">Privacy Policy</Link>.
            </p>
          )}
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
