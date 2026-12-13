import { defineTool } from "eve/tools";
import { z } from "zod";
import { resolveCase } from "../lib/case-context";
import { addPage, addTimeline, getCase, getIncidents, getPages, patchCase } from "../lib/store";

const TEAM_CATEGORIES: Record<string, string[]> = { payments: ["payment"], auth: ["login_otp"], release: ["crash"], mobile: ["crash"] };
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
    let incidentId = getCase(c.caseId)?.links.incident;
    // Already paged for an open incident of the same kind (e.g. Sentinel paged before this complaint)? Don't page twice.
    if (!incidentId) {
      const open = Object.values(getIncidents()).find(
        (i) => i.status === "open" && TEAM_CATEGORIES[input.team]?.includes(i.category) && getPages().some((p) => p.team === input.team && (p.incidentId === i.id || i.caseIds.includes(p.caseId))),
      );
      if (open) {
        return { paged: false, alreadyPaged: true, team: input.team, incidentId: open.id, note: `${input.team} on-call is already handling ${open.id} (${open.title}). Join it with create_or_join_incident using clusterKey "${open.clusterKey}".` };
      }
    }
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
