"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import AppHeader from "@/components/AppHeader";
import Notice, { type NoticeState } from "@/components/Notice";
import PasswordChecklist from "@/components/PasswordChecklist";
import { backend } from "@/lib/backend";
import { passwordError } from "@/lib/password";
import { tooMany } from "@/lib/throttle";

const field =
  "w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [step, setStep] = useState<"ask" | "local-set" | "sent">("ask");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<NoticeState | null>(null);

  async function ask(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setNotice({ kind: "info", text: "That email doesn't look right yet. Please check it. ℹ️" });
    if (tooMany("reset", 4)) return setNotice({ kind: "info", text: "Please wait a minute before trying again. ⏳" });
    setBusy(true);
    try {
      const r = await backend.requestPasswordReset(email);
      setStep(r.emailed ? "sent" : "local-set");
      setNotice(null);
    } catch (err) {
      setNotice({ kind: "info", text: err instanceof Error ? err.message : "Please try again shortly. 🔄" });
    } finally {
      setBusy(false);
    }
  }

  async function setLocal(e: React.FormEvent) {
    e.preventDefault();
    const bad = passwordError(pw) ?? (pw !== confirm ? "Your passwords don't match yet. ℹ️" : null);
    if (bad) return setNotice({ kind: "info", text: bad });
    setBusy(true);
    try {
      await backend.updatePassword(pw, email);
      setNotice({ kind: "success", text: "Password updated. You can sign in now. ✅" });
      setStep("sent");
    } catch (err) {
      setNotice({ kind: "info", text: err instanceof Error ? err.message : "Please try again shortly. 🔄" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <AppHeader />
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-12">
        <h1 className="text-2xl font-extrabold tracking-tight">Reset your password</h1>
        <div className="rp-surface mt-6 space-y-4 p-5">
          {step === "ask" && (
            <form onSubmit={ask} className="space-y-4">
              <label htmlFor="fe" className="block text-sm font-medium">Account email</label>
              <input id="fe" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
              {notice && <Notice notice={notice} />}
              <button type="submit" disabled={busy} className="rp-btn w-full disabled:opacity-60">
                {busy && <Loader2 size={16} className="animate-spin" aria-hidden="true" />} Send reset link
              </button>
            </form>
          )}
          {step === "local-set" && (
            <form onSubmit={setLocal} className="space-y-3">
              <p className="text-sm">Local mode has no email, so choose a new password right here. ℹ️</p>
              <input type="password" aria-label="New password" placeholder="New password" value={pw} onChange={(e) => setPw(e.target.value)} className={field} />
              <input type="password" aria-label="Confirm password" placeholder="Confirm password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={field} />
              <PasswordChecklist password={pw} confirm={confirm} />
              {notice && <Notice notice={notice} />}
              <button type="submit" disabled={busy} className="rp-btn w-full disabled:opacity-60">Update password</button>
            </form>
          )}
          {step === "sent" && (
            <div className="space-y-3 text-sm">
              {notice ? <Notice notice={notice} /> : <p>If that email has an account, a reset link is on its way. Check your inbox. ✅</p>}
              <Link href="/signin" className="rp-btn">Back to sign in</Link>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
