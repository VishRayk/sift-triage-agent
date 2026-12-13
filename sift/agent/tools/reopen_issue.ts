import { defineTool } from "eve/tools";
import { z } from "zod";
import { resolveCase } from "../lib/case-context";
import { qaLeadOnly } from "../lib/guards";
import { regressionOrDuplicate } from "../lib/semver";
import { addTimeline, getIssues, patchCase, patchIssue } from "../lib/store";

const input = z.object({
  issueId: z.string(),
  reporterVersion: z.string().describe("The app version the new report came from"),
  reason: z.string(),
  evidence: z.array(z.string()),
});
type Input = z.infer<typeof input>;

export default defineTool({
  description:
    "Reopen an issue that was closed as fixed, because a new report shows the bug is back (a regression). " +
    "Code checks the version first: only allowed when the reporter is on the fixed version or later. Then the QA lead approves.",
  inputSchema: input,
  approval: {
    request: ({ toolInput }) => {
      if (!toolInput) return "not-applicable";
      const r = toolInput as unknown as Input;
      const issue = getIssues().find((i) => i.id === r.issueId);
      if (!issue) return { type: "denied", reason: `No issue ${r.issueId}.` };
      if (issue.status !== "closed" || !issue.fixedIn) return { type: "denied", reason: `${r.issueId} is not closed as fixed, so there is nothing to reopen.` };
      const v = regressionOrDuplicate(r.reporterVersion, issue.fixedIn);
      if (v.relation !== "regression") return { type: "denied", reason: `Not a regression: ${v.explanation} Link it as a duplicate and ask the reporter to update instead.` };
      return "user-approval";
    },
    prompt: ({ input }) => `Reopen ${input.issueId} as a regression? Reporter on ${input.reporterVersion}. ${input.reason}`,
    response: qaLeadOnly,
  },
  async execute(r, ctx) {
    const c = resolveCase(ctx);
    patchIssue(r.issueId, { status: "open", resolution: undefined, reopenedAt: new Date().toISOString(), reopenEvidence: { reporterVersion: r.reporterVersion, reason: r.reason, evidence: r.evidence }, linkedReports: [c.caseId] });
    patchCase(c.caseId, (x) => ({ ...x, status: "filed", lane: x.lane ?? "engineer_ready", verdict: x.verdict ?? `Regression of ${r.issueId} (reporter on ${r.reporterVersion})`, links: { ...x.links, issue: r.issueId } }));
    addTimeline(c.caseId, `Reopened ${r.issueId} (regression in ${r.reporterVersion})`);
    return { reopened: true, issueId: r.issueId };
  },
});
