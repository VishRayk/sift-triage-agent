/**
 * Deterministic pre-check, run on every report before the model sees it.
 * Money and login problems "can't wait in a queue", so we don't rely on the model to notice them.
 * Covers English, Hinglish, Manglish (Malayalam in Latin letters) and Malayalam script.
 */

const MONEY_PATTERNS: Array<[RegExp, string]> = [
  [/₹\s?\d|\brs\.?\s?\d|\binr\b|\brupees?\b/i, "amount"],
  [/\brefund/i, "refund"],
  [/\b(debited|deducted|charged|double charged|money (gone|taken|cut))\b/i, "debited"],
  [/\b(payment|paid|upi|gpay|phonepe|paytm)\b/i, "payment"],
  [/\b(paisa|paise|paise?)\b|\b(cut|kat|kata) (ho )?(gaya|gya)\b|\bgaya\b.*₹|₹.*\bgaya\b/i, "hinglish-money"],
  [/\b(paisa|panam|cash) poyi\b|\bpanam\b/i, "manglish-money"],
  [/പണം|പൈസ|കാശ്|റീഫണ്ട്|പേയ്മെന്റ്/u, "malayalam-money"],
];

const AUTH_PATTERNS: Array<[RegExp, string]> = [
  [/\botp\b/i, "otp"],
  [/\b(log ?in|sign ?in|logged out|can'?t log|cannot log)\b/i, "login"],
  [/\botp varunnilla\b|\blogin aavunnilla\b/i, "manglish-otp"],
  [/ഒടിപി|ലോഗിൻ/u, "malayalam-login"],
];

export interface PreCheck {
  moneySuspected: boolean;
  authSuspected: boolean;
  signals: string[];
}

export function preCheck(text: string): PreCheck {
  const signals: string[] = [];
  for (const [re, tag] of MONEY_PATTERNS) if (re.test(text)) signals.push(`money:${tag}`);
  for (const [re, tag] of AUTH_PATTERNS) if (re.test(text)) signals.push(`auth:${tag}`);
  return {
    moneySuspected: signals.some((s) => s.startsWith("money:")),
    authSuspected: signals.some((s) => s.startsWith("auth:")),
    signals,
  };
}
