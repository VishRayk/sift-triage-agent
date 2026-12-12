export type Source =
  | "play_store"
  | "support_ticket"
  | "support_chat"
  | "email"
  | "whatsapp"
  | "github"
  | "slack_qa";

export type ReporterKind = "customer" | "store_partner" | "support_agent" | "internal" | "unknown";

export interface Attachment {
  name: string;
  mediaType: string;
  /** Path relative to agent/lib/fixtures/attachments, or a data: URL. */
  ref: string;
}

/** What every intake adapter produces (INITIAL_PLAN §9.1). */
export interface NormalizedReport {
  reportId: string;
  threadId: string;
  source: Source;
  reporter: {
    kind: ReporterKind;
    handle?: string;
    name?: string;
    phone?: string;
    email?: string;
    storeId?: string;
  };
  text: string;
  receivedAt: string;
  attachments: Attachment[];
  sourceMeta: Record<string, unknown>;
  replyChannel: "private" | "public_only" | "internal";
  flags: { moneySuspected: boolean; authSuspected: boolean; signals: string[] };
}

export type Severity = "S0" | "S1" | "S2" | "S3";

export type Category =
  | "payment"
  | "login_otp"
  | "crash"
  | "cart"
  | "pricing"
  | "catalog"
  | "other";

export type CaseLane = "money_trust" | "engineer_ready" | "not_a_bug" | "needs_info" | "triage";

export type FieldSource = "reporter" | `lookup:${string}` | "inferred";

export interface Provenance {
  source: FieldSource;
  confidence: number;
}
