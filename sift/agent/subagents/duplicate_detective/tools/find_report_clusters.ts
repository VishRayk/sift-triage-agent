import { defineTool } from "eve/tools";
import { z } from "zod";
import { concentration } from "../../../lib/clusters";
import { getCases, getIncidents } from "../../../lib/store";

export default defineTool({
  description:
    "Find recent reports like this one and analyse what they have in common (mobile network, region, district, app version, device, OS). " +
    "Use it to test claims like 'since the update'. Also lists open incidents that may already cover them.",
  inputSchema: z.object({
    category: z.enum(["payment", "login_otp", "crash", "cart", "pricing", "catalog", "other"]).optional(),
    keyword: z.string().optional().describe("e.g. 'otp'"),
    sinceHours: z.number().default(24),
  }),
  async execute({ category, keyword, sinceHours }) {
    const since = Date.now() - sinceHours * 3_600_000;
    const kw = keyword?.toLowerCase();
    const members = Object.values(getCases()).filter(
      (c) =>
        c.source !== "sentinel" &&
        (Date.parse(c.timeline[0]?.at ?? c.receivedAt) >= since || Date.parse(c.receivedAt) >= since) &&
        ((category && c.category === category) ||
          (category === "login_otp" && c.flags.authSuspected) ||
          (category === "payment" && c.flags.moneySuspected) ||
          (kw && (c.text ?? c.textPreview).toLowerCase().includes(kw))),
    );
    const result = concentration(members.map((m) => ({ caseId: m.caseId, customerId: m.customerId })));
    const incidents = Object.values(getIncidents())
      .filter((i) => i.status === "open" && (!category || i.category === category))
      .map((i) => ({ id: i.id, clusterKey: i.clusterKey, title: i.title, openedBy: i.openedBy, cases: i.caseIds.length }));
    return { reports: members.length, caseIds: members.map((m) => m.caseId), ...result, openIncidents: incidents };
  },
});
