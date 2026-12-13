import fs from "node:fs";
import path from "node:path";
import { prepareReport } from "../agent/lib/intake";
import { getCase, getIncidents, getOutbox, getPages, setNow } from "../agent/lib/store";
import type { Source } from "../agent/lib/types";

export function loadSample(rel: string): { source: Source; payload: Record<string, unknown> } {
  return JSON.parse(fs.readFileSync(path.join(process.cwd(), rel), "utf8"));
}

/** Prepare a sample exactly as the intake webhook would: case record + the message Sift receives. */
export function prepare(rel: string, storyNow?: string) {
  if (storyNow) setNow(storyNow);
  const { source, payload } = loadSample(rel);
  const p = prepareReport(source, payload, { caseIdPrefix: "EVAL" });
  const text = typeof p.message === "string" ? p.message : p.message.find((m) => m.type === "text")!.text;
  const files = typeof p.message === "string" ? [] : p.report.attachments.filter((a) => /^image\//.test(a.mediaType));
  return { ...p, text, files };
}

export const outcome = (caseId: string) => {
  const c = getCase(caseId)!;
  return {
    case: c,
    questionsAsked: c.questionsAsked,
    messages: getOutbox().filter((m) => m.caseId === caseId),
    paged: getPages().filter((p) => p.caseId === caseId || (c.links.incident && p.incidentId === c.links.incident)),
    incident: c.links.incident ? getIncidents()[c.links.incident] : undefined,
  };
};

export const malayalamShare = (text: string) => {
  const letters = text.replace(/[^\p{L}]/gu, "");
  return letters.length ? (text.match(/[ഀ-ൿ]/g) ?? []).length / letters.length : 0;
};

/**
 * A small LLM judge: one direct Gemini call answering YES/NO with a reason.
 * (eve's built-in t.judge needs an AI SDK "decision model"; Google's is experimental and errored with Flash-Lite.)
 * Used as a soft check: it shows in the report, while the deterministic gates do the blocking.
 */
export async function judgeYesNo(question: string, evidence: unknown): Promise<{ yes: boolean; reason: string }> {
  const { generateText } = await import("ai");
  const { createGoogleGenerativeAI } = await import("@ai-sdk/google");
  const google = createGoogleGenerativeAI();
  const { text } = await generateText({
    model: google(process.env.GEMINI_JUDGE_MODEL || process.env.GEMINI_MODEL || "gemini-flash-lite-latest"),
    prompt:
      `You grade a bug-triage agent's work. Answer the question about the evidence.\n` +
      `Question: ${question}\n\nEvidence (JSON):\n${JSON.stringify(evidence, null, 2)}\n\n` +
      `Reply with YES or NO on the first line, then one short sentence explaining why.`,
  });
  return { yes: /^\s*\**\s*YES/i.test(text), reason: text.trim().split("\n").slice(1).join(" ").slice(0, 240) };
}
