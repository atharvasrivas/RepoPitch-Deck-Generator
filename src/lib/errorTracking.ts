/**
 * Env-gated error reporting. Set NEXT_PUBLIC_SENTRY_DSN to forward errors to Sentry
 * (plain HTTPS, no SDK). Without it, errors are only logged to the console.
 */
export function reportError(error: unknown, context?: string) {
  console.error(context ?? "error", error);
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (!dsn || typeof window === "undefined") return;
  try {
    const u = new URL(dsn);
    const project = u.pathname.replace("/", "");
    const err = error instanceof Error ? error : new Error(String(error));
    void fetch(`${u.protocol}//${u.host}/api/${project}/store/?sentry_version=7&sentry_key=${u.username}`, {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: err.message,
        level: "error",
        platform: "javascript",
        tags: { context: context ?? "app" },
        exception: { values: [{ type: err.name, value: err.message }] },
        request: { url: window.location.href },
      }),
    }).catch(() => {});
  } catch {
    /* never throw from error reporting */
  }
}
