import { defineTool } from "eve/tools";
import { z } from "zod";
import { resolveCase } from "../lib/case-context";
import { addRecord, addTimeline } from "../lib/store";

export default defineTool({
  description: "Log product feedback (not a bug, but something the product team should know), e.g. a rule customers don't understand.",
  inputSchema: z.object({ summary: z.string(), evidence: z.string(), suggestion: z.string() }),
  async execute(input, ctx) {
    const c = resolveCase(ctx);
    addRecord("feedback", { caseId: c.caseId, ...input });
    addTimeline(c.caseId, `Product feedback: ${input.summary}`);
    return { logged: true };
  },
});
