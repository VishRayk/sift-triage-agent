import { defineTool } from "eve/tools";
import { z } from "zod";
import { resolveCase } from "../lib/case-context";
import { addTimeline, patchCase, patchIssue } from "../lib/store";

export default defineTool({
  description: "Link this case to an existing issue as a duplicate or related report (instead of filing it again).",
  inputSchema: z.object({
    issueId: z.string(),
    relation: z.enum(["duplicate", "related"]),
    note: z.string(),
  }),
  async execute({ issueId, relation, note }, ctx) {
    const c = resolveCase(ctx);
    patchIssue(issueId, { linkedReports: [c.caseId] });
    patchCase(c.caseId, (x) => ({ ...x, links: { ...x.links, issue: issueId, duplicates: relation === "duplicate" ? [...(x.links.duplicates ?? []), issueId] : x.links.duplicates } }));
    addTimeline(c.caseId, `Linked to ${issueId} as ${relation}: ${note}`);
    return { linked: true, issueId, relation };
  },
});
