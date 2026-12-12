/** Rough language/register detection for picking a reply language in code (the model mirrors language itself). */
export type ReplyLanguage = "en" | "hinglish" | "manglish" | "ml";

export function detectLanguage(text: string): ReplyLanguage {
  const letters = text.replace(/[^\p{L}]/gu, "");
  const malayalam = (text.match(/[ഀ-ൿ]/g) ?? []).length;
  if (letters.length && malayalam / letters.length > 0.3) return "ml";
  if (/\b(varunnilla|aavunnilla|pattunnilla|illa|ningal|ente|aanu|cheyyan|kazhinjathinu|kitti|poyi)\b/i.test(text)) return "manglish";
  if (/\b(hai|nahi|nahin|kya|gaya|gya|kab|mera|meri|aapka|kar|raha|rahi|ho gaya|milega)\b/i.test(text)) return "hinglish";
  return "en";
}
