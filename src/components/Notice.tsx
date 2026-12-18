import type { ReactNode } from "react";

export type NoticeKind = "info" | "success" | "warn";

export interface NoticeState {
  kind: NoticeKind;
  text: string;
}

const styles: Record<NoticeKind, string> = {
  info: "border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-100",
  success:
    "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-100",
  warn: "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100",
};

export default function Notice({
  notice,
  children,
}: {
  notice: NoticeState;
  children?: ReactNode;
}) {
  return (
    <div
      role="status"
      className={`rp-fade-up flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${styles[notice.kind]}`}
    >
      <span>{notice.text}</span>
      {children}
    </div>
  );
}
