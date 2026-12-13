/**
 * Sift's runtime state: plain JSON files under data/ (gitignored, reset with scripts/reset.sh).
 * The fixtures in lib/fixtures are the read-only "ChantaGo backend"; this store holds what
 * Sift itself creates: cases, filed tickets, incidents, the outbox, approvals and the audit log.
 *
 * eve dev runs in one Node process and these helpers are synchronous, so a read-modify-write
 * can't interleave with another one.
 */
import fs from "node:fs";
import path from "node:path";
import { issues as fixtureIssues, type Issue } from "./fixtures/engineering";
import type { CaseLane, Category, NormalizedReport, Severity } from "./types";

export const DATA_DIR = process.env.SIFT_DATA_DIR || path.join(process.cwd(), "data");
export const OUT_DIR = process.env.SIFT_OUT_DIR || path.join(process.cwd(), "out");

function file(name: string) {
  return path.join(DATA_DIR, name);
}

function readJson<T>(name: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(file(name), "utf8")) as T;
  } catch {
    return fallback;
  }
}

function writeJson(name: string, value: unknown) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const target = file(name);
  const tmp = `${target}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2));
  fs.renameSync(tmp, target);
}

function update<T>(name: string, fallback: T, fn: (current: T) => T): T {
  const next = fn(readJson(name, fallback));
  writeJson(name, next);
  return next;
}

export function writeOut(relPath: string, content: string): string {
  const target = path.join(OUT_DIR, relPath);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
  return path.relative(process.cwd(), target);
}

// ─── Demo clock ──────────────────────────────────────────────────────────────

/** The story's "now". Set with scripts/clock.sh; defaults to the morning after the reports. */
export function getNow(): Date {
  const c = readJson<{ now?: string }>("clock.json", {});
  return new Date(c.now ?? "2026-12-12T08:30:00+05:30");
}

export function setNow(iso: string) {
  writeJson("clock.json", { now: new Date(iso).toISOString() });
}

// ─── Cases ───────────────────────────────────────────────────────────────────

export interface CaseRecord {
  caseId: string;
  reportId: string;
  threadId: string;
  sessionId?: string;
  source: NormalizedReport["source"] | "desk" | "sentinel";
  reporterLabel: string;
  customerId?: string;
  storeId?: string;
  receivedAt: string;
  summary: string;
  textPreview: string;
  /** Full report text as received (personal data is masked before engineers see it). */
  text?: string;
  attachments?: NormalizedReport["attachments"];
  sourceMeta?: Record<string, unknown>;
  replyChannel?: NormalizedReport["replyChannel"];
  flags: NormalizedReport["flags"];
  status: "new" | "triaging" | "awaiting_reporter" | "filed" | "attached_to_incident" | "pending_approval" | "closed";
  lane?: CaseLane;
  category?: Category;
  severity?: Severity;
  verdict?: string;
  language?: string;
  fieldsFound: string[];
  fieldsMissing: string[];
  questionsAsked: number;
  rupeesAtRisk: number;
  usersAffected: number;
  links: { ticket?: string; incident?: string; issue?: string; duplicates?: string[] };
  timeline: Array<{ at: string; event: string }>;
}

export function getCases(): Record<string, CaseRecord> {
  return readJson("cases.json", {});
}

export function getCase(caseId: string): CaseRecord | undefined {
  return getCases()[caseId];
}

export function findCaseByThread(threadId: string): CaseRecord | undefined {
  return Object.values(getCases()).find((c) => c.threadId === threadId);
}

export function upsertCase(c: CaseRecord) {
  update<Record<string, CaseRecord>>("cases.json", {}, (all) => ({ ...all, [c.caseId]: c }));
}

export function patchCase(caseId: string, fn: (c: CaseRecord) => CaseRecord): CaseRecord | undefined {
  let result: CaseRecord | undefined;
  update<Record<string, CaseRecord>>("cases.json", {}, (all) => {
    const current = all[caseId];
    if (!current) return all;
    result = fn(current);
    return { ...all, [caseId]: result };
  });
  return result;
}

export function addTimeline(caseId: string, event: string) {
  patchCase(caseId, (c) => ({ ...c, timeline: [...c.timeline, { at: new Date().toISOString(), event }] }));
}

export function newCaseId(prefix = "CASE"): string {
  const n = Object.keys(getCases()).length + 1;
  return `${prefix}-${String(n).padStart(3, "0")}`;
}

// ─── Tracker: filed tickets + changes to existing issues ─────────────────────

export interface Ticket {
  id: string;
  caseId: string;
  createdAt: string;
  title: string;
  severity: Severity;
  category: Category;
  report: unknown;
}

export function getTickets(): Ticket[] {
  return readJson("tickets.json", []);
}

export function addTicket(t: Omit<Ticket, "id" | "createdAt">, idempotencyKey: string): Ticket {
  const existing = getTickets().find((x) => (x as Ticket & { key?: string }).key === idempotencyKey);
  if (existing) return existing;
  const ticket = { ...t, id: `BUG-${400 + getTickets().length + 1}`, createdAt: new Date().toISOString(), key: idempotencyKey };
  update<Ticket[]>("tickets.json", [], (all) => [...all, ticket]);
  return ticket;
}

interface IssueOverlay {
  status?: Issue["status"];
  resolution?: Issue["resolution"];
  reopenedAt?: string;
  reopenEvidence?: unknown;
  fixedIn?: string;
  releasedFixAt?: string;
  linkedReports?: string[];
}

/** Fixture issues with Sift's changes (reopen, mark fixed, linked reports) applied on top. */
export function getIssues(): Issue[] {
  const overlay = readJson<Record<string, IssueOverlay>>("issue-overlay.json", {});
  return fixtureIssues.map((i) => {
    const o = overlay[i.id];
    if (!o) return i;
    return { ...i, ...o, linkedReports: [...(i.linkedReports ?? []), ...(o.linkedReports ?? [])] } as Issue;
  });
}

export function patchIssue(id: string, patch: IssueOverlay) {
  update<Record<string, IssueOverlay>>("issue-overlay.json", {}, (all) => {
    const cur = all[id] ?? {};
    return {
      ...all,
      [id]: { ...cur, ...patch, linkedReports: [...new Set([...(cur.linkedReports ?? []), ...(patch.linkedReports ?? [])])] },
    };
  });
}

// ─── Incidents ───────────────────────────────────────────────────────────────

export interface Incident {
  id: string;
  clusterKey: string;
  title: string;
  severity: Severity;
  category: Category;
  openedAt: string;
  openedBy: "sentinel" | "sift";
  /** The demo clock's time when the incident opened (for Sentinel's lead time). */
  openedAtStoryTime: string;
  status: "open" | "mitigated" | "resolved";
  evidence: string[];
  caseIds: string[];
  firstComplaintAt?: string;
  rupeesAtRisk: number;
  usersAffected: number;
  kitPath?: string;
  /** Support replies from the Incident Kit, reused for every new report in a known incident. */
  supportReplies?: { en: string; hinglish: string; ml: string; manglish?: string };
  /** "What do the reporters share?", recomputed in code as reports attach. */
  clusterSummary?: string;
  /** Which case asked the QA lead to message affected customers (one request per incident). */
  proactiveRequestedBy?: string;
}

export function getIncidents(): Record<string, Incident> {
  return readJson("incidents.json", {});
}

export function findIncidentByKey(clusterKey: string): Incident | undefined {
  return Object.values(getIncidents()).find((i) => i.clusterKey === clusterKey);
}

/** Create the incident for a cluster key, or return the existing one (14 sessions → 1 incident). */
export function createOrJoinIncident(
  input: Omit<Incident, "id" | "openedAt" | "caseIds" | "status" | "openedAtStoryTime"> & { caseId?: string },
): { incident: Incident; created: boolean } {
  let created = false;
  let incident!: Incident;
  update<Record<string, Incident>>("incidents.json", {}, (all) => {
    const existing = Object.values(all).find((i) => i.clusterKey === input.clusterKey);
    if (existing) {
      const caseIds = input.caseId && !existing.caseIds.includes(input.caseId) ? [...existing.caseIds, input.caseId] : existing.caseIds;
      incident = {
        ...existing,
        caseIds,
        evidence: [...new Set([...existing.evidence, ...input.evidence])],
        rupeesAtRisk: Math.max(existing.rupeesAtRisk, input.rupeesAtRisk),
        usersAffected: Math.max(existing.usersAffected, input.usersAffected, caseIds.length),
      };
      return { ...all, [existing.id]: incident };
    }
    created = true;
    const id = `INC-${String(Object.keys(all).length + 1).padStart(2, "0")}`;
    const { caseId, ...rest } = input;
    incident = {
      ...rest,
      id,
      openedAt: new Date().toISOString(),
      openedAtStoryTime: getNow().toISOString(),
      status: "open",
      caseIds: caseId ? [caseId] : [],
    };
    return { ...all, [id]: incident };
  });
  return { incident, created };
}

/** Link a case's earlier pages to its incident (a case may page before it joins the incident). */
export function linkPagesToIncident(caseId: string, incidentId: string) {
  update<Page[]>("oncall.json", [], (all) => all.map((p) => (p.caseId === caseId && !p.incidentId ? { ...p, incidentId } : p)));
}

export function patchIncident(id: string, fn: (i: Incident) => Incident) {
  update<Record<string, Incident>>("incidents.json", {}, (all) => (all[id] ? { ...all, [id]: fn(all[id]) } : all));
}

// ─── Outbox, on-call pages, feedback, proposals ──────────────────────────────

export interface OutboxMessage {
  id: string;
  caseId: string;
  channel: string;
  to: string;
  kind: "reply" | "question" | "public_review_reply" | "proactive" | "status_note" | "fix_notice";
  language: string;
  text: string;
  questions: number;
  sentAt: string;
}

export function getOutbox(): OutboxMessage[] {
  return readJson("outbox.json", []);
}

export function addOutbox(m: Omit<OutboxMessage, "id" | "sentAt">, idempotencyKey: string): OutboxMessage {
  const existing = getOutbox().find((x) => (x as OutboxMessage & { key?: string }).key === idempotencyKey);
  if (existing) return existing;
  const msg = { ...m, id: `MSG-${getOutbox().length + 1}`, sentAt: new Date().toISOString(), key: idempotencyKey };
  update<OutboxMessage[]>("outbox.json", [], (all) => [...all, msg]);
  return msg;
}

export interface Page {
  id: string;
  team: "payments" | "auth" | "release" | "mobile";
  caseId: string;
  incidentId?: string;
  summary: string;
  evidence: string[];
  pagedAt: string;
  storyTime: string;
}

export function getPages(): Page[] {
  return readJson("oncall.json", []);
}

export function addPage(p: Omit<Page, "id" | "pagedAt" | "storyTime">, idempotencyKey: string): { page: Page; duplicate: boolean } {
  const existing = getPages().find((x) => (x as Page & { key?: string }).key === idempotencyKey);
  if (existing) return { page: existing, duplicate: true };
  const page = {
    ...p,
    id: `PAGE-${getPages().length + 1}`,
    pagedAt: new Date().toISOString(),
    storyTime: getNow().toISOString(),
    key: idempotencyKey,
  };
  update<Page[]>("oncall.json", [], (all) => [...all, page]);
  return { page, duplicate: false };
}

export function addRecord(collection: "feedback" | "proposals" | "regression-tests" | "notices" | "fix-notices", record: Record<string, unknown>) {
  update<Array<Record<string, unknown>>>(`${collection}.json`, [], (all) => [...all, { ...record, at: new Date().toISOString() }]);
}

export function getRecords(collection: "feedback" | "proposals" | "regression-tests" | "notices" | "fix-notices"): Array<Record<string, unknown>> {
  return readJson(`${collection}.json`, []);
}

// ─── Approvals seen by the Board ─────────────────────────────────────────────

export interface PendingApproval {
  sessionId: string;
  interactionId: string;
  caseId?: string;
  toolName?: string;
  prompt?: string;
  input?: unknown;
  openedAt: string;
  status: "open" | "settled";
  decision?: string;
}

export function getApprovals(): PendingApproval[] {
  return readJson("approvals.json", []);
}

export function upsertApproval(a: PendingApproval) {
  update<PendingApproval[]>("approvals.json", [], (all) => {
    const i = all.findIndex((x) => x.interactionId === a.interactionId);
    if (i === -1) return [...all, a];
    const copy = [...all];
    copy[i] = { ...copy[i], ...a };
    return copy;
  });
}

// ─── Audit log ───────────────────────────────────────────────────────────────

export function appendAudit(entry: Record<string, unknown>) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.appendFileSync(file("audit.jsonl"), JSON.stringify({ at: new Date().toISOString(), ...entry }) + "\n");
}

export function readAudit(): Array<Record<string, unknown>> {
  try {
    return fs
      .readFileSync(file("audit.jsonl"), "utf8")
      .split("\n")
      .filter(Boolean)
      .map((l) => JSON.parse(l));
  } catch {
    return [];
  }
}

// ─── Sentinel: which anomalies already opened an incident ────────────────────

export function getSeenAnomalies(): Record<string, { incidentId?: string; firstSeenStoryTime: string }> {
  return readJson("anomalies.json", {});
}

export function markAnomalySeen(key: string, value: { incidentId?: string; firstSeenStoryTime: string }) {
  update<Record<string, { incidentId?: string; firstSeenStoryTime: string }>>("anomalies.json", {}, (all) =>
    all[key] ? all : { ...all, [key]: value },
  );
}
