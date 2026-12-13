import { defineTool } from "eve/tools";
import { z } from "zod";
import { resolveCase } from "../lib/case-context";
import { addTimeline, createOrJoinIncident, getCase, linkPagesToIncident, patchCase, patchIncident } from "../lib/store";
import { sentinelLeadMinutes } from "../lib/impact";

export default defineTool({
  description:
    "Group this case into ONE incident for a pattern (a cluster of similar reports, or a signal Sentinel found). " +
    "Reuse the clusterKey of an open incident from get_case_context to JOIN it instead of creating a duplicate. " +
    "Key formats: 'otp:<carrier>:<region>', 'payments:orphans:<YYYY-MM-DD>', 'crash:<crashGroupId>'.",
  inputSchema: z.object({
    clusterKey: z.string(),
    title: z.string(),
    severity: z.enum(["S0", "S1", "S2", "S3"]),
    category: z.enum(["payment", "login_otp", "crash", "cart", "pricing", "catalog", "other"]),
    evidence: z.array(z.string()),
    rupeesAtRisk: z.number().default(0),
    usersAffected: z.number().default(1),
  }),
  async execute(input, ctx) {
    const c = resolveCase(ctx);
    const { incident, created } = createOrJoinIncident({ ...input, openedBy: c.source === "sentinel" ? "sentinel" : "sift", caseId: c.caseId });
    if (c.source !== "sentinel" && c.source !== "desk") {
      const complaintAt = c.receivedAt;
      if (!incident.firstComplaintAt || Date.parse(complaintAt) < Date.parse(incident.firstComplaintAt)) {
        patchIncident(incident.id, (i) => ({ ...i, firstComplaintAt: complaintAt }));
        incident.firstComplaintAt = complaintAt;
      }
    }
    patchCase(c.caseId, (x) => ({
      ...x,
      links: { ...x.links, incident: incident.id },
      status: x.source === "sentinel" ? x.status : "attached_to_incident",
      lane: x.lane ?? (incident.category === "payment" || incident.category === "login_otp" ? "money_trust" : "engineer_ready"),
      category: x.category ?? incident.category,
      severity: x.severity ?? incident.severity,
      verdict: x.verdict ?? `Part of incident ${incident.id}: ${incident.title}`,
    }));
    linkPagesToIncident(c.caseId, incident.id);
    addTimeline(c.caseId, created ? `Opened incident ${incident.id}` : `Attached to incident ${incident.id}`);
    const lead = sentinelLeadMinutes(incident);
    return {
      incidentId: incident.id,
      created,
      openedBy: incident.openedBy,
      casesInIncident: incident.caseIds.length,
      sentinelLeadMinutes: lead,
      note: !created && incident.openedBy === "sentinel" ? `Sentinel opened this incident ${lead ?? "?"} minutes before the first complaint; on-call was already paged.` : undefined,
      kitAlreadyGenerated: Boolean(getCase(c.caseId) && incident.kitPath),
    };
  },
});
