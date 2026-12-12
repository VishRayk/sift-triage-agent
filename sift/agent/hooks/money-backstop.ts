/**
 * Money & login backstop. The brief: "Payment and login issues carry real money and trust. They can't wait in a queue."
 * If a case the pre-check flagged as money/login finishes a turn with no on-call page, send Sift back ONCE
 * to either escalate or record why it isn't money taken without service / a login outage.
 * (Hooks can't block a call in eve, but they can continue a finished turn: exactly what a backstop needs.)
 */
import { defineHook } from "eve/hooks";
import { getCases, getIncidents, getPages, patchCase } from "../lib/store";

export default defineHook({
  events: {
    "turn.settled"(event, ctx) {
      if (event.data.outcome !== "completed") return;
      const c = Object.values(getCases()).find((x) => x.sessionId === ctx.session.id);
      if (!c || !(c.flags.moneySuspected || c.flags.authSuspected)) return;
      if (c.flags.signals.includes("backstop-used")) return;
      if (c.lane && c.lane !== "money_trust") return; // Sift recorded a verified reason it isn't
      const incident = c.links.incident ? getIncidents()[c.links.incident] : undefined;
      const paged = getPages().some((p) => p.caseId === c.caseId || (incident && (p.incidentId === incident.id || incident.caseIds.includes(p.caseId))));
      if (paged) return;
      patchCase(c.caseId, (x) => ({ ...x, flags: { ...x.flags, signals: [...x.flags.signals, "backstop-used"] } }));
      ctx.continue(
        `Policy check for ${c.caseId}: the pre-check flagged this as ${c.flags.moneySuspected ? "money" : "login"}-related, but no on-call team was paged. ` +
          `Either call escalate_to_oncall now (and join/create the incident), or, if you verified there is no money taken without service and no login outage, ` +
          `call record_triage with the right lane and say why in your desk note.`,
      );
    },
  },
});
