import { defineTool } from "eve/tools";
import { z } from "zod";
import { getCase, getIssues, getRecords } from "../lib/store";

export default defineTool({
  description: "Close the loop: issues whose fix has been released, and the reporters linked to them who haven't been told yet (with their language and channel).",
  inputSchema: z.object({}),
  async execute() {
    const told = new Set(getRecords("fix-notices").map((r) => `${r.issueId}:${r.caseId}`));
    const out = [];
    for (const issue of getIssues()) {
      const released = (issue as { releasedFixAt?: string }).releasedFixAt;
      if (!released) continue;
      for (const caseId of issue.linkedReports ?? []) {
        const c = getCase(caseId);
        if (!c || told.has(`${issue.id}:${caseId}`)) continue;
        out.push({ issueId: issue.id, title: issue.title, fixedIn: issue.fixedIn, caseId, channel: c.source, reporter: c.reporterLabel, language: c.language ?? "en" });
      }
    }
    return { toNotify: out };
  },
});
