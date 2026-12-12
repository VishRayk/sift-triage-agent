/**
 * 🛰 Sentinel: catch money and login problems BEFORE anyone complains.
 * Every 5 minutes the anomaly rules run in plain code (no model call, so no cost when all is well).
 * Each NEW anomaly becomes a case on the intake channel, which runs like any report:
 * Sift opens the incident, pages on-call, writes the Incident Kit and drafts messages to affected customers.
 */
import { defineSchedule } from "eve/schedules";
import intake from "../channels/intake";
import { scanSignals } from "../lib/anomalies";
import { getNow, getSeenAnomalies, markAnomalySeen, newCaseId, upsertCase } from "../lib/store";

export default defineSchedule({
  cron: "*/5 * * * *",
  async run({ to, waitUntil, appAuth }) {
    const now = getNow();
    const seen = getSeenAnomalies();
    for (const a of scanSignals(now)) {
      if (seen[a.key]) continue;
      const caseId = newCaseId("SENT");
      const threadId = `sentinel:${a.key}`;
      upsertCase({
        caseId,
        reportId: threadId,
        threadId,
        source: "sentinel",
        reporterLabel: "Sentinel (no complaint yet)",
        receivedAt: now.toISOString(),
        summary: a.title,
        textPreview: a.title,
        text: a.evidence.join("\n"),
        flags: { moneySuspected: a.type === "orphan_payments", authSuspected: a.type === "otp_delivery_drop", signals: [`sentinel:${a.type}`] },
        status: "new",
        lane: "money_trust",
        category: a.category,
        severity: a.severity,
        fieldsFound: [],
        fieldsMissing: [],
        questionsAsked: 0,
        rupeesAtRisk: a.rupeesAtRisk,
        usersAffected: a.usersAffected,
        links: {},
        timeline: [{ at: new Date().toISOString(), event: `Sentinel detected: ${a.title}` }],
      });
      markAnomalySeen(a.key, { firstSeenStoryTime: now.toISOString() });
      const message = [
        `🛰 Sentinel alert: NO customer has complained yet.`,
        `case: ${caseId}`,
        `story time: ${now.toISOString()}`,
        `anomaly: ${a.title}`,
        `clusterKey: ${a.key}   severity: ${a.severity}   on-call team: ${a.team}`,
        `started: ${a.startedAt}`,
        `₹ at risk: ${a.rupeesAtRisk}   people affected: ${a.usersAffected}`,
        a.type === "orphan_payments" ? `affected customers (none has complained): ${a.affectedCustomerIds.join(", ")}` : `known affected customers: ${a.affectedCustomerIds.length}`,
        `evidence:`,
        ...a.evidence.map((e) => `- ${e}`),
        ``,
        `Do: escalate_to_oncall (${a.team}), create_or_join_incident with clusterKey "${a.key}", generate_incident_kit.` +
          (a.type === "orphan_payments" ? ` Then draft notify_affected_customers for the affected customers (the QA lead approves).` : ``) +
          ` There is no reporter to reply to. End with a desk note.`,
      ].join("\n");
      waitUntil(to(intake, { caseId, threadId }).send(message, { auth: appAuth, idempotencyKey: threadId, title: `${caseId} · Sentinel` }));
    }
  },
});
