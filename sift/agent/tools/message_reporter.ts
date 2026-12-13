import { defineTool } from "eve/tools";
import { z } from "zod";
import { resolveCase } from "../lib/case-context";
import { countQuestions, languageMismatch, outboundGuard, requiredReplyLanguage } from "../lib/guards";
import { getCases } from "../lib/store";
import { addOutbox, addTimeline, patchCase } from "../lib/store";

const input = z.object({
  text: z.string().describe("The message, in the reporter's own language and tone"),
  language: z.enum(["en", "hinglish", "manglish", "ml", "hi"]),
  kind: z.enum(["reply", "question"]).describe("'question' if it asks the reporter for something"),
});
type Input = z.infer<typeof input>;

export default defineTool({
  description:
    "Send a message to the person who reported this case, on the channel they used (support chat, ticket, email, WhatsApp, GitHub, Slack). " +
    "Acknowledge first, then ask at most 2 questions, and only for details no tool can find. " +
    "Checked before sending: no unmasked personal data, no promises (refund dates, fix dates, compensation), at most 2 questions, Malayalam if they wrote in Malayalam. " +
    "Not for Play Store reviews (public only): use post_public_review_reply.",
  inputSchema: input,
  approval: async (ctx) => {
    const status = await outboundGuard<Input>((i) => i.text, (i) => ({ maxQuestions: 2, language: i.language }))(ctx);
    if (status !== "not-applicable") return status;
    // Check the language against what the reporter actually wrote, not what the model says it wrote.
    const c = Object.values(getCases()).find((x) => x.sessionId === ctx.session.id);
    const problem = languageMismatch(requiredReplyLanguage(c?.text), (ctx.toolInput as Input | undefined)?.text ?? "");
    return problem ? { type: "denied", reason: `Not sent: ${problem}. Rewrite the message and call the tool again.` } : "not-applicable";
  },
  async execute(m, ctx) {
    const c = resolveCase(ctx);
    if (c.replyChannel === "public_only") {
      throw new Error("This report came from a public Play Store review: there is no private channel. Use post_public_review_reply (Divya approves).");
    }
    const q = countQuestions(m.text);
    const msg = addOutbox(
      { caseId: c.caseId, channel: c.source, to: c.reporterLabel, kind: q > 0 ? "question" : "reply", language: m.language, text: m.text, questions: q },
      `${c.caseId}:${m.text.length}:${m.text.slice(0, 40)}`,
    );
    patchCase(c.caseId, (x) => ({
      ...x,
      questionsAsked: x.questionsAsked + q,
      language: m.language,
      status: q > 0 && x.status !== "filed" && x.status !== "attached_to_incident" ? "awaiting_reporter" : x.status,
      lane: x.lane ?? (q > 0 ? "needs_info" : x.lane),
    }));
    addTimeline(c.caseId, q > 0 ? `Asked the reporter ${q} question(s)` : "Replied to the reporter");
    return { sent: true, messageId: msg.id, channel: c.source, questionsAsked: q };
  },
});
