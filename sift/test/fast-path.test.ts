/** The known-incident fast path, end to end in code (temporary data dir, no model). */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

test("OTP complaints attach to the open incident with the kit reply in their language, and the cluster is analysed", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sift-test-"));
  process.env.SIFT_DATA_DIR = dir;
  process.env.SIFT_OUT_DIR = path.join(dir, "out");
  const store = await import("../agent/lib/store");
  const { prepareReport } = await import("../agent/lib/intake");
  const { tryKnownIncidentFastPath } = await import("../agent/lib/fast-path");

  const { incident } = store.createOrJoinIncident({
    clusterKey: "otp:VayuNet:north-kerala", title: "OTP SMS not reaching VayuNet users", severity: "S1", category: "login_otp",
    evidence: [], rupeesAtRisk: 0, usersAffected: 0, openedBy: "sentinel",
  });
  // Without a kit there is no fast path: the agent must handle it.
  const sample = (n: string) => JSON.parse(fs.readFileSync(`samples/overnight/05-otp-chat-${n}.json`, "utf8"));
  const first = sample("01");
  const p0 = prepareReport(first.source, first.payload);
  assert.equal(tryKnownIncidentFastPath(p0.report, p0.caseId, p0.who.customerId).handled, false);

  store.patchIncident(incident.id, (i) => ({ ...i, supportReplies: { en: "EN reply", hinglish: "HI reply", ml: "ML reply", manglish: "MANGLISH reply" } }));
  const results = ["01", "02", "03"].map((n) => {
    const s = sample(n);
    const p = prepareReport(s.source, s.payload);
    return { p, r: tryKnownIncidentFastPath(p.report, p.caseId, p.who.customerId) };
  });
  assert.ok(results.every((x) => x.r.handled && x.r.incidentId === incident.id));
  const out = store.getOutbox();
  assert.equal(out.find((m) => m.caseId === results[0]!.p.caseId)?.text, "MANGLISH reply", "chat 01 is Manglish");
  assert.equal(out.find((m) => m.caseId === results[1]!.p.caseId)?.text, "EN reply");
  const inc = store.getIncidents()[incident.id]!;
  assert.equal(inc.caseIds.length, 3, "one incident, three reports (no duplicates)");
  assert.match(inc.clusterSummary ?? "", /NOT the common factor/);
  assert.equal(inc.firstComplaintAt, sample("01").payload.sentAt);
  assert.equal(store.getCase(results[2]!.p.caseId)?.questionsAsked, 0);
  fs.rmSync(dir, { recursive: true, force: true });
});
