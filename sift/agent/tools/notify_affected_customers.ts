import { defineTool } from "eve/tools";
import { z } from "zod";
import { resolveCase } from "../lib/case-context";
import { outboundGuard, qaLeadOnly, replyFirstReason } from "../lib/guards";
import { addOutbox, addTimeline, getCases, getIncidents, patchIncident } from "../lib/store";

const input = z.object({
  incidentId: z.string(),
  customerIds: z.array(z.string()).describe("Customers affected who have NOT complained"),
  text: z.string().describe("One message for all of them: what happened, what happens next (quote policy), no promises"),
  language: z.enum(["en", "hinglish", "manglish", "ml"]),
});
type Input = z.infer<typeof input>;

export default defineTool({
  description:
    "Proactively message customers who were affected but never complained (e.g. also charged without an order). " +
    "The QA lead approves before anything is sent.",
  inputSchema: input,
  approval: {
    request: async (ctx) => {
      const first = replyFirstReason(ctx.session.id);
      if (first) return { type: "denied", reason: first };
      const input = ctx.toolInput as Input | undefined;
      const inc = input ? getIncidents()[input.incidentId] : undefined;
      const mine = Object.values(getCases()).find((c) => c.sessionId === ctx.session.id)?.caseId;
      if (inc?.proactiveRequestedBy && inc.proactiveRequestedBy !== mine) {
        return { type: "denied", reason: `Already requested for ${inc.id} (by ${inc.proactiveRequestedBy}); it's waiting for the QA lead. Don't request it again.` };
      }
      const status = await outboundGuard<Input>((i) => i.text, (i) => ({ maxQuestions: 0, language: i.language }), "user-approval")(ctx);
      if (status === "user-approval" && inc && mine) patchIncident(inc.id, (i) => ({ ...i, proactiveRequestedBy: mine }));
      return status;
    },
    prompt: ({ input }) => `Proactively message ${input.customerIds.length} affected customer(s) who haven't complained (${input.incidentId})?\n\n"${input.text}"`,
    response: qaLeadOnly,
  },
  async execute({ incidentId, customerIds, text, language }, ctx) {
    const c = resolveCase(ctx);
    if (!getIncidents()[incidentId]) throw new Error(`No incident ${incidentId}.`);
    const ids = customerIds.filter((id) => id !== c.customerId);
    const sent = ids.map((id) =>
      addOutbox({ caseId: c.caseId, channel: "app_notification", to: `customer ${id}`, kind: "proactive", language, text, questions: 0 }, `${incidentId}:proactive:${id}`),
    );
    addTimeline(c.caseId, `Proactive message sent to ${sent.length} customer(s) who hadn't complained`);
    return { sent: sent.length, customerIds: ids };
  },
});
