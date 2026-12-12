import { defineTool } from "eve/tools";
import { z } from "zod";
import { resolveCase } from "../lib/case-context";
import { outboundGuard, qaLeadOnly } from "../lib/guards";
import { addOutbox, addTimeline, getIncidents } from "../lib/store";

const input = z.object({ incidentId: z.string(), text: z.string() });
type Input = z.infer<typeof input>;

export default defineTool({
  description: "Publish a short public status-page note about an incident (no personal data, no internal IDs, no promises). The QA lead approves.",
  inputSchema: input,
  approval: {
    request: outboundGuard<Input>((i) => i.text, () => ({ maxQuestions: 0, publicAudience: true }), "user-approval"),
    prompt: ({ input }) => `Publish this status-page note for ${input.incidentId}?\n\n"${input.text}"`,
    response: qaLeadOnly,
  },
  async execute({ incidentId, text }, ctx) {
    const c = resolveCase(ctx);
    if (!getIncidents()[incidentId]) throw new Error(`No incident ${incidentId}.`);
    const msg = addOutbox({ caseId: c.caseId, channel: "status_page", to: "public", kind: "status_note", language: "en", text, questions: 0 }, `${incidentId}:status`);
    addTimeline(c.caseId, `Status note published for ${incidentId}`);
    return { published: true, messageId: msg.id };
  },
});
