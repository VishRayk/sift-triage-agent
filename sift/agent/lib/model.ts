import { google } from "@ai-sdk/google";

/**
 * Sift runs on Gemini through the AI SDK Google provider.
 *
 * - GOOGLE_GENERATIVE_AI_API_KEY (required): read by the provider when a call is made.
 * - GEMINI_MODEL (optional): the main agent's model.
 * - GEMINI_FAST_MODEL (optional): the subagents' model; defaults to GEMINI_MODEL.
 *
 * "gemini-flash-lite-latest" is Google's rolling alias for the current Flash-Lite model: fast (~1–2 s per call),
 * supports tool calling and image/audio input, and is available on the free tier. (Full Flash took 20–90 s per call in testing.)
 */
export const MAIN_MODEL_ID = process.env.GEMINI_MODEL || "gemini-flash-lite-latest";
export const FAST_MODEL_ID = process.env.GEMINI_FAST_MODEL || MAIN_MODEL_ID;

/** Context window we let eve plan compaction around (smaller than Gemini's maximum on purpose). */
export const CONTEXT_WINDOW_TOKENS = 256_000;

export function mainModel() {
  return google(MAIN_MODEL_ID);
}

export function fastModel() {
  return google(FAST_MODEL_ID);
}
