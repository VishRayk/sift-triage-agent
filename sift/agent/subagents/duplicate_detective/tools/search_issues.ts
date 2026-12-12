import { defineTool } from "eve/tools";
import { z } from "zod";
import { getIssues } from "../../../lib/store";

export default defineTool({
  description: "Keyword search over the issue tracker (open and closed): title, body, labels and steps. Returns the best matches with status and fixedIn.",
  inputSchema: z.object({
    query: z.string().describe("Keywords, e.g. 'cart quantity resets resume'"),
    includeClosed: z.boolean().default(true),
  }),
  async execute({ query, includeClosed }) {
    const words = query.toLowerCase().split(/\W+/).filter((w) => w.length > 2);
    const scored = getIssues()
      .filter((i) => includeClosed || i.status === "open")
      .map((i) => {
        const hay = `${i.title} ${i.body} ${i.labels.join(" ")} ${(i.steps ?? []).join(" ")}`.toLowerCase();
        const score = words.reduce((s, w) => s + (hay.includes(w) ? 1 : 0), 0);
        return { score, issue: i };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
    return {
      matches: scored.map(({ score, issue }) => ({
        id: issue.id,
        title: issue.title,
        status: issue.status,
        resolution: issue.resolution,
        fixedIn: issue.fixedIn,
        closedAt: issue.closedAt,
        platform: issue.platform,
        labels: issue.labels,
        steps: issue.steps,
        matchedKeywords: score,
      })),
    };
  },
});
