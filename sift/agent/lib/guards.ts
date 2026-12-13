/**
 * Gates that block a tool call before it runs. In eve, hooks only observe (they run after
 * events are recorded), so gates live in approval policies. A denied call returns a reason
 * the model can act on: it rewrites the message or fills the gap, then tries again.
 */
import type { ApprovalPolicy, ApprovalResponsePolicy } from "eve/tools/approval";
import { OTHER_APPS, QA_LEAD } from "./brand";
import { detectLanguage } from "./language";
import { findUnmaskedPii } from "./pii";
import { getCases, getOutbox } from "./store";

// ─── Outbound message lint ───────────────────────────────────────────────────

// Only real hedges count. "as per our policy" does NOT turn "will be refunded within 5–7 days" into a non-promise.
const HEDGE = /\b(usually|typically|generally|normally)\b|aam taur par|aksar|saadharanayi|സാധാരണയായി/i;

const PROMISE_PATTERNS: Array<[RegExp, string]> = [
  [/\b(refund|money|amount|paisa|paise)\b[^.!?\n]{0,100}\b(today|tonight|tomorrow|within \d+(\s*[–-]\s*\d+)?\s*(working |business )?(hours?|hrs?|days?|minutes?)|by (monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|tonight|end of (the )?day))\b/i, "a refund timeline"],
  [/\b(will|shall|'ll) (be )?(\w+ )?(credited|refunded|reversed|returned)\b[^.!?\n]{0,80}\b(today|tonight|tomorrow|in \d+|within \d+)/i, "a refund timeline"],
  [/\b(kal|aaj|parso) (tak )?(aapka |aapke |apka )?(refund|paisa|paise|amount)\b|\b(refund|paisa|paise)\b[^.!?\n]{0,30}\b(kal|aaj) (tak )?(mil|aa|wapas)/i, "a refund timeline (Hinglish)"],
  [/\b(will|shall|'ll) be fixed\b[^.!?\n]{0,30}\b(today|tonight|tomorrow|by|within|in \d+|this week)\b|\bfix (is )?(going live|shipping|coming|releasing) (today|tonight|tomorrow|this week)\b/i, "a fix date"],
  [/\b(we('ll| will)|i('ll| will)) (give|credit|send|add) (you )?(a )?(cashback|voucher|coupon|compensation|free delivery|discount)/i, "compensation"],
  [/\b(never|won'?t|will not) happen again\b|\bguarantee(d)?\b/i, "a guarantee"],
];

export interface LintOptions {
  maxQuestions: number;
  language?: string;
  publicAudience?: boolean;
}

export function countQuestions(text: string): number {
  return (text.match(/\?/g) ?? []).length;
}

export function lintOutbound(text: string, opts: LintOptions): string[] {
  const problems: string[] = [];
  const pii = findUnmaskedPii(text);
  if (pii.length) problems.push(`it contains unmasked personal data (${[...new Set(pii.map((p) => p.kind))].join(", ")})`);
  for (const sentence of text.split(/(?<=[.!?\n])\s+/)) {
    if (HEDGE.test(sentence)) continue;
    for (const [re, what] of PROMISE_PATTERNS) {
      if (re.test(sentence)) {
        problems.push(`it promises ${what} ("${sentence.trim().slice(0, 80)}"); quote the policy with "usually" instead, or say the team will update them`);
        break;
      }
    }
  }
  const q = countQuestions(text);
  if (q > opts.maxQuestions) problems.push(`it asks ${q} questions (limit ${opts.maxQuestions}); ask only what can't be looked up`);
  if (opts.language === "ml") {
    const letters = text.replace(/[^\p{L}]/gu, "");
    const malayalam = (text.match(/[ഀ-ൿ]/g) ?? []).length;
    if (letters.length > 0 && malayalam / letters.length < 0.3) problems.push("the reporter wrote in Malayalam script, but the reply isn't in Malayalam");
  }
  const named = OTHER_APPS.filter((a) => text.toLowerCase().includes(a.toLowerCase()));
  if (named.length) problems.push(`it names another company's app (${named.join(", ")}); say "another app" instead`);
  if (opts.language !== "hi" && /[\u0900-\u097F]/.test(text)) {
    problems.push("it mixes in Devanagari (Hindi-script) characters; write the whole message in one script (Hinglish is written in English letters)");
  }
  if ((opts.language === "hinglish" || opts.language === "manglish") && detectLanguage(text) !== opts.language) {
    problems.push(`the reporter wrote in ${opts.language === "hinglish" ? "Hinglish" : "Manglish (Malayalam in English letters)"}, but the reply isn't; write it the way they wrote`);
  }
  if (/\b(C\d{4}|PAY-\d+|(CASE|SENT|DESK|EVAL|EVALSENT|INC)-\d+)\b/.test(text)) {
    problems.push("it contains internal IDs (customer, payment, case or incident IDs); refer to the amount, time or order instead");
  }
  if (opts.publicAudience && /\bORD-\d+\b/.test(text)) {
    problems.push("a public reply must not contain order IDs");
  }
  return problems;
}

/** Approval policy: deny (with the reason) when the message fails the lint; otherwise continue. */
export function outboundGuard<T extends Record<string, unknown>>(
  getText: (input: T) => string | undefined,
  opts: (input: T) => LintOptions,
  thenStatus: "not-applicable" | "user-approval" = "not-applicable",
): ApprovalPolicy<T> {
  return ({ toolInput }) => {
    if (!toolInput) return "not-applicable";
    const input = toolInput as unknown as T;
    const text = getText(input) ?? "";
    const problems = lintOutbound(text, opts(input));
    if (problems.length) {
      return { type: "denied", reason: `Not sent: ${problems.join("; ")}. Rewrite the message and call the tool again.` };
    }
    return thenStatus;
  };
}

// ─── Who may approve ─────────────────────────────────────────────────────────

/**
 * Only the QA lead approves public, final or "won't fix" actions. Anyone may deny (dismiss).
 * A desk user answering their own TUI session's prompt is allowed (that's Divya at her desk).
 */
export const qaLeadOnly: ApprovalResponsePolicy = ({ request, response }) => {
  if (response.decision === "deny") return { status: "allowed" };
  const p = response.principal;
  const role = (p?.attributes as Record<string, unknown> | undefined)?.role;
  if (p?.principalId === QA_LEAD.principalId || role === QA_LEAD.role) return { status: "allowed" };
  const r = request.principal;
  if (r && p && r.principalType === "user" && r.authenticator === p.authenticator && r.principalId === p.principalId) {
    return { status: "allowed" };
  }
  return { status: "rejected", reason: `Only the QA lead (${QA_LEAD.name}) can approve this.` };
};

/**
 * The reply language the REPORT demands, detected in code from what the reporter wrote
 * (not from the language the model claims it used). English reports may get the customer's preferred language.
 */
export function requiredReplyLanguage(reportText: string | undefined): "hinglish" | "manglish" | "ml" | undefined {
  if (!reportText) return undefined;
  const lang = detectLanguage(reportText);
  return lang === "en" ? undefined : lang;
}

export function languageMismatch(required: ReturnType<typeof requiredReplyLanguage>, reply: string): string | undefined {
  if (!required) return undefined;
  const got = detectLanguage(reply);
  const ok = required === "manglish" ? got === "manglish" || got === "ml" : got === required;
  if (ok) return undefined;
  const name = { hinglish: "Hinglish", manglish: "Manglish (Malayalam in English letters)", ml: "Malayalam script" }[required];
  return `the reporter wrote in ${name}, so the reply must be in ${name} too`;
}

/**
 * Reporters are answered before anything waits on the QA lead: an approval pauses the turn, and the
 * reporter shouldn't wait hours for Divya. Returns a denial reason if this session's case has a reporter
 * who hasn't been replied to yet (Sentinel cases have no reporter).
 */
export function replyFirstReason(sessionId: string): string | undefined {
  const c = Object.values(getCases()).find((x) => x.sessionId === sessionId);
  if (!c || c.source === "sentinel" || c.source === "desk" || c.replyChannel === "public_only") return undefined;
  const answered = getOutbox().some((m) => m.caseId === c.caseId && (m.kind === "reply" || m.kind === "question"));
  return answered ? undefined : "Reply to the reporter first (message_reporter), then request this: an approval pauses the turn and the reporter shouldn't wait for it.";
}
