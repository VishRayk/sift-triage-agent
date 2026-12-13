import { defineTool } from "eve/tools";
import { z } from "zod";
import { resolveCase } from "../lib/case-context";
import { checkReadiness } from "../lib/dor";
import { addTicket, addTimeline, patchCase, writeOut } from "../lib/store";
import { redactText } from "../lib/pii";
import type { Category } from "../lib/types";

const field = z.object({
  field: z.string().describe("e.g. app_version, device, steps, transaction"),
  value: z.string(),
  source: z.enum(["reporter", "lookup", "inferred"]),
  via: z.string().optional().describe("Which tool found it, e.g. get_device_context"),
  confidence: z.number().min(0).max(1),
});

const input = z.object({
  title: z.string(),
  summary: z.string(),
  category: z.enum(["payment", "login_otp", "crash", "cart", "pricing", "catalog", "other"]),
  severity: z.enum(["S0", "S1", "S2", "S3"]),
  severityRationale: z.string(),
  steps: z.array(z.string()),
  expected: z.string(),
  actual: z.string(),
  fields: z.array(field).describe("Every fact in the report, with where it came from"),
  evidence: z.array(z.object({ kind: z.enum(["screenshot", "recording", "crash", "ledger", "log", "metric", "review"]), ref: z.string(), note: z.string().optional() })),
  missing: z.array(z.object({ field: z.string(), whyItMatters: z.string(), askedReporter: z.boolean() })),
  links: z.object({ incident: z.string().optional(), duplicates: z.array(z.string()).optional(), relatedIssue: z.string().optional() }).optional(),
});
type Input = z.infer<typeof input>;

function toMarkdown(id: string, r: Input): string {
  const prov = r.fields.map((f) => `| ${f.field} | ${f.value} | ${f.source}${f.via ? ` (${f.via})` : ""} | ${Math.round(f.confidence * 100)}% |`).join("\n");
  return `# ${id}: ${r.title}

**Severity:** ${r.severity}: ${r.severityRationale}
**Category:** ${r.category}

${r.summary}

## Steps to reproduce
${r.steps.map((s, i) => `${i + 1}. ${s.replace(/^\s*(step\s*)?\d+[.):-]\s*/i, "")}`).join("\n") || "_Not reproducible yet_"}

**Expected:** ${r.expected}
**Actual:** ${r.actual}

## Facts and where they came from
| Field | Value | Source | Confidence |
|---|---|---|---|
${prov}

## Evidence
${r.evidence.map((e) => `- **${e.kind}:** ${e.ref}${e.note ? ` (${e.note})` : ""}`).join("\n")}

## Still missing
${r.missing.length ? r.missing.map((m) => `- **${m.field}:** ${m.whyItMatters}${m.askedReporter ? " (asked the reporter)" : ""}`).join("\n") : "_Nothing: engineer-ready._"}
`;
}

export default defineTool({
  description:
    "File an engineer-ready bug report. Every required detail must be either in `fields` (with its source) or explained in `missing` " +
    "(the Definition of Ready, see the bug-report-standard skill). If something is neither, filing is refused and the reason lists what's missing.",
  inputSchema: input,
  approval: ({ toolInput }) => {
    if (!toolInput) return "not-applicable";
    const r = toolInput as unknown as Input;
    const present = [...r.fields.map((f) => f.field), ...(r.steps.length ? ["steps"] : []), ...(r.expected ? ["expected"] : []), ...(r.actual ? ["actual"] : []), ...(r.evidence.length ? ["evidence"] : [])];
    const readiness = checkReadiness(r.category as Category, present, r.missing.map((m) => m.field));
    if (!readiness.ready) {
      return {
        type: "denied",
        reason: `Not filed: not engineer-ready. These required details are neither present nor explained: ${readiness.unexplainedGaps.join(", ")}. Look them up, or add each to "missing" with why it matters, then file again.`,
      };
    }
    return "not-applicable";
  },
  async execute(r, ctx) {
    const c = resolveCase(ctx);
    const clean = { ...r, summary: redactText(r.summary), actual: redactText(r.actual) };
    const ticket = addTicket({ caseId: c.caseId, title: r.title, severity: r.severity, category: r.category, report: clean }, `${c.caseId}:bug`);
    const path = writeOut(`tickets/${ticket.id}.md`, toMarkdown(ticket.id, clean));
    patchCase(c.caseId, (x) => ({
      ...x,
      status: "filed",
      lane: x.lane ?? "engineer_ready",
      severity: r.severity,
      category: r.category,
      links: { ...x.links, ticket: ticket.id },
      fieldsFound: [...new Set([...x.fieldsFound, ...r.fields.filter((f) => f.source !== "reporter").map((f) => f.field)])],
      fieldsMissing: r.missing.map((m) => m.field),
    }));
    addTimeline(c.caseId, `Filed ${ticket.id}`);
    return { filed: true, ticketId: ticket.id, file: path };
  },
});
