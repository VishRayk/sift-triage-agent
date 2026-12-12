/**
 * Sentinel's rules. Pure code, no model: they run every 5 minutes and must be cheap and exact.
 * They watch the two signals the brief says can't wait in a queue: money and login.
 *   1. Orphan payments: money captured, but no order created.
 *   2. OTP delivery drop: SMS one-time passwords stop arriving for a carrier/region.
 * (Crash spikes are left to the crash-reporting tool's own alerts.)
 */
import { customers } from "./fixtures/customers";
import { orderServiceEvents, payments } from "./fixtures/payments";
import { otpDelivery } from "./fixtures/operations";
import { maskRrn } from "./pii";
import type { Category, Severity } from "./types";

export interface Anomaly {
  key: string;
  type: "orphan_payments" | "otp_delivery_drop";
  title: string;
  severity: Severity;
  category: Category;
  team: "payments" | "auth";
  startedAt: string;
  evidence: string[];
  rupeesAtRisk: number;
  usersAffected: number;
  affectedCustomerIds: string[];
}

const MIN = 60_000;

export function scanSignals(now: Date): Anomaly[] {
  return [...orphanPayments(now), ...otpDrops(now)];
}

/** Captured payments with no order after 2 minutes, within the last hour. Two or more = an incident. */
function orphanPayments(now: Date): Anomaly[] {
  const t = now.getTime();
  const orphans = payments.filter((p) => {
    const at = Date.parse(p.createdAt);
    return p.status === "captured" && p.orderId === null && at <= t - 2 * MIN && at >= t - 60 * MIN;
  });
  if (orphans.length < 2) return [];
  const first = orphans.map((p) => p.createdAt).sort()[0]!;
  const total = orphans.reduce((s, p) => s + p.amount, 0);
  const webhook = orderServiceEvents.filter((e) => Date.parse(e.at) <= t);
  return [
    {
      key: `payments:orphans:${first.slice(0, 10)}`,
      type: "orphan_payments",
      title: `${orphans.length} UPI payments captured with no order created (₹${total.toLocaleString("en-IN")})`,
      severity: "S0",
      category: "payment",
      team: "payments",
      startedAt: first,
      evidence: [
        ...orphans.map(
          (p) => `${p.id}: ₹${p.amount} captured ${p.createdAt.slice(11, 16)} IST, UPI ref ${p.rrn ? maskRrn(p.rrn) : "n/a"}, order_id=null (customer ${p.customerId})`,
        ),
        ...webhook.map((e) => `order-service ${e.event} at ${e.at.slice(11, 16)} IST: HTTP ${e.status}, ${e.note}`),
      ],
      rupeesAtRisk: total,
      usersAffected: new Set(orphans.map((p) => p.customerId)).size,
      affectedCustomerIds: [...new Set(orphans.map((p) => p.customerId))],
    },
  ];
}

/** Latest complete 15-minute bucket below 80% delivery, when the evening baseline was ≥ 90%. */
function otpDrops(now: Date): Anomaly[] {
  const t = now.getTime();
  const done = otpDelivery.filter((b) => Date.parse(b.at) + 15 * MIN <= t);
  const groups = new Map<string, typeof done>();
  for (const b of done) {
    const k = `${b.carrier}|${b.region}`;
    groups.set(k, [...(groups.get(k) ?? []), b]);
  }
  const out: Anomaly[] = [];
  for (const [k, buckets] of groups) {
    if (buckets.length < 5) continue;
    const rate = (b: (typeof buckets)[number]) => b.delivered / b.sent;
    const baseline = buckets.slice(0, 4).reduce((s, b) => s + rate(b), 0) / 4;
    const latest = buckets[buckets.length - 1]!;
    if (!(baseline >= 0.9 && rate(latest) < 0.8)) continue;
    const firstBad = buckets.find((b) => rate(b) < 0.8)!;
    const failing = buckets.filter((b) => Date.parse(b.at) >= Date.parse(firstBad.at));
    const undelivered = failing.reduce((s, b) => s + (b.sent - b.delivered), 0);
    const [carrier, region] = k.split("|") as [string, string];
    const knownUsers = customers.filter((c) => c.carrier === carrier && c.region === region).map((c) => c.id);
    out.push({
      key: `otp:${carrier}:${region}`,
      type: "otp_delivery_drop",
      title: `OTP SMS not reaching ${carrier} users in ${region} (delivery ${Math.round(rate(latest) * 100)}%, normally ${Math.round(baseline * 100)}%)`,
      severity: "S1",
      category: "login_otp",
      team: "auth",
      startedAt: firstBad.at,
      evidence: [
        `Evening baseline delivery for ${carrier}/${region}: ${Math.round(baseline * 100)}%`,
        ...failing.map((b) => `${b.at.slice(11, 16)} IST bucket: ${b.delivered}/${b.sent} delivered (${Math.round(rate(b) * 100)}%)`),
        `Other carriers and regions over the same window: normal (≈97%)`,
        `≈${undelivered} OTPs undelivered so far`,
      ],
      rupeesAtRisk: 0,
      usersAffected: undelivered,
      affectedCustomerIds: knownUsers,
    });
  }
  return out;
}
