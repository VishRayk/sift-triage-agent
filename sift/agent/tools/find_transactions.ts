import { defineTool } from "eve/tools";
import { z } from "zod";
import { orders, payments } from "../lib/fixtures/payments";
import { policies } from "../lib/fixtures/operations";
import { maskRrn } from "../lib/pii";
import { resolveCase } from "../lib/case-context";
import { getNow, patchCase } from "../lib/store";

export default defineTool({
  description:
    "Search the payment ledger and orders, so a frustrated customer never has to dig out an order ID. " +
    "Filter by customerId, amount (₹), a time to search around, the last 4 digits of a UPI reference, or an order ID. " +
    "Flags 'orphan' payments (money captured, no order created) and lists OTHER customers' orphan payments in the same hour, " +
    "who may not have complained. Also returns the documented refund policy to quote.",
  inputSchema: z.object({
    customerId: z.string().optional(),
    amount: z.number().optional().describe("Amount in rupees, e.g. 1240"),
    around: z.string().optional().describe("ISO time to search around; defaults to now"),
    windowHours: z.number().optional().describe("Search ± this many hours; default 24"),
    upiRefLast4: z.string().optional(),
    orderId: z.string().optional(),
  }),
  async execute(input, ctx) {
    const c = resolveCase(ctx);
    const center = input.around ? Date.parse(input.around) : getNow().getTime();
    const win = (input.windowHours ?? 24) * 3_600_000;
    const rows = payments.filter(
      (p) =>
        (!input.customerId || p.customerId === input.customerId) &&
        (input.amount === undefined || Math.abs(p.amount - input.amount) <= 1) &&
        (!input.upiRefLast4 || p.rrn?.endsWith(input.upiRefLast4)) &&
        (!input.orderId || p.orderId === input.orderId) &&
        Math.abs(Date.parse(p.createdAt) - center) <= win,
    );
    const view = (p: (typeof payments)[number]) => {
      const order = p.orderId ? orders.find((o) => o.id === p.orderId) : undefined;
      return {
        paymentId: p.id,
        customerId: p.customerId,
        amount: p.amount,
        method: p.method,
        upiRef: p.rrn ? maskRrn(p.rrn) : undefined,
        status: p.status,
        createdAt: p.createdAt,
        orderId: p.orderId,
        orderStatus: order?.status,
        deliveredAt: order?.deliveredAt,
        orphan: p.status === "captured" && p.orderId === null,
      };
    };
    const matches = rows.map(view);
    const orphans = matches.filter((m) => m.orphan);
    const others = orphans.length
      ? payments
          .filter(
            (p) =>
              p.status === "captured" &&
              p.orderId === null &&
              !orphans.some((o) => o.paymentId === p.id) &&
              orphans.some((o) => Math.abs(Date.parse(o.createdAt) - Date.parse(p.createdAt)) <= 3_600_000),
          )
          .map(view)
      : [];
    if (orphans.length) {
      const atRisk = [...orphans, ...others].reduce((s, p) => s + p.amount, 0);
      patchCase(c.caseId, (x) => ({ ...x, rupeesAtRisk: Math.max(x.rupeesAtRisk, atRisk), usersAffected: Math.max(x.usersAffected, new Set([...orphans, ...others].map((p) => p.customerId)).size) }));
    }
    return {
      matchQuality: matches.length === 1 ? "unique" : matches.length === 0 ? "none" : "multiple",
      matches,
      otherOrphanPaymentsSameHour: others,
      refundPolicyToQuote: policies.orphanPayment,
      note:
        others.length > 0
          ? `${others.length} other customer(s) were also charged without an order in the same hour. They may not have complained: consider notify_affected_customers.`
          : undefined,
    };
  },
});
