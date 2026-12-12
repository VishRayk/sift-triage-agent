/**
 * 🛰 Sentinel: catch money and login problems BEFORE anyone complains.
 * Every 5 minutes the anomaly rules run in plain code (no model call, so no cost when all is well).
 * Each NEW anomaly becomes a case on the intake channel, which runs like any report:
 * Sift opens the incident, pages on-call, writes the Incident Kit and drafts messages to affected customers.
 */
import { defineSchedule } from "eve/schedules";
import intake from "../channels/intake";
import { scanSignals } from "../lib/anomalies";
import { openSentinelCase } from "../lib/sentinel";
import { getNow, getSeenAnomalies } from "../lib/store";

export default defineSchedule({
  cron: "*/5 * * * *",
  async run({ to, waitUntil, appAuth }) {
    const now = getNow();
    const seen = getSeenAnomalies();
    for (const a of scanSignals(now)) {
      if (seen[a.key]) continue;
      const { caseId, threadId, message } = openSentinelCase(a, now);
      waitUntil(to(intake, { caseId, threadId }).send(message, { auth: appAuth, idempotencyKey: threadId, title: `${caseId} · Sentinel` }));
    }
  },
});
