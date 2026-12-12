/**
 * Personal-data masking. Enforced in code, not just requested in the prompt:
 * every lookup result passes through these helpers, and outbound messages are checked
 * with findUnmaskedPii() before they can be sent.
 */

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 6) return "•••";
  const local = digits.slice(-10);
  return `+91 ${local.slice(0, 2)}•••••${local.slice(-3)}`;
}

export function maskEmail(email: string): string {
  const [user, domain] = email.split("@");
  if (!user || !domain) return "•••";
  return `${user.slice(0, 2)}•••@${domain}`;
}

/** UPI reference numbers (RRN): show only the last 4 digits. */
export function maskRrn(rrn: string): string {
  return `••••${rrn.slice(-4)}`;
}

const PHONE_RE = /(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/g;
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const RRN_RE = /\b\d{12}\b/g;

export interface PiiFinding {
  kind: "phone" | "email" | "upi_reference";
  value: string;
}

/** Unmasked phone numbers, emails or 12-digit UPI references in free text. */
export function findUnmaskedPii(text: string): PiiFinding[] {
  const found: PiiFinding[] = [];
  for (const m of text.match(RRN_RE) ?? []) found.push({ kind: "upi_reference", value: m });
  for (const m of text.match(PHONE_RE) ?? []) {
    if (!found.some((f) => f.value.includes(m) || m.includes(f.value))) found.push({ kind: "phone", value: m });
  }
  for (const m of text.match(EMAIL_RE) ?? []) found.push({ kind: "email", value: m });
  return found;
}

/** Mask anything that looks like personal data in free text (used on report text shown to engineers). */
export function redactText(text: string): string {
  return text
    .replace(RRN_RE, (m) => maskRrn(m))
    .replace(PHONE_RE, (m) => maskPhone(m))
    .replace(EMAIL_RE, (m) => maskEmail(m));
}
