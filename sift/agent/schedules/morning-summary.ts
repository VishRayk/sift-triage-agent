import { defineSchedule } from "eve/schedules";

/** Divya's morning summary, 08:30 in Kochi. Uses only tools that need no approval. */
export default defineSchedule({
  cron: "30 8 * * *",
  timezone: "Asia/Kolkata",
  content: [
    "Write the QA lead's morning summary.",
    "1. Call get_queue_snapshot.",
    "2. Call publish_summary with a short Markdown report:",
    "   - a headline: reports in → engineer items, incidents (and how many Sentinel caught before any complaint, with the lead time), money at risk;",
    "   - S0/S1 first, sorted by impact, one line each with the next action;",
    "   - what's waiting for her approval;",
    "   - cases waiting on reporters (flag any over 24h: file them with a 'missing' note or close them);",
    "   - non-bugs explained, and product feedback;",
    "   - metrics: details found without asking vs. questions asked, time saved, messages sent.",
    "Plain, specific, no filler. No personal data.",
  ].join("\n"),
});
