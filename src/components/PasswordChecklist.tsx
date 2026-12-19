import { PASSWORD_RULES } from "@/lib/password";

export default function PasswordChecklist({ password, confirm }: { password: string; confirm?: string }) {
  const items = [
    ...PASSWORD_RULES.map((r) => ({ id: r.id, label: r.label, ok: r.test(password) })),
    ...(confirm !== undefined ? [{ id: "match", label: "Passwords match", ok: password.length > 0 && password === confirm }] : []),
  ];
  return (
    <ul className="mt-2 space-y-1 text-xs" aria-live="polite">
      {items.map((i) => (
        <li key={i.id} className={i.ok ? "text-emerald-700" : "text-[var(--rp-muted)]"}>
          <span aria-hidden="true">{i.ok ? "✅" : "⏳"}</span> {i.label}
        </li>
      ))}
    </ul>
  );
}
