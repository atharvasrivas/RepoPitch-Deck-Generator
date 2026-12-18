import type { Deck } from "./types";
import type { ThemeId } from "./themes";

const KEY = "rp.cache.v1";
const MAX_ENTRIES = 12;

export interface CachedDeck {
  deck: Deck;
  themeId: ThemeId;
  description: string;
  cachedAt: string;
}

/** Normalises a GitHub URL to "owner/repo" (lowercase), or null if it isn't one. */
export function repoKey(input: string): string | null {
  try {
    const u = new URL(input.trim());
    const [owner, repo] = u.pathname.split("/").filter(Boolean);
    if (!/^(www\.)?github\.com$/i.test(u.hostname) || !owner || !repo) return null;
    return `${owner}/${repo.replace(/\.git$/i, "")}`.toLowerCase();
  } catch {
    return null;
  }
}

function readAll(): Record<string, CachedDeck> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}

export function loadCached(key: string): CachedDeck | null {
  return readAll()[key] ?? null;
}

export function saveCached(key: string, entry: Omit<CachedDeck, "cachedAt">) {
  try {
    const all = readAll();
    all[key] = { ...entry, cachedAt: new Date().toISOString() };
    const keep = Object.entries(all)
      .sort((a, b) => b[1].cachedAt.localeCompare(a[1].cachedAt))
      .slice(0, MAX_ENTRIES);
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(keep)));
  } catch {
    // Storage can be full or blocked; the app works without it.
  }
}
