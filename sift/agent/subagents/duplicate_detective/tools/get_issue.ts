import { defineTool } from "eve/tools";
import { z } from "zod";
import { getIssues } from "../../../lib/store";

export default defineTool({
  description: "Full details of one issue by ID, e.g. '#312'.",
  inputSchema: z.object({ id: z.string() }),
  async execute({ id }) {
    const issue = getIssues().find((i) => i.id === id || i.id === `#${id}`);
    return issue ? { found: true, issue } : { found: false };
  },
});
