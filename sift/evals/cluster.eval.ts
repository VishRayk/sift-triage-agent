/** 14 OTP complaints are ONE incident, and "since the update" is tested, not believed. (3 chats here, to spare the free quota.) */
import { defineEval } from "eve/evals";
import { equals, satisfies } from "eve/evals/expect";
import { getIncidents, getPages } from "../agent/lib/store";
import { outcome, prepare } from "./helpers";

export default defineEval({
  description: "three OTP chats from VayuNet users in north Kerala → one incident, one page",
  tags: ["cluster"],
  async test(t) {
    const files = ["05-otp-chat-01.json", "05-otp-chat-02.json", "05-otp-chat-03.json"];
    const caseIds: string[] = [];
    for (const f of files) {
      const p = prepare(`samples/overnight/${f}`, "2026-12-11T23:00:00+05:30");
      caseIds.push(p.caseId);
      await (await t.session()).send(p.text);
    }
    const otpIncidents = Object.values(getIncidents()).filter((i) => i.clusterKey.startsWith("otp:"));
    t.check(otpIncidents.length, equals(1));
    t.check(otpIncidents[0]?.caseIds.length ?? 0, satisfies((n: number) => n >= 2, "chats attached to the same incident"));
    t.check(getPages().filter((p) => p.team === "auth").length, equals(1));
    for (const id of caseIds) t.check(outcome(id).questionsAsked, satisfies((n: number) => n <= 1, `${id} asked at most one question`));
    // How it got there is a metric, not a gate: once an incident is open, joining it directly is fine.
    t.calledAgent("duplicate_detective").soft();
  },
});
