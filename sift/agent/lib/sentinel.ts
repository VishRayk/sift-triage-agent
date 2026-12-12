/**
 * Turn a Sentinel anomaly into a triage case + the message Sift receives.
 * Shared by the sentinel schedule and the evals.
 */
import type { Anomaly } from "./anomalies";
import { markAnomalySeen, newCaseId, upsertCase } from "./store";

export function openSentinelCase(a: Anomaly, now: Date, caseIdPrefix = "SENT"): { caseId: string; threadId: string; message: string } {
  const caseId = newCaseId(caseIdPrefix);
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
    a.type === "orphan_payments"
      ? `affected customers (none has complained): ${a.affectedCustomerIds.join(", ")}`
      : `known affected customers: ${a.affectedCustomerIds.length}`,
    `evidence:`,
    ...a.evidence.map((e) => `- ${e}`),
    ``,
    `Do: escalate_to_oncall (${a.team}), create_or_join_incident with clusterKey "${a.key}", generate_incident_kit.` +
      (a.type === "orphan_payments" ? ` Then draft notify_affected_customers for the affected customers (the QA lead approves).` : ``) +
      ` There is no reporter to reply to. End with a desk note.`,
  ].join("\n");
  return { caseId, threadId, message };
}
