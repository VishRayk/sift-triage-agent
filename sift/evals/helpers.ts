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
