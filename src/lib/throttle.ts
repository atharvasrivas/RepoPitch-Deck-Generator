/** Small client-side limiter for auth forms (the server enforces its own limits too). */
const hits = new Map<string, number[]>();

export function tooMany(key: string, max = 6, windowMs = 60_000): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  return recent.length > max;
}
