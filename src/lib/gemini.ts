export const PRIMARY_MODEL = "gemini-4-hydrogen";
export const FALLBACK_MODEL = "gemini-3.8-flash";

export class DeckError extends Error {
  status: number;
  /** True when trying a different model could help. */
  modelUnavailable: boolean;
  constructor(message: string, status = 502, modelUnavailable = false) {
    super(message);
    this.name = "DeckError";
    this.status = status;
    this.modelUnavailable = modelUnavailable;
  }
}

export function describeGeminiError(err: unknown): DeckError {
  if (err instanceof DeckError) return err;
  const message = err instanceof Error ? err.message : String(err);
  const status =
    typeof (err as { status?: unknown })?.status === "number"
      ? (err as { status: number }).status
      : 0;

  if (status === 404 || /not found|NOT_FOUND|is not supported/i.test(message)) {
    return new DeckError(
      "The selected AI model isn't available right now. Please try again shortly. 🛠️",
      502,
      true,
    );
  }
  if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(message)) {
    return new DeckError(
      "The AI service is busy right now. Give it a minute and try again. ⏳",
      429,
    );
  }
  if (status === 401 || status === 403 || /API key|PERMISSION_DENIED/i.test(message)) {
    return new DeckError(
      "The server's Gemini API key wasn't accepted. Please check GEMINI_API_KEY. 🛠️",
      500,
    );
  }
  return new DeckError(
    "The AI service is taking a little longer than usual. Please try again. 🔄",
  );
}

export function modelChain(): string[] {
  const configured = process.env.GEMINI_MODEL?.trim();
  return [configured || PRIMARY_MODEL, FALLBACK_MODEL].filter(
    (m, i, all) => all.indexOf(m) === i,
  );
}

/** Runs a task against each configured model until one is available. */
export async function withModelFallback<T>(
  task: (model: string) => Promise<T>,
): Promise<T> {
  let failure: DeckError | null = null;
  for (const model of modelChain()) {
    try {
      return await task(model);
    } catch (err) {
      failure = describeGeminiError(err);
      if (!failure.modelUnavailable) break;
    }
  }
  throw failure ?? new DeckError("Deck generation failed.");
}

/**
 * Best-effort per-IP limiter. Serverless instances do not share memory, so this
 * only slows casual abuse; it is not a hard guarantee.
 */
export function createRateLimiter(max: number, windowMs = 60 * 60 * 1000) {
  const hits = new Map<string, number[]>();
  return (ip: string): boolean => {
    const now = Date.now();
    const recent = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      hits.set(ip, recent);
      return true;
    }
    recent.push(now);
    hits.set(ip, recent);
    return false;
  };
}

export function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}
