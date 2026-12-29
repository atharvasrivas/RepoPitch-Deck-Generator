import { ThinkingLevel, type ThinkingConfig } from "@google/genai";

/**
 * Stable (GA) Gemini models, tried in order. Each model has its own capacity pool, so a
 * 503/429 on one often does not affect the next. Override the first with GEMINI_MODEL.
 */
export const PRIMARY_MODEL = "gemini-3.8-flash";
export const FALLBACK_MODELS = ["gemini-3.6-flash", "gemini-3.5-flash-lite"] as const;
const REVISE_DEFAULT_MODELS = ["gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-3.8-flash"] as const;

/**
 * Gemini 3.x models default to medium thinking, which adds 20-45s of silent latency
 * before the first token on structured JSON tasks. Lowering thinking keeps output
 * quality high while slashing time-to-first-token and preventing timeouts.
 * Note: gemini-3.8-flash supports low/medium/high (not minimal); 3.6-flash and
 * 3.5-flash-lite support minimal/low/medium/high.
 */
export function thinkingConfigFor(
  model: string,
  mode: "generate" | "revise",
): ThinkingConfig | undefined {
  if (!/^gemini-3/i.test(model)) return undefined;
  if (mode === "revise" && !/^gemini-3\.8/i.test(model)) {
    return { thinkingLevel: ThinkingLevel.MINIMAL };
  }
  return { thinkingLevel: ThinkingLevel.LOW };
}

/**
 * Per-instance model cooldown tracker. On Vercel Fluid Compute, warm instances serve
 * many requests; deprioritising a model that just returned 503/429/404/timeout sends
 * subsequent requests straight to a healthy model instead of repeating the same failure.
 */
const modelCooldownUntil = new Map<string, number>();

const COOLDOWN_MS: Partial<Record<ErrorKind, number>> = {
  busy: 180_000,
  rate: 180_000,
  timeout: 120_000,
  model: 600_000,
};

function recordModelFailure(model: string, kind: ErrorKind) {
  const ms = COOLDOWN_MS[kind];
  if (ms) modelCooldownUntil.set(model, Date.now() + ms);
}

function recordModelSuccess(model: string) {
  modelCooldownUntil.delete(model);
}

function prioritizeHealthyModels(models: string[]): string[] {
  const now = Date.now();
  const healthy: string[] = [];
  const cooling: { model: string; until: number }[] = [];
  for (const m of models) {
    const until = modelCooldownUntil.get(m) ?? 0;
    if (until > now) {
      cooling.push({ model: m, until });
    } else {
      if (until) modelCooldownUntil.delete(m);
      healthy.push(m);
    }
  }
  cooling.sort((a, b) => a.until - b.until);
  return [...healthy, ...cooling.map((c) => c.model)];
}

export function resetModelHealth() {
  modelCooldownUntil.clear();
}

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
  /** HTTP status reported by the provider (0 if unknown), for server logs only. */
  upstream = 0;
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
      upstream: e.upstream,
      ms: Date.now() - startedAt,
      reason: (e.raw ?? (err instanceof Error ? err.message : String(err))).slice(0, 300),
      ...extra,
    }),
  );
}

export function describeGeminiError(err: unknown): DeckError {
  if (err instanceof DeckError) return err;
  const out = classify(err);
  const message = err instanceof Error ? err.message : String(err);
  out.raw = message;
  const direct = (err as { status?: unknown })?.status;
  out.upstream =
    typeof direct === "number" ? direct : Number(/"code"\s*:\s*(\d{3})/.exec(message)?.[1]) || 0;
  return out;
}

function classify(err: unknown): DeckError {
  const message = err instanceof Error ? err.message : String(err);
  const status =
    typeof (err as { status?: unknown })?.status === "number"
      ? (err as { status: number }).status
      : 0;

  if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate.?limit/i.test(message))
    return new DeckError(MSG.rate, 429, true, "rate");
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
  return [configured || PRIMARY_MODEL, ...FALLBACK_MODELS].filter((m, i, all) => all.indexOf(m) === i);
}

/** Edits are small, so fast, less-contended models go first, then the rest of the chain. */
export function reviseModelChain(): string[] {
  const fast = process.env.GEMINI_REVISE_MODEL?.trim();
  const configured = process.env.GEMINI_MODEL?.trim();
  return [
    ...(fast ? [fast] : []),
    ...REVISE_DEFAULT_MODELS,
    ...(configured ? [configured] : []),
  ].filter((m, i, all) => all.indexOf(m) === i);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const MIN_ATTEMPT_MS = 6000;
/** Pause before a second pass over the chain when every model was overloaded. */
const SECOND_PASS_PAUSE_MS = 3000;

export interface FallbackOptions {
  /** Models to try in order. Defaults to modelChain(). */
  models?: string[];
  /** Absolute time (ms epoch) by which everything must finish. */
  deadlineAt?: number;
  /** Cap for a single attempt when a deadline is set. */
  attemptMs?: number;
}

/**
 * Runs a task against each model in order, prioritising models that have not recently
 * failed on this instance. A 503/429/404 or a timeout moves straight on to the next
 * model (no same-model retries). If every model was overloaded and time remains, the
 * chain is tried once more after a short pause. Each failed attempt is logged with its
 * model and the provider's status and message (never the API key).
 */
export async function withModelFallback<T>(
  task: (model: string, timeoutMs: number) => Promise<T>,
  opts: FallbackOptions = {},
): Promise<T> {
  const { deadlineAt, attemptMs = 40_000 } = opts;
  const models = prioritizeHealthyModels(opts.models ?? modelChain());
  const remaining = () => (deadlineAt ? deadlineAt - Date.now() : Infinity);
  let failure: DeckError | null = null;

  for (let pass = 0; pass < 2; pass++) {
    let overloaded = true;
    for (const model of models) {
      if (remaining() < MIN_ATTEMPT_MS) throw failure ?? timeoutError();
      const timeoutMs = deadlineAt ? Math.min(attemptMs, remaining() - 2000) : 0;
      try {
        const result = await task(model, timeoutMs);
        recordModelSuccess(model);
        return result;
      } catch (err) {
        failure = describeGeminiError(err);
        recordModelFailure(model, failure.kind);
        console.error(
          JSON.stringify({
            event: "model_attempt_failed",
            model,
            pass,
            kind: failure.kind,
            status: failure.upstream || failure.status,
            message: (failure.raw ?? "").slice(0, 300),
          }),
        );
        const next =
          failure.modelUnavailable || (deadlineAt !== undefined && failure.kind === "timeout");
        if (!next) throw failure;
        overloaded = overloaded && (failure.kind === "busy" || failure.kind === "rate");
      }
    }
    if (!overloaded || remaining() < SECOND_PASS_PAUSE_MS + 15_000) break;
    await sleep(SECOND_PASS_PAUSE_MS);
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
