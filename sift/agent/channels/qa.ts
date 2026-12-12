/**
 * Divya's Board: the QA lead's console.
 *
 *   GET  /eve/v1/qa/board                 the Board (one HTML page)
 *   GET  /eve/v1/qa/state                 everything the Board shows, as JSON
 *   POST /eve/v1/qa/respond               approve / deny a pending approval   { sessionId, interactionId, decision }
 *   POST /eve/v1/qa/clock                 set the demo clock (story time)     { now }
 *   POST /eve/v1/qa/issues/:id/fixed      mark an issue fixed and released    { version }
 *
 * Answers are sent as the QA lead's identity, so the tools' `qaLeadOnly` response policy accepts them.
 * Optional auth: set QA_CONSOLE_TOKEN and send it as a bearer token (the Board asks for it once).
 */
import { defineChannel, GET, POST } from "eve/channels";
import { QA_LEAD } from "../lib/brand";
import { BOARD_HTML } from "../lib/board-html";
import { impactScore, questionsSavedLabel, sentinelLeadMinutes, timeSaved } from "../lib/impact";
import {
  getApprovals,
  getCases,
  getIncidents,
  getNow,
  getOutbox,
  getPages,
  getRecords,
  getTickets,
  patchIssue,
  setNow,
  upsertApproval,
} from "../lib/store";

function authorized(req: Request): boolean {
  const token = process.env.QA_CONSOLE_TOKEN;
  return !token || req.headers.get("authorization") === `Bearer ${token}`;
}

const QA_AUTH = {
  authenticator: "qa-console",
  principalType: "user" as const,
  principalId: QA_LEAD.principalId,
  attributes: { role: QA_LEAD.role, name: QA_LEAD.name },
};

function state() {
  const cases = Object.values(getCases());
  const incidents = Object.values(getIncidents()).map((i) => ({ ...i, sentinelLeadMinutes: sentinelLeadMinutes(i) }));
  const ts = timeSaved(cases.filter((c) => c.source !== "sentinel"));
  const reportCases = cases.filter((c) => c.source !== "sentinel" && c.source !== "desk");
  return {
    storyNow: getNow().toISOString(),
    metrics: {
      reportsIn: reportCases.length,
      engineerItems: getTickets().length + incidents.length,
      incidents: incidents.length,
      incidentsBySentinel: incidents.filter((i) => i.openedBy === "sentinel").length,
      bestSentinelLeadMinutes: Math.max(0, ...incidents.map((i) => i.sentinelLeadMinutes ?? 0)),
      rupeesAtRisk: incidents.reduce((s, i) => s + i.rupeesAtRisk, 0),
      questionsAsked: reportCases.reduce((s, c) => s + c.questionsAsked, 0),
      detailsFoundWithoutAsking: reportCases.reduce((s, c) => s + c.fieldsFound.length, 0),
      timeSaved: ts,
      pendingApprovals: getApprovals().filter((a) => a.status === "open").length,
    },
    cases: cases
      .map((c) => ({ ...c, text: undefined, questionsSaved: questionsSavedLabel(c), impact: impactScore(c) }))
      .sort((a, b) => b.impact - a.impact),
    incidents,
    approvals: getApprovals().filter((a) => a.status === "open"),
    pages: getPages(),
    tickets: getTickets().map((t) => ({ id: t.id, caseId: t.caseId, title: t.title, severity: t.severity, category: t.category, createdAt: t.createdAt })),
    outbox: getOutbox(),
    feedback: getRecords("feedback"),
    intakeFixes: getRecords("proposals"),
    notices: getRecords("notices"),
    regressionTests: getRecords("regression-tests"),
  };
}

export default defineChannel({
  routes: [
    GET("/eve/v1/qa/board", async () => new Response(BOARD_HTML, { headers: { "content-type": "text/html; charset=utf-8" } })),

    GET("/eve/v1/qa/state", async (req) => {
      if (!authorized(req)) return new Response("unauthorized", { status: 401 });
      return Response.json(state());
    }),

    POST("/eve/v1/qa/respond", async (req, { attachSession }) => {
      if (!authorized(req)) return new Response("unauthorized", { status: 401 });
      const body = (await req.json()) as { sessionId: string; interactionId: string; decision: "approve" | "deny" };
      if (!body.sessionId || !body.interactionId || !["approve", "deny"].includes(body.decision)) {
        return Response.json({ error: "Need sessionId, interactionId and decision (approve|deny)." }, { status: 400 });
      }
      const delivery = await attachSession(body.sessionId).respond([{ interactionId: body.interactionId, optionId: body.decision }], { auth: QA_AUTH });
      upsertApproval({ sessionId: body.sessionId, interactionId: body.interactionId, openedAt: new Date().toISOString(), status: "settled", decision: body.decision });
      return Response.json({ submitted: true, decision: body.decision, delivery }, { status: 202 });
    }),

    POST("/eve/v1/qa/clock", async (req) => {
      if (!authorized(req)) return new Response("unauthorized", { status: 401 });
      const { now } = (await req.json()) as { now: string };
      if (!now || Number.isNaN(Date.parse(now))) return Response.json({ error: "Need { now: ISO time }" }, { status: 400 });
      setNow(now);
      return Response.json({ storyNow: getNow().toISOString() });
    }),

    POST("/eve/v1/qa/issues/:id/fixed", async (req, { params }) => {
      if (!authorized(req)) return new Response("unauthorized", { status: 401 });
      const { version } = (await req.json()) as { version: string };
      const id = String(params.id).startsWith("#") ? String(params.id) : `#${params.id}`;
      patchIssue(id, { status: "closed", resolution: "fixed", fixedIn: version, releasedFixAt: new Date().toISOString() });
      return Response.json({ issueId: id, fixedIn: version });
    }),
  ],
});
