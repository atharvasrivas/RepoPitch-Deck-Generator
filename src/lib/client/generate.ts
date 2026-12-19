import type { Deck } from "../types";

export const MSG_TIMEOUT = "This request took longer than expected — please try again. ⏳";
export const MSG_NETWORK = "We couldn't reach the server — check your connection and retry. ℹ️";
export const MSG_SLOW =
  "Taking a little longer than usual. Your last working deck is safe — tap refresh when you're ready. 🔄";
export const MSG_SLOW_NO_DECK =
  "Taking a little longer than usual. Please try again in a moment. ⏳";

export interface Progress {
  stage: "reading" | "drafting";
  slides: number;
}

export interface RepoHead {
  repoUrl: string;
  defaultBranch: string;
  latestCommitSha: string;
  updatedAt: string;
}

export class GenerateError extends Error {
  status: number;
  /** True for timeouts, busy services and network trouble (worth a retry). */
  transient: boolean;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.transient = status === 0 || status === 429 || status >= 500;
  }
}

async function readError(res: Response): Promise<GenerateError> {
  const data = await res.json().catch(() => null);
  return new GenerateError(data?.error ?? MSG_SLOW_NO_DECK, res.status);
}

export async function checkRepo(repoUrl: string): Promise<RepoHead> {
  let res: Response;
  try {
    res = await fetch("/api/check-repo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ repoUrl }),
    });
  } catch {
    throw new GenerateError(MSG_SLOW_NO_DECK, 0);
  }
  if (!res.ok) throw await readError(res);
  return res.json();
}

export async function generateDeck(
  repoUrl: string,
  description: string,
  onProgress: (p: Progress) => void,
): Promise<Deck> {
  let res: Response;
  try {
    res = await fetch("/api/generate-deck", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ repoUrl, description }),
    });
  } catch {
    throw new GenerateError(MSG_NETWORK, 0);
  }
  if (!res.ok || !res.body) throw await readError(res);

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let deck: Deck | null = null;

  const handle = (line: string) => {
    if (!line.trim()) return;
    let event: {
      type: string;
      slides?: number;
      deck?: Deck;
      error?: string;
      status?: number;
    };
    try {
      event = JSON.parse(line);
    } catch {
      return;
    }
    if (event.type === "stage") onProgress({ stage: "drafting", slides: 0 });
    else if (event.type === "progress") onProgress({ stage: "drafting", slides: event.slides ?? 0 });
    else if (event.type === "deck" && event.deck) deck = event.deck;
    else if (event.type === "error") {
      throw new GenerateError(event.error ?? MSG_SLOW_NO_DECK, event.status ?? 502);
    }
  };

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      lines.forEach(handle);
    }
    handle(buffer);
  } catch (err) {
    if (err instanceof GenerateError) throw err;
    // The stream was cut before a deck arrived: the platform ended the request.
    throw new GenerateError(MSG_TIMEOUT, 504);
  }
  if (!deck) throw new GenerateError(MSG_TIMEOUT, 504);
  return deck;
}
