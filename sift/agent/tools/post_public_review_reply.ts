import { defineTool } from "eve/tools";
import { z } from "zod";
import { resolveCase } from "../lib/case-context";
import { outboundGuard, qaLeadOnly } from "../lib/guards";
import { addOutbox, addTimeline, patchCase } from "../lib/store";

const input = z.object({ reviewId: z.string(), text: z.string() });
type Input = z.infer<typeof input>;

export default defineTool({
  description:
    "Reply publicly to a Play Store review. It's public and permanent, so the QA lead approves it first. " +
    "Be honest and specific, not a template; no personal data, no internal IDs, no promises (see the public-review-replies skill).",
  inputSchema: input,
  approval: {
    request: outboundGuard<Input>((i) => i.text, () => ({ maxQuestions: 1, publicAudience: true }), "user-approval"),
    prompt: ({ input }) => `Post this PUBLIC reply to review ${input.reviewId}?\n\n"${input.text}"`,
    response: qaLeadOnly,
  },
  async execute({ reviewId, text }, ctx) {
    const c = resolveCase(ctx);
    const msg = addOutbox({ caseId: c.caseId, channel: "play_store", to: `review ${reviewId}`, kind: "public_review_reply", language: "en", text, questions: 0 }, `${c.caseId}:public:${reviewId}`);
    patchCase(c.caseId, (x) => ({ ...x, status: x.status === "new" || x.status === "triaging" ? "attached_to_incident" : x.status }));
    addTimeline(c.caseId, `Posted public reply to review ${reviewId}`);
    return { posted: true, messageId: msg.id };
  },
});
