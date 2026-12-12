/**
 * Audit trail: every tool call and approval outcome, appended to data/audit.jsonl.
 * Feeds the Board, the morning summary (time to escalation, questions asked) and the postmortem timeline.
 */
import { defineHook } from "eve/hooks";
import { call } from "eve/events";
import { appendAudit, getCases } from "../lib/store";

function caseIdFor(sessionId: string): string | undefined {
  return Object.values(getCases()).find((c) => c.sessionId === sessionId)?.caseId;
}

export default defineHook({
  events: {
    "call.settled"(event, ctx) {
      const observed = call(ctx.view, event.data.callId);
      appendAudit({
        event: "call",
        sessionId: ctx.session.id,
        caseId: caseIdFor(ctx.session.id),
        tool: observed?.name,
        outcome: event.data.outcome,
        cause: event.data.cause,
        position: ctx.position,
      });
    },
    "turn.settled"(event, ctx) {
      appendAudit({ event: "turn", sessionId: ctx.session.id, caseId: caseIdFor(ctx.session.id), outcome: event.data.outcome });
    },
  },
});
