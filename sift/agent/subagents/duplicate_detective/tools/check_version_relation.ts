import { defineTool } from "eve/tools";
import { z } from "zod";
import { getIssues } from "../../../lib/store";
import { regressionOrDuplicate } from "../../../lib/semver";

export default defineTool({
  description: "Decide, in code, whether a report on `reporterVersion` is a regression of a closed issue or a duplicate that just needs an update.",
  inputSchema: z.object({ issueId: z.string(), reporterVersion: z.string().optional() }),
  async execute({ issueId, reporterVersion }) {
    const issue = getIssues().find((i) => i.id === issueId);
    if (!issue) return { decided: false, reason: `No issue ${issueId}` };
    if (!issue.fixedIn) return { decided: false, reason: `${issueId} has no fixedIn version (status ${issue.status}).` };
    const v = regressionOrDuplicate(reporterVersion, issue.fixedIn);
    return { decided: v.relation !== "unknown_version", relation: v.relation, explanation: v.explanation, fixedIn: issue.fixedIn, issueStatus: issue.status };
  },
});
