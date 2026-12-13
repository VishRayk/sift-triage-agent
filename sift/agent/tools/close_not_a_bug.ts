import { defineTool } from "eve/tools";
import { z } from "zod";
import { always } from "eve/tools/approval";
import { resolveCase } from "../lib/case-context";
import { qaLeadOnly, replyFirstReason } from "../lib/guards";
import { addTimeline, patchCase } from "../lib/store";

export default defineTool({
  description:
    "Close the case as not a bug (\"won't fix\"): working as designed, another company's problem, user confusion, or a feature request. " +
    "Explain to the reporter first (message_reporter). The QA lead must approve the close.",
  inputSchema: z.object({
    reason: z.enum(["working_as_designed", "third_party", "user_confusion", "feature_request", "other_app"]),
    explanation: z.string().describe("Internal note for the QA lead: what you checked and why it's not a bug"),
  }),
  approval: {
    request: (ctx) => {
      const reason = replyFirstReason(ctx.session.id);
      return reason ? { type: "denied", reason } : always()(ctx);
    },
    prompt: ({ input }) => `Close as not a bug (${input.reason})? ${input.explanation}`,
    response: qaLeadOnly,
  },
  async execute({ reason, explanation }, ctx) {
    // The intake channel already set lane=not_a_bug when this approval opened (so the Board shows it while Divya decides).
    const c = resolveCase(ctx);
    patchCase(c.caseId, (x) => ({ ...x, status: "closed", lane: "not_a_bug", verdict: x.verdict ?? `Not a bug: ${reason}` }));
    addTimeline(c.caseId, `Closed as not a bug (${reason}): ${explanation}`);
    return { closed: true, reason };
  },
});
