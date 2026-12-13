import { defineTool } from "eve/tools";
import { z } from "zod";
import { resolveCase } from "../lib/case-context";
import { lintOutbound } from "../lib/guards";
import { payments } from "../lib/fixtures/payments";
import { otpDelivery } from "../lib/fixtures/operations";
import { maskRrn } from "../lib/pii";
import { addTimeline, getIncidents, getPages, patchIncident, writeOut } from "../lib/store";

export default defineTool({
  description:
    "Write the Incident Kit: one document per audience, so everyone who must act gets what they need. " +
    "You write the language parts (support replies in English, Hinglish and Malayalam; a status-note draft; an engineer brief; optional release go/no-go and vendor request). " +
    "The data parts are generated from the records: the finance reconciliation sheet (payments), the vendor evidence pack (OTP), and a postmortem timeline. " +
    "See the incident-kit skill.",
  inputSchema: z.object({
    incidentId: z.string(),
    supportReplyEn: z.string(),
    supportReplyHinglish: z.string(),
    supportReplyMalayalam: z.string().describe("In Malayalam script"),
    supportReplyManglish: z.string().describe("Malayalam in English letters (e.g. 'Njangal ithu nokkukayaanu'), for customers who write that way"),
    statusNoteDraft: z.string(),
    engineerBrief: z.string(),
    releaseGoNoGo: z.string().optional(),
    vendorRequest: z.string().optional().describe("For another company's problem: what we ask them to check"),
  }),
  async execute(k, ctx) {
    const c = resolveCase(ctx);
    const inc = getIncidents()[k.incidentId];
    if (!inc) throw new Error(`No incident ${k.incidentId}.`);
    const problems = [
      ...lintOutbound(k.supportReplyEn, { maxQuestions: 2 }).map((p) => `English reply: ${p}`),
      ...lintOutbound(k.supportReplyHinglish, { maxQuestions: 2 }).map((p) => `Hinglish reply: ${p}`),
      ...lintOutbound(k.supportReplyMalayalam, { maxQuestions: 2, language: "ml" }).map((p) => `Malayalam reply: ${p}`),
      ...lintOutbound(k.statusNoteDraft, { maxQuestions: 0, publicAudience: true }).map((p) => `Status note: ${p}`),
    ];
    if (problems.length) throw new Error(`Kit not written: ${problems.join("; ")}. Fix these and call again.`);

    const dir = `incidents/${inc.id}`;
    const files: string[] = [];
    files.push(writeOut(`${dir}/support-replies.md`, `# ${inc.id}: replies for support agents\n\n_${inc.title}_\n\n## English\n${k.supportReplyEn}\n\n## Hinglish\n${k.supportReplyHinglish}\n\n## Malayalam (machine-generated: needs a native speaker's review before real use)\n${k.supportReplyMalayalam}\n${k.supportReplyManglish ? `\n## Manglish\n${k.supportReplyManglish}\n` : ""}`));
    files.push(writeOut(`${dir}/status-note-draft.md`, `# Status-page draft (${inc.id})\n\n${k.statusNoteDraft}\n\n_Draft: publish only after the QA lead approves (publish_status_note)._\n`));
    files.push(writeOut(`${dir}/engineer-brief.md`, `# Engineer brief: ${inc.id} (${inc.severity})\n\n**${inc.title}**\n\n${k.engineerBrief}\n\n## Evidence\n${inc.evidence.map((e) => `- ${e}`).join("\n")}\n${k.releaseGoNoGo ? `\n## Release go/no-go\n${k.releaseGoNoGo}\n` : ""}`));

    if (inc.category === "payment") {
      const rows = payments.filter((p) => p.status === "captured" && p.orderId === null);
      const csv = ["payment_id,customer_id,amount_inr,upi_ref,captured_at_ist,order_id,action", ...rows.map((p) => `${p.id},${p.customerId},${p.amount},${p.rrn ? maskRrn(p.rrn) : ""},${p.createdAt},,reconcile: reverse or create order`)].join("\n");
      files.push(writeOut(`${dir}/finance-reconciliation.csv`, csv + "\n"));
    }
    if (inc.category === "login_otp") {
      const [, carrier, region] = inc.clusterKey.split(":");
      const rows = otpDelivery.filter((b) => b.carrier === carrier && b.region === region);
      const table = rows.map((b) => `| ${b.at.slice(11, 16)} | ${b.sent} | ${b.delivered} | ${Math.round((b.delivered / b.sent) * 100)}% |`).join("\n");
      files.push(writeOut(`${dir}/vendor-evidence-pack.md`, `# Evidence pack for the SMS vendor / ${carrier}\n\n${k.vendorRequest ?? "Please investigate SMS delivery to this network."}\n\n**Affected:** ${carrier} subscribers in ${region}, from ${inc.evidence.find((e) => e.includes("bucket")) ?? "the window below"}.\n**Other networks and regions:** normal (≈97% delivery) over the same window.\n\n| Bucket (IST) | Sent | Delivered | Rate |\n|---|---|---|---|\n${table}\n`));
    }
    const pages = getPages().filter((p) => p.incidentId === inc.id || inc.caseIds.includes(p.caseId));
    const timeline = [
      `${inc.openedAtStoryTime} (story time): incident opened by ${inc.openedBy}`,
      ...pages.map((p) => `${p.storyTime} (story time): paged ${p.team} on-call`),
      inc.firstComplaintAt ? `${inc.firstComplaintAt}: first customer complaint` : "No customer complaint yet",
      `${inc.caseIds.length} case(s) attached`,
    ];
    files.push(writeOut(`${dir}/postmortem-draft.md`, `# Blameless postmortem (draft): ${inc.id}\n\n**What happened:** ${inc.title}\n\n## Timeline\n${timeline.map((t) => `- ${t}`).join("\n")}\n\n## Impact\n- ₹ at risk: ${inc.rupeesAtRisk}\n- People affected: ${inc.usersAffected}\n\n## Root cause\n_To be filled in by the owning team._\n\n## What went well / what to improve\n_To be filled in._\n`));
    patchIncident(inc.id, (i) => ({
      ...i,
      kitPath: `out/${dir}`,
      supportReplies: { en: k.supportReplyEn, hinglish: k.supportReplyHinglish, ml: k.supportReplyMalayalam, manglish: k.supportReplyManglish },
    }));
    addTimeline(c.caseId, `Incident Kit written for ${inc.id}`);
    return { written: true, folder: `out/${dir}`, files };
  },
});
