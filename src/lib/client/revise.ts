import type { Deck } from "../types";
import { MSG_SLOW } from "./generate";

export type ReviseResult =
  | { supported: true; deck: Deck; changed: number[]; message: string }
  | { supported: false; message: string; alternative: string | null };

export async function reviseDeck(
  deck: Deck,
  note: string,
  slideNumber: number,
): Promise<ReviseResult> {
  let res: Response;
  try {
    res = await fetch("/api/revise-deck", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deck, note, slideNumber }),
    });
  } catch {
    throw new Error(MSG_SLOW);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.error ?? MSG_SLOW);
  if (data.supported && !Array.isArray(data.deck?.slides)) throw new Error(MSG_SLOW);
  return data as ReviseResult;
}
