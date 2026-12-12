/**
 * The numbers on Divya's Board and in the morning summary:
 * impact ranking, questions saved, time saved, and Sentinel's lead time.
 */
import { intakeHistory } from "./fixtures/operations";
import type { CaseRecord, Incident } from "./store";
import type { Severity } from "./types";

const SEVERITY_WEIGHT: Record<Severity, number> = { S0: 4, S1: 3, S2: 2, S3: 1 };

/** Sort key: severity first, then ₹ at risk, then people affected. Never arrival time. */
export function impactScore(x: { severity?: Severity; rupeesAtRisk: number; usersAffected: number }): number {
  return (x.severity ? SEVERITY_WEIGHT[x.severity] : 0) * 1e9 + x.rupeesAtRisk * 1e3 + x.usersAffected;
}

/** "Found 6 of 7 details without asking." */
export function questionsSavedLabel(c: CaseRecord): string {
  const found = c.fieldsFound.length;
  const total = found + c.fieldsMissing.length;
  if (total === 0) return "—";
  return `Found ${found} of ${total} details without asking`;
}

/**
 * Time saved: each case Sift settled with zero questions skipped one round trip to the reporter.
 * A round trip took ${intakeHistory.avgReporterReplyHours} hours on average last week (intake history).
 */
export function timeSaved(cases: CaseRecord[]): { roundTripsAvoided: number; hours: number; label: string } {
  const avoided = cases.filter((c) => c.fieldsFound.length > 0 && c.questionsAsked === 0).length;
  const hours = avoided * intakeHistory.avgReporterReplyHours;
  const label = hours >= 48 ? `~${(hours / 24).toFixed(1)} days of waiting saved` : `~${hours} hours of waiting saved`;
  return { roundTripsAvoided: avoided, hours, label };
}

/** How long before the first complaint Sentinel opened the incident (positive = earlier). */
export function sentinelLeadMinutes(i: Incident): number | null {
  if (i.openedBy !== "sentinel" || !i.firstComplaintAt) return null;
  return Math.round((Date.parse(i.firstComplaintAt) - Date.parse(i.openedAtStoryTime)) / 60_000);
}
