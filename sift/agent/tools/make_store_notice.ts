import { defineTool } from "eve/tools";
import { z } from "zod";
import { lintOutbound } from "../lib/guards";
import { addRecord, writeOut } from "../lib/store";

export default defineTool({
  description:
    "Make a printable notice for a store partner to put up for their customers (Malayalam + English), e.g. explaining late-night pricing " +
    "so customers stop arguing with the store's staff.",
  inputSchema: z.object({ storeId: z.string(), titleMalayalam: z.string(), textMalayalam: z.string(), titleEnglish: z.string(), textEnglish: z.string() }),
  async execute(n) {
    const problems = [...lintOutbound(n.textMalayalam, { maxQuestions: 0, language: "ml" }), ...lintOutbound(n.textEnglish, { maxQuestions: 0 })];
    if (problems.length) throw new Error(`Notice not written: ${problems.join("; ")}`);
    const md = `<!-- Printable notice for store ${n.storeId}. Malayalam is machine-generated: have a native speaker check it before printing. -->\n\n# ${n.titleMalayalam}\n\n${n.textMalayalam}\n\n---\n\n# ${n.titleEnglish}\n\n${n.textEnglish}\n\n_ChantaGo_\n`;
    const file = writeOut(`notices/${n.storeId}-notice.md`, md);
    addRecord("notices", { storeId: n.storeId, file });
    return { written: true, file };
  },
});
