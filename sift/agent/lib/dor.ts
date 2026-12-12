/**
 * Definition of Ready: the essentials an engineer needs before a bug reaches them.
 * Used by the approval gate on file_bug_report (a report missing these is denied, with the reason),
 * and taught to the model in the bug-report-standard skill.
 */
import type { Category } from "./types";

export const UNIVERSAL_FIELDS = [
  "actual",
  "expected",
  "platform",
  "os_version",
  "app_version",
  "environment",
  "when",
  "scope",
  "evidence",
  "steps",
] as const;

export const CATEGORY_FIELDS: Record<Category, readonly string[]> = {
  payment: ["transaction", "ledger_state", "amount"],
  login_otp: ["carrier", "region", "otp_channel", "time_window", "delivery_status"],
  crash: ["build", "crash_group", "screen"],
  cart: ["account", "cart_snapshot", "items"],
  catalog: ["account", "items", "store"],
  pricing: ["store", "item", "timestamp", "shown_vs_expected", "pricing_rule"],
  other: [],
};

export function requiredFields(category: Category): string[] {
  return [...UNIVERSAL_FIELDS, ...CATEGORY_FIELDS[category]];
}

export interface Readiness {
  ready: boolean;
  required: string[];
  present: string[];
  /** Missing and explained in the report's missing[] list: allowed. */
  explainedGaps: string[];
  /** Missing and NOT explained: blocks filing. */
  unexplainedGaps: string[];
}

/**
 * A report is ready when every required field is either present, or listed in missing[]
 * with a reason (so engineers get "a clear note of what's missing" instead of silence).
 */
export function checkReadiness(category: Category, presentFields: string[], explainedMissing: string[]): Readiness {
  const required = requiredFields(category);
  const present = required.filter((f) => presentFields.includes(f));
  const gaps = required.filter((f) => !presentFields.includes(f));
  const explainedGaps = gaps.filter((f) => explainedMissing.includes(f));
  const unexplainedGaps = gaps.filter((f) => !explainedMissing.includes(f));
  return { ready: unexplainedGaps.length === 0, required, present, explainedGaps, unexplainedGaps };
}
