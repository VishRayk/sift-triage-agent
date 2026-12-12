import { defineTool } from "eve/tools";
import { z } from "zod";
import { resolveCase } from "../lib/case-context";
import { patchCase } from "../lib/store";

export default defineTool({
  description:
    "Record your triage decision on the case (shown on Divya's Board). Call it once you know the verdict, and again if it changes. " +
    "foundFields = details you found yourself (looked up or inferred) instead of asking; missingFields = details still missing.",
  inputSchema: z.object({
    category: z.enum(["payment", "login_otp", "crash", "cart", "pricing", "catalog", "other"]),
    lane: z.enum(["money_trust", "engineer_ready", "not_a_bug", "needs_info"]),
    severity: z.enum(["S0", "S1", "S2", "S3"]).optional(),
    verdict: z.string().describe("One line, e.g. 'Real money bug: ₹1,240 captured with no order'"),
    reporterLanguage: z.enum(["en", "hinglish", "manglish", "ml", "hi"]),
    foundFields: z.array(z.string()),
    missingFields: z.array(z.string()),
    customerId: z.string().optional(),
  }),
  async execute(input, ctx) {
    const c = resolveCase(ctx);
    const updated = patchCase(c.caseId, (x) => ({
      ...x,
      category: input.category,
      lane: input.lane,
      severity: input.severity ?? x.severity,
      verdict: input.verdict,
      language: input.reporterLanguage,
      fieldsFound: [...new Set([...x.fieldsFound, ...input.foundFields])],
      fieldsMissing: input.missingFields,
      customerId: input.customerId ?? x.customerId,
      status: x.status === "new" ? "triaging" : x.status,
      timeline: [...x.timeline, { at: new Date().toISOString(), event: `Triage: ${input.verdict}` }],
    }));
    return { recorded: true, caseId: c.caseId, lane: updated?.lane, severity: updated?.severity };
  },
});
