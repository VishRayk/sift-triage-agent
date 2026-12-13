import fs from "node:fs";
import { google } from "@ai-sdk/google";
import { defineEvalConfig } from "eve/evals";
import { DATA_DIR } from "../agent/lib/store";

/**
 * Run with `npm run eval` (it points the agent at a separate .eval-data/ directory).
 * Free Gemini keys have per-minute limits, so evals run one at a time.
 */
export default defineEvalConfig({
  judge: { model: google.decisionModel(process.env.GEMINI_JUDGE_MODEL || process.env.GEMINI_MODEL || "gemini-flash-lite-latest") },
  maxConcurrency: 1,
  timeoutMs: 300_000,
  async setup() {
    if (!DATA_DIR.includes("eval")) throw new Error("Run evals with `npm run eval` so they don't touch the demo's data/ directory.");
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
  },
});
