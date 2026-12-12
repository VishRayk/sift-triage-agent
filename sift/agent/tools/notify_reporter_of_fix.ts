import { defineTool } from "eve/tools";
import { z } from "zod";
import { outboundGuard } from "../lib/guards";
import { addOutbox, addRecord, addTimeline, getCase } from "../lib/store";

const input = z.object({
  caseId: z.string(),
  issueId: z.string(),
  text: z.string().describe("Tell them it's fixed and which version to update to. Thank them. In their language."),
  language: z.enum(["en", "hinglish", "manglish", "ml", "hi"]),
});
type Input = z.infer<typeof input>;

export default defineTool({
  description: "Tell one original reporter that their bug is fixed (close the loop). Checked like every outbound message; no approval needed.",
  inputSchema: input,
  approval: outboundGuard<Input>((i) => i.text, (i) => ({ maxQuestions: 0, language: i.language })),
  async execute({ caseId, issueId, text, language }) {
    const c = getCase(caseId);
    if (!c) throw new Error(`No case ${caseId}.`);
    const msg = addOutbox({ caseId, channel: c.source, to: c.reporterLabel, kind: "fix_notice", language, text, questions: 0 }, `${issueId}:${caseId}:fixed`);
    addRecord("fix-notices", { issueId, caseId });
    addTimeline(caseId, `Told the reporter ${issueId} is fixed`);
    return { sent: true, messageId: msg.id };
  },
});
