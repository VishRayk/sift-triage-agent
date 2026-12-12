/**
 * Known-incident fast path.
 * When an OTP outage incident is already open AND its Incident Kit exists, every new complaint from an affected
 * customer is attached in code, with no model call: the customer gets the kit's (already checked) support reply in
 * their language, and the incident's "what do the reporters share?" analysis is recomputed. This is how a real
 * support desk handles a known outage: fast, consistent, and it spares the free model quota.
 * Turn it off with SIFT_FAST_PATH=0 (the cluster eval tests the full agent path).
 */
import { concentration } from "./clusters";
import { customers } from "./fixtures/customers";
import { detectLanguage } from "./language";
import { addOutbox, addTimeline, appendAudit, createOrJoinIncident, findIncidentByKey, getCases, patchCase, patchIncident } from "./store";
import type { NormalizedReport } from "./types";

export function tryKnownIncidentFastPath(r: NormalizedReport, caseId: string, customerId?: string): { handled: boolean; incidentId?: string } {
  if (process.env.SIFT_FAST_PATH === "0") return { handled: false };
  if (!r.flags.authSuspected || r.flags.moneySuspected || !customerId) return { handled: false };
  const cu = customers.find((c) => c.id === customerId);
  if (!cu) return { handled: false };
  const key = `otp:${cu.carrier}:${cu.region}`;
  const known = findIncidentByKey(key);
  if (!known || known.status !== "open" || !known.supportReplies) return { handled: false };

  const lang = detectLanguage(r.text);
  const replies = known.supportReplies;
  const reply = (lang === "manglish" ? replies.manglish : replies[lang]) ?? replies.en;
  const { incident } = createOrJoinIncident({
    clusterKey: key,
    title: known.title,
    severity: known.severity,
    category: known.category,
    evidence: [],
    rupeesAtRisk: 0,
    usersAffected: 0,
    openedBy: known.openedBy,
    caseId,
  });
  if (!incident.firstComplaintAt || Date.parse(r.receivedAt) < Date.parse(incident.firstComplaintAt)) {
    patchIncident(incident.id, (i) => ({ ...i, firstComplaintAt: r.receivedAt }));
  }
  const all = getCases();
  const members = incident.caseIds.map((id) => all[id]).filter((c) => c && c.source !== "sentinel" && c.customerId);
  const analysis = concentration(members.map((c) => ({ caseId: c!.caseId, customerId: c!.customerId })));
  patchIncident(incident.id, (i) => ({ ...i, clusterSummary: analysis.summary, usersAffected: Math.max(i.usersAffected, members.length) }));

  addOutbox({ caseId, channel: r.source, to: customerId, kind: "reply", language: lang === "manglish" && !replies.manglish ? "en" : lang, text: reply, questions: 0 }, `${caseId}:fastpath`);
  patchCase(caseId, (x) => ({
    ...x,
    status: "attached_to_incident",
    lane: "money_trust",
    category: "login_otp",
    severity: incident.severity,
    verdict: `Known incident ${incident.id}: attached automatically, kit reply sent (no questions)`,
    language: lang,
    fieldsFound: [...new Set([...x.fieldsFound, "carrier", "region", "app_version", "os_version", "device", "incident"])],
    links: { ...x.links, incident: incident.id },
  }));
  addTimeline(caseId, `Fast path: attached to known incident ${incident.id}; sent the kit's ${lang} reply`);
  appendAudit({ event: "fast-path", caseId, incidentId: incident.id, language: lang });
  return { handled: true, incidentId: incident.id };
}
