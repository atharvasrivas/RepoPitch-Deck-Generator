import { backend } from "./backend";
import { isThemeId, type ThemeId } from "./themes";
import type { Deck } from "./types";

async function pipe(data: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream) {
  const out = new Blob([data]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

const toB64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64Url = (s: string) =>
  Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/** Packs a deck into a URL-safe string, used when no database hosts shared decks. */
export async function encodeShare(deck: Deck, themeId: ThemeId): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify({ d: deck, t: themeId }));
  return toB64Url(await pipe(json, new CompressionStream("gzip")));
}

export async function decodeShare(payload: string): Promise<{ deck: Deck; themeId: ThemeId } | null> {
  try {
    const bytes = await pipe(fromB64Url(payload) as Uint8Array<ArrayBuffer>, new DecompressionStream("gzip"));
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    if (!parsed?.d?.slides?.length) return null;
    return { deck: parsed.d as Deck, themeId: isThemeId(parsed.t) ? parsed.t : "minimal-light" };
  } catch {
    return null;
  }
}

/** Short /d/<id> link when Supabase is configured; falls back to self-contained /d#<data>. */
export async function createShareUrl(deck: Deck, themeId: ThemeId): Promise<string> {
  try {
    const id = await backend.createShare(deck, themeId);
    if (id) return `${window.location.origin}/d/${id}`;
  } catch {
    // Fall back to a self-contained link if the database is temporarily unavailable.
  }
  return `${window.location.origin}/d#${await encodeShare(deck, themeId)}`;
}

export const badgeMarkdown = (url: string) =>
  `[![View Pitch Deck](https://img.shields.io/badge/Pitch%20Deck-View%20on%20RepoPitch-111827)](${url})`;
