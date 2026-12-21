export const PRIMARY_MODEL = "gemini-4-hydrogen";
export const FALLBACK_MODEL = "gemini-3.8-flash";

export type ErrorKind = "timeout" | "rate" | "busy" | "config" | "parse" | "model" | "unknown";

export const MSG = {
  timeout: "This request took longer than expected — please try again. ⏳",
  rate: "Too many requests right now — please wait a moment and retry. 🔄",
  busy: "The AI model is busy at the moment — we already retried for you. Please try again in a minute. 🔄",
  config: "We couldn't connect to the generator right now — please check setup or retry shortly. 🛠️",
  parse: "The draft came back incomplete — tap retry to finish updating your deck. 🔄",
  unknown: "Something went wrong while building your deck — please tap retry. 🔄",
} as const;

export class DeckError extends Error {
  status: number;
  kind: ErrorKind;
  /** Raw provider message, for server logs only. */
  raw?: string;
  /** True when trying a different model could help. */
  modelUnavailable: boolean;
  constructor(message: string, status = 502, modelUnavailable = false, kind: ErrorKind = "unknown") {
    super(message);
    this.name = "DeckError";
    this.status = status;
    this.kind = kind;
    this.modelUnavailable = modelUnavailable;
  }
}

export const parseError = () => new DeckError(MSG.parse, 502, false, "parse");
export const timeoutError = () => new DeckError(MSG.timeout, 504, false, "timeout");

/** Strips code fences and surrounding prose, then parses. Throws a parse DeckError on failure. */
export function parseModelJson(text: string | undefined): unknown {
  if (!text?.trim()) throw parseError();
  let t = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const first = t.indexOf("{");
  const last = t.lastIndexOf("}");
  if (first > 0 || (last >= 0 && last < t.length - 1)) t = t.slice(first, last + 1);
  try {
    return JSON.parse(t);
  } catch {
    throw parseError();
  }
}

/** Server-side diagnostics: stage, status, kind, duration and the raw reason. */
export function logFailure(stage: string, err: unknown, startedAt: number, extra?: Record<string, unknown>) {
  const e = err instanceof DeckError ? err : describeGeminiError(err);
  console.error(
    JSON.stringify({
      event: "ai_failure",
      stage,
      kind: e.kind,
      status: e.status,
      ms: Date.now() - startedAt,
      reason: (e.raw ?? (err instanceof Error ? err.message : String(err))).slice(0, 300),
      ...extra,
    }),
  );
}

export function describeGeminiError(err: unknown): DeckError {
  if (err instanceof DeckError) return err;
  const out = classify(err);
  out.raw = err instanceof Error ? err.message : String(err);
  return out;
}

function classify(err: unknown): DeckError {
  const message = err instanceof Error ? err.message : String(err);
  const status =
    typeof (err as { status?: unknown })?.status === "number"
      ? (err as { status: number }).status
      : 0;

  if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate.?limit/i.test(message))
    return new DeckError(MSG.rate, 429, false, "rate");
  if (status === 408 || status === 504 || /timeout|timed out|deadline|aborted|AbortError/i.test(message))
    return timeoutError();
  // Provider overload / transient outage: retry, then try the fallback model.
  if (
    status === 500 ||
    status === 502 ||
    status === 503 ||
    /"code"\s*:\s*(500|502|503)|UNAVAILABLE|INTERNAL|overloaded|high demand|try again later/i.test(message)
  )
    return new DeckError(MSG.busy, 503, true, "busy");
  if (status === 404 || /not found|NOT_FOUND|is not supported/i.test(message))
    return new DeckError(MSG.config, 502, true, "model");
  if (status === 401 || status === 403 || status === 400 || /API key|PERMISSION_DENIED|INVALID_ARGUMENT/i.test(message))
    return new DeckError(MSG.config, 500, status === 400, "config");
  return new DeckError(MSG.unknown, 502, false, "unknown");
}

export function modelChain(): string[] {
  const configured = process.env.GEMINI_MODEL?.trim();
  return [configured || PRIMARY_MODEL, FALLBACK_MODEL].filter(
    (m, i, all) => all.indexOf(m) === i,
  );
}

// One quick retry per model keeps total time inside the 270s watchdog.
const BUSY_BACKOFF_MS = [2000];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Fast-first chain for small text edits: a flash model, then the primary. */
export function reviseModelChain(): string[] {
  const fast = process.env.GEMINI_REVISE_MODEL?.trim() || FALLBACK_MODEL;
  const main = process.env.GEMINI_MODEL?.trim() || PRIMARY_MODEL;
  return [fast, main].filter((m, i, all) => all.indexOf(m) === i);
}

const MIN_ATTEMPT_MS = 6000;

export interface FallbackOptions {
  /** Models to try in order. Defaults to modelChain(). */
  models?: string[];
  /** Absolute time (ms epoch) by which everything must finish. */
  deadlineAt?: number;
  /** Cap for a single attempt when a deadline is set. */
  attemptMs?: number;
}

/**
 * Runs a task against each configured model until one is available.
 * Transient provider overloads (503/UNAVAILABLE) are retried with a short
 * backoff on the same model, then the next model in the chain is tried.
 * With a deadline, each attempt gets a bounded timeout and a timeout also
 * moves on to the next model while time remains.
 */
export async function withModelFallback<T>(
  task: (model: string, timeoutMs: number) => Promise<T>,
  opts: FallbackOptions = {},
): Promise<T> {
  const { deadlineAt, attemptMs = 40_000 } = opts;
  const remaining = () => (deadlineAt ? deadlineAt - Date.now() : Infinity);
  let failure: DeckError | null = null;
  for (const model of opts.models ?? modelChain()) {
    for (let attempt = 0; ; attempt++) {
      if (remaining() < MIN_ATTEMPT_MS) throw failure ?? timeoutError();
      const timeoutMs = deadlineAt ? Math.min(attemptMs, remaining() - 2000) : 0;
      try {
        return await task(model, timeoutMs);
      } catch (err) {
        failure = describeGeminiError(err);
        if (failure.kind === "busy" && attempt < BUSY_BACKOFF_MS.length) {
          await sleep(BUSY_BACKOFF_MS[attempt]);
          continue;
        }
        break;
      }
    }
    const next = failure.modelUnavailable || (deadlineAt !== undefined && failure.kind === "timeout");
    if (!next) break;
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
