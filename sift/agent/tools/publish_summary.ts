import { defineTool } from "eve/tools";
import { z } from "zod";
import { getNow, writeOut } from "../lib/store";

export default defineTool({
  description: "Publish the morning queue summary for the QA lead (Markdown). Written to out/summaries/.",
  inputSchema: z.object({ markdown: z.string() }),
  async execute({ markdown }) {
    const day = new Date(getNow().getTime() + 5.5 * 3_600_000).toISOString().slice(0, 10);
    const file = writeOut(`summaries/morning-${day}.md`, markdown);
    return { published: true, file };
  },
});
