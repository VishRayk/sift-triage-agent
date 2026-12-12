import { defineTool } from "eve/tools";
import { z } from "zod";
import { impactScore, questionsSavedLabel, sentinelLeadMinutes, timeSaved } from "../lib/impact";
import { getApprovals, getCases, getIncidents, getNow, getOutbox, getPages, getRecords, getTickets } from "../lib/store";

export default defineTool({
  description: "Everything on the queue right now, for the morning summary: cases by impact, incidents (with Sentinel lead time), approvals waiting, cases waiting on reporters for over 24h, and metrics.",
  inputSchema: z.object({}),
  async execute() {
    const now = getNow().getTime();
    const cases = Object.values(getCases()).filter((c) => c.source !== "sentinel" && c.source !== "desk");
    const incidents = Object.values(getIncidents());
    return {
      storyNow: getNow().toISOString(),
      reportsBySource: cases.reduce<Record<string, number>>((m, c) => ({ ...m, [c.source]: (m[c.source] ?? 0) + 1 }), {}),
      cases: cases
        .sort((a, b) => impactScore(b) - impactScore(a))
        .map((c) => ({ caseId: c.caseId, source: c.source, severity: c.severity, lane: c.lane, status: c.status, verdict: c.verdict ?? c.summary, rupeesAtRisk: c.rupeesAtRisk, questionsAsked: c.questionsAsked, questionsSaved: questionsSavedLabel(c), links: c.links })),
      incidents: incidents.map((i) => ({ id: i.id, title: i.title, severity: i.severity, openedBy: i.openedBy, sentinelLeadMinutes: sentinelLeadMinutes(i), reports: i.caseIds.length, rupeesAtRisk: i.rupeesAtRisk, usersAffected: i.usersAffected })),
      tickets: getTickets().map((t) => ({ id: t.id, title: t.title, severity: t.severity })),
      approvalsWaiting: getApprovals().filter((a) => a.status === "open").map((a) => ({ caseId: a.caseId, tool: a.toolName })),
      staleWaitingOnReporter: cases.filter((c) => c.status === "awaiting_reporter" && now - Date.parse(c.receivedAt) > 24 * 3_600_000).map((c) => c.caseId),
      pages: getPages().map((p) => ({ team: p.team, caseId: p.caseId, storyTime: p.storyTime })),
      messagesSent: getOutbox().length,
      productFeedback: getRecords("feedback").map((f) => f.summary),
      metrics: {
        questionsAsked: cases.reduce((s, c) => s + c.questionsAsked, 0),
        detailsFoundWithoutAsking: cases.reduce((s, c) => s + c.fieldsFound.length, 0),
        timeSaved: timeSaved(cases),
        reportsToEngineerItems: `${cases.length} → ${getTickets().length + incidents.length}`,
      },
    };
  },
});
