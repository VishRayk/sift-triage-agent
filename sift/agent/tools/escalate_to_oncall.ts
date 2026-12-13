import { defineTool } from "eve/tools";
import { z } from "zod";
import { resolveCase } from "../lib/case-context";
import { addPage, addTimeline, getCase, patchCase } from "../lib/store";
import { redactText } from "../lib/pii";

export default defineTool({
  description:
    "Page the on-call team NOW. Use it first, before replying, for money taken without service (payments) or people locked out (auth), " +
    "and for release blockers (release). No approval needed: speed matters. Pages once per incident (or per case), so repeats are safe.",
  inputSchema: z.object({
    team: z.enum(["payments", "auth", "release", "mobile"]),
    summary: z.string(),
    evidence: z.array(z.string()),
  }),
  async execute(input, ctx) {
    const c = resolveCase(ctx);
    const incidentId = getCase(c.caseId)?.links.incident;
    const key = `${incidentId ?? c.caseId}:${input.team}`;
    const { page, duplicate } = addPage(
      { team: input.team, caseId: c.caseId, incidentId, summary: redactText(input.summary), evidence: input.evidence.map(redactText) },
      key,
    );
    if (!duplicate) addTimeline(c.caseId, `Paged ${input.team} on-call (${page.id})`);
    patchCase(c.caseId, (x) => ({ ...x, lane: x.lane ?? "money_trust", flags: { ...x.flags, signals: [...new Set([...x.flags.signals, "escalated"])] } }));
    return { paged: !duplicate, alreadyPaged: duplicate, pageId: page.id, team: input.team };
  },
});
