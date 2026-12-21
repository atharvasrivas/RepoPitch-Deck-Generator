import type { Deck } from "../types";
import { MSG_SLOW, MSG_TIMEOUT } from "./generate";

export type ReviseResult =
  | { supported: true; deck: Deck; changed: number[]; message: string; mode?: "patch" | "global" }
  | { supported: false; message: string; alternative: string | null };

export async function reviseDeck(
  deck: Deck,
  note: string,
  slideNumber: number,
): Promise<ReviseResult> {
  let res: Response;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 115_000);
  try {
    res = await fetch("/api/revise-deck", {
      signal: ctl.signal,
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deck, note, slideNumber }),
    });
  } catch (err) {
    throw new Error(
      (err as { name?: string })?.name === "AbortError"
        ? MSG_TIMEOUT
        : "We couldn't reach the server — check your connection and retry. ℹ️",
    );
  } finally {
    clearTimeout(timer);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.error ?? MSG_SLOW);
  if (data.supported && !Array.isArray(data.deck?.slides)) throw new Error(MSG_SLOW);
  return data as ReviseResult;
}
