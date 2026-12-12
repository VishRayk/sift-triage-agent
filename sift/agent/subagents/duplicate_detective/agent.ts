import { defineAgent } from "eve";
import { CONTEXT_WINDOW_TOKENS, fastModel } from "../../lib/model";

export default defineAgent({
  description:
    "Duplicate detective. Send it the FACTS of a report (symptoms, steps, app version, device, region, mobile network, category). " +
    "It searches past and open issues and recent reports, and answers: new, duplicate, regression (version-checked in code), related, " +
    "or part of a cluster, with evidence and what the cluster really has in common.",
  model: fastModel(),
  modelContextWindowTokens: CONTEXT_WINDOW_TOKENS,
  defaultTools: false,
});
