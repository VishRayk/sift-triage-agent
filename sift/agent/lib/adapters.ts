/**
 * One adapter per source: turns that platform's webhook payload into a NormalizedReport.
 * Payload shapes follow each platform's real webhook/API shape, simplified
 * (Play Developer API reviews, a help-desk ticket, GitHub `issues` webhook, Slack Events API, …).
 */
import { customers, staff, storePartners } from "./fixtures/customers";
import { preCheck } from "./money-detector";
import type { Attachment, NormalizedReport, ReporterKind, Source } from "./types";

type Json = Record<string, any>;

const SOURCES: Source[] = ["play_store", "support_ticket", "support_chat", "email", "whatsapp", "github", "slack_qa"];

export function isSource(s: string): s is Source {
  return (SOURCES as string[]).includes(s);
}

const lastTen = (s?: string) => (s ? String(s).replace(/\D/g, "").slice(-10) : undefined);

/** Deterministic identity match: the first piece of "find before you ask". */
export function identify(r: NormalizedReport["reporter"]): { customerId?: string; matchedBy?: string; storeId?: string; staffName?: string } {
  if (r.storeId && storePartners.some((s) => s.id === r.storeId)) return { storeId: r.storeId, matchedBy: "store ID" };
  if (r.handle) {
    const st = staff.find((x) => ("github" in x && x.github === r.handle) || ("slack" in x && x.slack === r.handle));
    if (st) return { staffName: st.name, matchedBy: "handle" };
  }
  const byPhone = r.phone ? customers.find((c) => lastTen(c.phone) === lastTen(r.phone)) : undefined;
  if (byPhone) return { customerId: byPhone.id, matchedBy: "phone number" };
  const byEmail = r.email ? customers.find((c) => c.email?.toLowerCase() === r.email!.toLowerCase()) : undefined;
  if (byEmail) return { customerId: byEmail.id, matchedBy: "email address" };
  const partnerByPhone = r.phone ? storePartners.find((s) => lastTen(s.phone) === lastTen(r.phone)) : undefined;
  if (partnerByPhone) return { storeId: partnerByPhone.id, matchedBy: "phone number" };
  return {};
}

function report(
  source: Source,
  externalId: string,
  threadId: string,
  reporter: NormalizedReport["reporter"],
  text: string,
  receivedAt: string,
  attachments: Attachment[],
  sourceMeta: Json,
  replyChannel: NormalizedReport["replyChannel"],
): NormalizedReport {
  return {
    reportId: `${source}:${externalId}`,
    threadId: `${source}:${threadId}`,
    source,
    reporter,
    text,
    receivedAt,
    attachments,
    sourceMeta,
    replyChannel,
    flags: preCheck(text),
  };
}

const kind = (k: ReporterKind) => k;

export function normalize(source: Source, b: Json): NormalizedReport {
  switch (source) {
    case "play_store": {
      const uc = b.comments?.[0]?.userComment ?? {};
      const osApi = Number(uc.androidOsVersion);
      const androidVersion = Number.isFinite(osApi) && osApi >= 21 ? String(osApi - 19) : String(uc.androidOsVersion ?? ""); // API 31 → Android 12
      return report(source, b.reviewId, b.reviewId, { kind: kind("customer"), name: b.authorName }, uc.text ?? "", uc.lastModified ?? new Date().toISOString(), [], {
        reviewId: b.reviewId,
        starRating: uc.starRating,
        device: uc.device,
        androidVersion,
        appVersionName: uc.appVersionName,
        reviewerLanguage: uc.reviewerLanguage,
      }, "public_only");
    }
    case "support_ticket":
      return report(source, b.ticketId, b.ticketId, { kind: kind("customer"), name: b.requester?.name, email: b.requester?.email, phone: b.requester?.phone },
        [b.subject, b.description].filter(Boolean).join("\n"), b.createdAt, [], { ticketId: b.ticketId, desk: b.channel ?? "web_form" }, "private");
    case "support_chat":
      return report(source, b.messageId ?? b.chatId, b.chatId, { kind: kind("customer"), phone: b.user?.phone, handle: b.user?.id },
        b.message ?? "", b.sentAt, [], { chatId: b.chatId }, "private");
    case "email":
      return report(source, b.messageId, b.threadId ?? b.messageId, { kind: kind("customer"), email: b.from },
        [b.subject, b.body].filter(Boolean).join("\n"), b.receivedAt,
        (b.attachments ?? []).map((a: Json) => ({ name: a.filename, mediaType: a.contentType, ref: a.path ?? a.contentBase64 })), { subject: b.subject }, "private");
    case "whatsapp": {
      const atts: Attachment[] = b.voiceNote ? [{ name: b.voiceNote.filename ?? "voice-note.ogg", mediaType: b.voiceNote.mimeType ?? "audio/ogg", ref: b.voiceNote.path }] : [];
      return report(source, b.messageId, b.from, { kind: kind(b.storeId ? "store_partner" : "customer"), phone: b.from, name: b.profileName, storeId: b.storeId },
        b.text ?? "(voice note)", b.receivedAt, atts, { profileName: b.profileName, storeId: b.storeId }, "private");
    }
    case "github": {
      const i = b.issue ?? {};
      return report(source, `${b.repository?.full_name}#${i.number}`, `${b.repository?.full_name}#${i.number}`, { kind: kind("internal"), handle: i.user?.login },
        `Title: ${i.title ?? ""}\nBody: ${i.body ? i.body : "(empty)"}`, i.created_at, [], { action: b.action, issueNumber: i.number, repo: b.repository?.full_name, url: i.html_url }, "internal");
    }
    case "slack_qa": {
      const e = b.event ?? {};
      return report(source, e.ts, e.thread_ts ?? e.ts, { kind: kind("internal"), handle: e.user },
        e.text ?? "", new Date(Number(e.ts) * 1000).toISOString(), [], { channel: b.channelName ?? e.channel, ts: e.ts }, "internal");
    }
  }
}
