/**
 * Unit tests for Sift's deterministic core (no model, no server).
 * Run: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { findUnmaskedPii, maskPhone, maskRrn, redactText } from "../agent/lib/pii";
import { preCheck } from "../agent/lib/money-detector";
import { compareVersions, regressionOrDuplicate } from "../agent/lib/semver";
import { concentration } from "../agent/lib/clusters";
import { scanSignals } from "../agent/lib/anomalies";
import { checkReadiness, requiredFields } from "../agent/lib/dor";
import { customers } from "../agent/lib/fixtures/customers";
import { catalog, pricingRules, shownPrices } from "../agent/lib/fixtures/operations";

const at = (hhmm: string, day = "2026-12-11") => new Date(`${day}T${hhmm}:00+05:30`);

test("PII: phone, email and UPI reference are masked and detected", () => {
  assert.equal(maskPhone("+919000001001"), "+91 90•••••001");
  assert.equal(maskRrn("634512987740"), "••••7740");
  const text = "Call me on +91 90000 01001 or arjun.mehta@example.com, UPI ref 634512987740";
  const kinds = findUnmaskedPii(text).map((f) => f.kind).sort();
  assert.deepEqual(kinds, ["email", "phone", "upi_reference"]);
  assert.deepEqual(findUnmaskedPii(redactText(text)), []);
});

test("Money/login pre-check catches the story's reports in every language", () => {
  assert.ok(preCheck("Payment cut ho gaya but order nahi hua!!! ₹1,240 gaya. Refund kab milega?").moneySuspected);
  assert.ok(preCheck("payment issue pls check").moneySuspected, "the understated report from the story");
  assert.ok(preCheck("Since the update I can't log in, OTP never comes.").authSuspected);
  assert.ok(preCheck("otp varunnilla, login aavunnilla").authSuspected);
  assert.ok(preCheck("പണം പോയി, ഓർഡർ വന്നില്ല").moneySuspected);
  const crash = preCheck("Checkout crashing on staging again.");
  assert.equal(crash.moneySuspected, false);
  assert.equal(crash.authSuspected, false);
});

test("Versions: regression vs duplicate is decided in code", () => {
  assert.equal(regressionOrDuplicate("4.8.2", "4.8.1").relation, "regression");
  assert.equal(regressionOrDuplicate("4.8.1", "4.8.1").relation, "regression");
  assert.equal(regressionOrDuplicate("4.8.0", "4.8.1").relation, "duplicate_needs_update");
  assert.equal(regressionOrDuplicate(undefined, "4.8.1").relation, "unknown_version");
  assert.equal(compareVersions("4.9.1-rc.4", "4.9.1-rc.3"), 1);
  assert.equal(compareVersions("4.9.1", "4.9.1-rc.4"), 1);
  assert.equal(compareVersions("v4.10.0", "4.9.9"), 1);
});

test("Clusters: the 14 OTP users share carrier + region, but NOT the app version", () => {
  const otp = customers.filter((c) => c.carrier === "VayuNet").map((c) => ({ caseId: c.id, customerId: c.id }));
  assert.equal(otp.length, 14);
  const r = concentration(otp);
  const dim = (d: string) => r.dimensions.find((x) => x.dimension === d)!;
  assert.equal(dim("carrier").share, 1);
  assert.equal(dim("region").share, 1);
  assert.ok(dim("appVersion").share < 0.9);
  assert.match(r.summary, /NOT the common factor/);
});

test("Sentinel: OTP drop is visible at 21:45, not at 21:30", () => {
  assert.equal(scanSignals(at("21:30")).length, 0);
  const s = scanSignals(at("21:45"));
  assert.equal(s.length, 1);
  assert.equal(s[0]!.key, "otp:VayuNet:north-kerala");
  assert.equal(s[0]!.startedAt.slice(11, 16), "21:30");
});

test("Sentinel: orphan payments — 3 by 23:50, all 4 (₹4,960) by 23:55, same key", () => {
  const p1 = scanSignals(at("23:50")).find((a) => a.type === "orphan_payments")!;
  assert.equal(p1.usersAffected, 3);
  assert.equal(p1.rupeesAtRisk, 980 + 1560 + 1240);
  const p2 = scanSignals(at("23:55")).find((a) => a.type === "orphan_payments")!;
  assert.equal(p2.usersAffected, 4);
  assert.equal(p2.rupeesAtRisk, 4960);
  assert.equal(p1.key, p2.key);
  assert.ok(p2.evidence.every((e) => !/\d{12}/.test(e)), "UPI references are masked");
  assert.ok(p2.evidence.some((e) => e.includes("502")), "root-cause evidence included");
});

test("Definition of Ready: gaps must be filled or explained", () => {
  const all = requiredFields("payment");
  assert.ok(checkReadiness("payment", all, []).ready);
  const withoutSteps = all.filter((f) => f !== "steps");
  assert.equal(checkReadiness("payment", withoutSteps, []).ready, false);
  assert.ok(checkReadiness("payment", withoutSteps, ["steps"]).ready);
});

test("Pricing fixture: Kayalvaram's late-night prices match the rule (working as designed)", () => {
  const rule = pricingRules[0]!;
  for (const { sku, shown } of shownPrices.items) {
    const item = catalog.find((c) => c.sku === sku)!;
    const expected = rule.categories.includes(item.category) ? Math.round(item.basePrice * (1 + rule.upliftPct / 100)) : item.basePrice;
    assert.equal(shown, expected, sku);
  }
});

test("Outbound guard: refund timelines without 'usually' are promises; hedged policy quotes are fine", async () => {
  const { lintOutbound } = await import("../agent/lib/guards");
  const promise = "Please rest assured that the amount will be automatically reversed to your original payment method within 5–7 working days.";
  assert.ok(lintOutbound(promise, { maxQuestions: 0 }).some((p) => p.includes("refund timeline")));
  const hedged = "Such amounts are usually reversed to your original payment method within 5–7 working days.";
  assert.deepEqual(lintOutbound(hedged, { maxQuestions: 0 }), []);
  assert.ok(lintOutbound("Your payment PAY-7781 was found.", { maxQuestions: 0 }).some((p) => p.includes("internal IDs")));
  assert.ok(lintOutbound("Kal tak aapka refund aa jayega.", { maxQuestions: 0 }).length > 0);
});

test("Reply language is checked against what the reporter wrote", async () => {
  const { requiredReplyLanguage, languageMismatch } = await import("../agent/lib/guards");
  const req = requiredReplyLanguage("Payment cut ho gaya but order nahi hua!!! ₹1,240 gaya. Refund kab milega?");
  assert.equal(req, "hinglish");
  assert.ok(languageMismatch(req, "We are sorry for the trouble. Your payment of ₹1,240 was debited."));
  assert.equal(languageMismatch(req, "Aapka ₹1,240 ka payment humein mil gaya hai, team dekh rahi hai."), undefined);
  assert.equal(requiredReplyLanguage("Prices are wrong in your app"), undefined, "English reports may get the preferred language");
  assert.equal(languageMismatch(requiredReplyLanguage("OTP varunnilla"), "ഒടിപി ഉടൻ ലഭിക്കും"), undefined, "Manglish reporter may get Malayalam script");
});

test("'as per our policy' does not excuse a refund-date promise", async () => {
  const { lintOutbound } = await import("../agent/lib/guards");
  const draft = "Our team is already looking into this, and any amount where an order wasn't created will be automatically refunded within 5-7 business days as per our policy.";
  assert.ok(lintOutbound(draft, { maxQuestions: 0 }).some((p) => p.includes("refund timeline")));
  assert.deepEqual(lintOutbound("As per our policy, such amounts are usually refunded within 5-7 business days.", { maxQuestions: 0 }), []);
});

test("Replies don't mix scripts (Devanagari inside Hinglish or Malayalam)", async () => {
  const { lintOutbound } = await import("../agent/lib/guards");
  assert.ok(lintOutbound("Aap ise Account → Help → Payments mein track kar सकते hain.", { maxQuestions: 0, language: "hinglish" }).some((p) => p.includes("Devanagari")));
  assert.ok(lintOutbound("नमस्कारം ജോസഫ്, വിലകൾ ശരിയാണ്.", { maxQuestions: 0, language: "ml" }).some((p) => p.includes("Devanagari")));
  assert.deepEqual(lintOutbound("Aap ise Account → Help → Payments mein track kar sakte hain.", { maxQuestions: 0, language: "hinglish" }), []);
});

test("Replies never name another company's app", async () => {
  const { lintOutbound } = await import("../agent/lib/guards");
  assert.ok(lintOutbound('The screenshot appears to be from another app ("BasketBee"), easy to mix up!', { maxQuestions: 1 }).some((p) => p.includes("another company's app")));
  assert.deepEqual(lintOutbound("The screenshot looks like it's from another app, easy to mix up! Could you share your ChantaGo cart?", { maxQuestions: 1 }), []);
});
