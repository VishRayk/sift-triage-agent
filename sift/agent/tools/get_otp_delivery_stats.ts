import { defineTool } from "eve/tools";
import { z } from "zod";
import { otpDelivery } from "../lib/fixtures/operations";

export default defineTool({
  description:
    "SMS OTP delivery rates by mobile network and region in 15-minute buckets. Use it to check whether OTPs are actually " +
    "failing, for whom, and since when (and whether other networks are fine).",
  inputSchema: z.object({
    carrier: z.string().optional(),
    region: z.enum(["north-kerala", "central-kerala", "south-kerala"]).optional(),
    from: z.string().optional().describe("ISO time, default 2026-12-11T20:00+05:30"),
    to: z.string().optional().describe("ISO time, default 2026-12-12T02:00+05:30"),
  }),
  async execute({ carrier, region, from, to }) {
    const a = from ? Date.parse(from) : 0;
    const b = to ? Date.parse(to) : Number.MAX_SAFE_INTEGER;
    const rows = otpDelivery.filter((x) => Date.parse(x.at) >= a && Date.parse(x.at) < b);
    const groups = new Map<string, { sent: number; delivered: number }>();
    for (const r of rows) {
      const k = `${r.carrier}|${r.region}`;
      const g = groups.get(k) ?? { sent: 0, delivered: 0 };
      g.sent += r.sent;
      g.delivered += r.delivered;
      groups.set(k, g);
    }
    const summary = [...groups.entries()].map(([k, g]) => {
      const [c, r] = k.split("|");
      return { carrier: c, region: r, sent: g.sent, delivered: g.delivered, deliveryRatePct: Math.round((g.delivered / g.sent) * 100) };
    });
    const detail = rows
      .filter((x) => (!carrier || x.carrier === carrier) && (!region || x.region === region))
      .map((x) => ({ at: x.at, carrier: x.carrier, region: x.region, deliveryRatePct: Math.round((x.delivered / x.sent) * 100) }));
    return { summaryByCarrierAndRegion: summary, buckets: carrier || region ? detail : undefined };
  },
});
