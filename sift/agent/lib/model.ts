import { createGoogleGenerativeAI } from "@ai-sdk/google";

/**
 * Sift runs on Gemini through the AI SDK Google provider.
 *
 * - GOOGLE_GENERATIVE_AI_API_KEY (required): read by the provider when a call is made.
 * - GEMINI_MODEL (optional): the main agent's model.
 * - GEMINI_FAST_MODEL (optional): the subagents' model; defaults to GEMINI_MODEL.
 * - GEMINI_RPM (optional): max Gemini requests per minute from this process (default 12).
 *
 * "gemini-flash-lite-latest" is Google's rolling alias for the current Flash-Lite model: fast (~1–2 s per call),
 * supports tool calling and image/audio input, and is available on the free tier. (Full Flash took 20–90 s per call in testing.)
 */
export const MAIN_MODEL_ID = process.env.GEMINI_MODEL || "gemini-flash-lite-latest";
export const FAST_MODEL_ID = process.env.GEMINI_FAST_MODEL || MAIN_MODEL_ID;

/** Context window we let eve plan compaction around (smaller than Gemini's maximum on purpose). */
export const CONTEXT_WINDOW_TOKENS = 256_000;

// ─── Free-tier friendly: a per-process request limiter + 429 retry ───────────
// Free Gemini keys allow ~15 requests/minute. Several reports in flight at once easily burst past that,
// so every Gemini call waits for a slot in a rolling 60-second window, and a 429 is retried after the
// delay Google asks for. Reviewers with a free key can run the whole demo without tuning anything.

const RPM = Math.max(1, Number(process.env.GEMINI_RPM) || 12);
const stamps: number[] = [];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function acquireSlot(signal?: AbortSignal | null) {
  for (;;) {
    if (signal?.aborted) throw signal.reason ?? new Error("aborted");
    const now = Date.now();
    while (stamps.length && now - stamps[0]! >= 60_000) stamps.shift();
    if (stamps.length < RPM) {
      stamps.push(now);
      return;
    }
    await sleep(60_000 - (now - stamps[0]!) + 100);
  }
}

const throttledFetch: typeof fetch = async (input, init) => {
  for (let attempt = 0; ; attempt++) {
    await acquireSlot(init?.signal);
    const res = await fetch(input, init);
    if ((res.status !== 429 && res.status !== 503) || attempt >= 5) return res;
    const body = await res.clone().text().catch(() => "");
    const retry = /"retryDelay":\s*"(\d+(?:\.\d+)?)s"/.exec(body);
    const waitMs = retry ? Number(retry[1]) * 1000 + 500 : Math.min(60_000, 5_000 * 2 ** attempt);
    console.warn(`[sift] Gemini ${res.status}: waiting ${Math.round(waitMs / 1000)} s before retry ${attempt + 1}/5`);
    await sleep(waitMs);
  }
};

const google = createGoogleGenerativeAI({ fetch: throttledFetch });

export function mainModel() {
  return google(MAIN_MODEL_ID);
}

export function fastModel() {
  return google(FAST_MODEL_ID);
}
