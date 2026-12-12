import { defineTool } from "eve/tools";
import { z } from "zod";
import { addRecord, writeOut } from "../lib/store";

export default defineTool({
  description:
    "Propose upstream fixes so reports arrive complete (Intake Doctor). Each fix names the source, the problem, the evidence (numbers) and the concrete change. " +
    "Optionally include a GitHub issue-form template (YAML) for bug reports. Proposals only: the QA lead reviews them on the Board.",
  inputSchema: z.object({
    fixes: z.array(z.object({ source: z.string(), problem: z.string(), evidence: z.string(), fix: z.string() })).min(1),
    githubIssueTemplateYaml: z.string().optional(),
  }),
  async execute({ fixes, githubIssueTemplateYaml }) {
    for (const f of fixes) addRecord("proposals", f);
    const md = `# Intake Doctor: proposed fixes\n\n${fixes.map((f, i) => `## ${i + 1}. ${f.source}: ${f.problem}\n\n**Evidence:** ${f.evidence}\n\n**Fix:** ${f.fix}\n`).join("\n")}`;
    const files = [writeOut("intake-fixes/README.md", md)];
    if (githubIssueTemplateYaml) files.push(writeOut("intake-fixes/.github/ISSUE_TEMPLATE/bug_report.yml", githubIssueTemplateYaml));
    return { proposed: fixes.length, files };
  },
});
