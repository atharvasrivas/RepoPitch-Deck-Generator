/** Env-gated analytics. Does nothing unless NEXT_PUBLIC_PLAUSIBLE_DOMAIN is set. */
type Plausible = (event: string, opts?: { props?: Record<string, string | number | boolean> }) => void;

export function track(event: string, props?: Record<string, string | number | boolean>) {
  if (typeof window === "undefined") return;
  const p = (window as unknown as { plausible?: Plausible }).plausible;
  try {
    p?.(event, props ? { props } : undefined);
  } catch {
    /* analytics must never break the app */
  }
}
