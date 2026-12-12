import { defineTool } from "eve/tools";
import { z } from "zod";
import { intakeHistory } from "../lib/fixtures/operations";
import { getCases, getOutbox } from "../lib/store";

export default defineTool({
  description: "For Intake Doctor: which details each report source keeps leaving out (last 7 days of history, plus questions Sift had to ask today).",
  inputSchema: z.object({}),
  async execute() {
    const cases = Object.values(getCases());
    const today: Record<string, { questionsAsked: number; missing: string[] }> = {};
    for (const c of cases) {
      if (c.source === "sentinel" || c.source === "desk") continue;
      const t = (today[c.source] ??= { questionsAsked: 0, missing: [] });
      t.questionsAsked += c.questionsAsked;
      t.missing.push(...c.fieldsMissing);
    }
    const questions = getOutbox().filter((m) => m.kind === "question").map((m) => ({ channel: m.channel, text: m.text }));
    return { history: intakeHistory, today, questionsAskedToday: questions };
  },
});
