"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import AppHeader from "@/components/AppHeader";
import Notice, { type NoticeState } from "@/components/Notice";
import PasswordChecklist from "@/components/PasswordChecklist";
import { backend } from "@/lib/backend";
import { passwordError } from "@/lib/password";

const field =
  "w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20";

/** Landing page for the emailed reset link; Supabase restores the recovery session from the URL. */
export default function ResetPassword() {
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<NoticeState | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const bad = passwordError(pw) ?? (pw !== confirm ? "Your passwords don't match yet. ℹ️" : null);
    if (bad) return setNotice({ kind: "info", text: bad });
    setBusy(true);
    try {
      await backend.updatePassword(pw);
      setNotice({ kind: "success", text: "Password updated. Taking you to your dashboard. ✅" });
      setTimeout(() => router.push("/dashboard"), 1200);
    } catch (err) {
      setNotice({ kind: "info", text: err instanceof Error ? err.message : "This link may have expired. Request a new one. 🔄" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <AppHeader />
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-12">
        <h1 className="text-2xl font-extrabold tracking-tight">Choose a new password</h1>
        <form onSubmit={submit} className="rp-surface mt-6 space-y-3 p-5">
          <input type="password" aria-label="New password" placeholder="New password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} className={field} />
          <input type="password" aria-label="Confirm password" placeholder="Confirm password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={field} />
          <PasswordChecklist password={pw} confirm={confirm} />
          {notice && <Notice notice={notice} />}
          <button type="submit" disabled={busy} className="rp-btn w-full disabled:opacity-60">
            {busy && <Loader2 size={16} className="animate-spin" aria-hidden="true" />} Update password
          </button>
        </form>
      </main>
    </>
  );
}
