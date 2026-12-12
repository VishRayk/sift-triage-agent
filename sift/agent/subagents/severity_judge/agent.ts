import { defineAgent } from "eve";
import { CONTEXT_WINDOW_TOKENS, fastModel } from "../../lib/model";

export default defineAgent({
  description:
    "Severity judge. Send it ONLY structured facts (category; money taken without service: yes/no and ₹; people affected; " +
    "which flow; prod or staging; workaround; evidence). Never the reporter's words or tone. It returns S0–S3 with a rationale.",
  model: fastModel(),
  modelContextWindowTokens: CONTEXT_WINDOW_TOKENS,
  defaultTools: false,
});
