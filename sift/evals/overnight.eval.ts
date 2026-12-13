/**
 * The 8 overnight reports (7 here; the 14 OTP chats are in cluster.eval.ts), each checked against its known-correct triage.
 */
import { defineEval } from "eve/evals";
import { loadYaml } from "eve/evals/loaders";
import { satisfies } from "eve/evals/expect";
import { judgeYesNo, malayalamShare, outcome, prepare } from "./helpers";

interface Row {
  id: string;
  sample: string;
  mustCall?: string[];
  mustNotCall?: string[];
  order?: string[];
  pendingApproval?: string;
  maxQuestions: number;
  language?: string;
  paged?: boolean;
  judge?: string;
}

const doc = (await loadYaml("evals/data/overnight.yaml")) as { evals: Row[] };

export default doc.evals.map((row) =>
  defineEval({
    description: row.id,
    tags: ["core"],
    async test(t) {
      const p = prepare(row.sample, "2026-12-12T08:30:00+05:30");
      const session = await t.session();
      const turn = p.files.length
        ? await session.sendFile(p.text, `samples/attachments/${p.files[0]!.ref}`, p.files[0]!.mediaType)
        : await session.send(p.text);

      for (const tool of row.mustCall ?? []) t.calledTool(tool);
      for (const tool of row.mustNotCall ?? []) t.notCalledTool(tool);
      if (row.order) t.toolOrder(row.order);
      const pending = row.pendingApproval ? (session.requireInteraction({ toolName: row.pendingApproval }) as unknown) : undefined;

      const o = outcome(p.caseId);
      t.check(o.questionsAsked, satisfies((n: number) => n <= row.maxQuestions, `asked at most ${row.maxQuestions} question(s)`));
      if (row.paged) t.check(o.paged.length, satisfies((n: number) => n >= 1, "on-call was paged"));
      if (row.language === "hinglish") {
        t.check(o.messages.map((m) => m.text).join(" "), satisfies((s: string) => /\b(aapka|hai|nahi|gaya|hum|ho|kar|raha|rahi|ji)\b/i.test(s) && malayalamShare(s) === 0, "reply is in Hinglish"));
      }
      if (row.judge) {
        const req = pending as { request?: { prompt?: string }; prompt?: string } | undefined;
        const drafts = req ? [req.request?.prompt ?? req.prompt ?? JSON.stringify(req).slice(0, 2000)] : [];
        const j = await judgeYesNo(row.judge, { deskNote: turn.reply ?? "", messagesToReporter: o.messages.map((m) => m.text), draftsAwaitingApproval: drafts });
        t.check(j.yes, satisfies((v: boolean) => v, `judge: ${row.judge} (${j.reason})`)).soft(1);
      }
    },
  }),
);
