/**
 * Which triage case is this tool call about?
 * - Reports from the intake channel carry their caseId in channel metadata.
 * - A session opened by Sentinel carries it the same way.
 * - A desk session (Divya typing into the eve TUI) gets one "desk" case per session.
 */
import type { ToolContext } from "eve/tools";
import { type CaseRecord, getCase, getCases, newCaseId, patchCase, upsertCase } from "./store";

type CaseCtx = Pick<ToolContext, "session" | "channel"> & { messages?: ToolContext["messages"] };

function caseFromMessages(messages: readonly unknown[] | undefined): CaseRecord | undefined {
  for (const m of messages ?? []) {
    const msg = m as { role?: string; content?: unknown };
    if (msg.role !== "user") continue;
    const text = typeof msg.content === "string" ? msg.content : Array.isArray(msg.content) ? msg.content.map((p: { text?: string }) => p?.text ?? "").join("\n") : "";
    const id = /^case: ([A-Z]+-[\w-]+)$/m.exec(text)?.[1];
    const found = id ? getCase(id) : undefined;
    if (found) return found;
  }
  return undefined;
}

export function caseIdFromMetadata(metadata: unknown): string | undefined {
  if (metadata && typeof metadata === "object" && "caseId" in metadata) {
    const v = (metadata as { caseId?: unknown }).caseId;
    return typeof v === "string" ? v : undefined;
  }
  return undefined;
}

export function resolveCase(ctx: CaseCtx): CaseRecord {
  const fromMeta = caseIdFromMetadata(ctx.channel?.metadata);
  let c = fromMeta ? getCase(fromMeta) : undefined;
  c ??= Object.values(getCases()).find((x) => x.sessionId === ctx.session.id);
  // Desk and eval sessions: the brief carries a "case: <id>" line.
  if (!c && "messages" in ctx) c = caseFromMessages((ctx as { messages?: readonly unknown[] }).messages);
  if (!c) {
    c = {
      caseId: newCaseId("DESK"),
      reportId: `desk:${ctx.session.id}`,
      threadId: `session:${ctx.session.id}`,
      sessionId: ctx.session.id,
      source: "desk",
      reporterLabel: "QA desk (typed into the TUI)",
      receivedAt: new Date().toISOString(),
      summary: "Report pasted at the desk",
      textPreview: "",
      flags: { moneySuspected: false, authSuspected: false, signals: [] },
      status: "triaging",
      fieldsFound: [],
      fieldsMissing: [],
      questionsAsked: 0,
      rupeesAtRisk: 0,
      usersAffected: 0,
      links: {},
      timeline: [{ at: new Date().toISOString(), event: "Desk case opened" }],
    };
    upsertCase(c);
  } else if (!c.sessionId) {
    c = patchCase(c.caseId, (x) => ({ ...x, sessionId: ctx.session.id })) ?? c;
  }
  return c;
}
