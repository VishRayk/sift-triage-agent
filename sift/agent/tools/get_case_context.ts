import { defineTool } from "eve/tools";
import { z } from "zod";
import { resolveCase } from "../lib/case-context";
import { getIncidents, getNow } from "../lib/store";
import { redactText } from "../lib/pii";

export default defineTool({
  description:
    "The current triage case: the report as received (source, reporter, text, attachments, metadata, money/login flags), what has been done so far, " +
    "and every OPEN incident (with its clusterKey). Check the open incidents before creating a new one: Sentinel may already have opened it.",
  inputSchema: z.object({}),
  async execute(_input, ctx) {
    const c = resolveCase(ctx);
    const incidents = Object.values(getIncidents())
      .filter((i) => i.status === "open")
      .map((i) => ({ id: i.id, clusterKey: i.clusterKey, title: i.title, severity: i.severity, category: i.category, openedBy: i.openedBy, openedAtStoryTime: i.openedAtStoryTime, cases: i.caseIds.length, rupeesAtRisk: i.rupeesAtRisk }));
    return {
      storyNow: getNow().toISOString(),
      case: { ...c, text: c.text ? redactText(c.text) : undefined },
      openIncidents: incidents,
    };
  },
});
