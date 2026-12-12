/** Sentinel's anomaly becomes an incident with on-call paged and an Incident Kit, before any complaint. */
import { defineEval } from "eve/evals";
import { satisfies } from "eve/evals/expect";
import fs from "node:fs";
import path from "node:path";
import { scanSignals } from "../agent/lib/anomalies";
import { openSentinelCase } from "../agent/lib/sentinel";
import { OUT_DIR, setNow } from "../agent/lib/store";
import { outcome } from "./helpers";

export default defineEval({
  description: "orphan payments at 23:55 → S0 incident, payments paged, kit with finance sheet, proactive messages drafted for approval",
  tags: ["sentinel"],
  async test(t) {
    const now = new Date("2026-12-11T23:55:00+05:30");
    setNow(now.toISOString());
    const anomaly = scanSignals(now).find((a) => a.type === "orphan_payments")!;
    const { caseId, message } = openSentinelCase(anomaly, now, "EVALSENT");
    const session = await t.session();
    await session.send(message);
    t.calledTool("escalate_to_oncall");
    t.calledTool("create_or_join_incident");
    t.calledTool("generate_incident_kit");
    session.requireInteraction({ toolName: "notify_affected_customers" });
    const o = outcome(caseId);
    t.check(o.incident?.clusterKey, satisfies((k: string | undefined) => k === anomaly.key, "joined the Sentinel cluster key"));
    t.check(o.paged.some((p) => p.team === "payments"), satisfies((v: boolean) => v, "payments on-call paged"));
    const sheet = path.join(OUT_DIR, "incidents", o.incident?.id ?? "none", "finance-reconciliation.csv");
    t.check(fs.existsSync(sheet) ? fs.readFileSync(sheet, "utf8").trim().split("\n").length - 1 : 0, satisfies((n: number) => n === 4, "finance sheet lists the 4 orphan payments"));
  },
});
