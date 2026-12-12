import { defineAgent } from "eve";
import { CONTEXT_WINDOW_TOKENS, mainModel } from "./lib/model";

export default defineAgent({
  model: mainModel(),
  modelContextWindowTokens: CONTEXT_WINDOW_TOKENS,
  // Reports are untrusted text, and sandbox setup is out of scope:
  // no shell or file tools, only the tools Sift defines.
  defaultTools: false,
});
