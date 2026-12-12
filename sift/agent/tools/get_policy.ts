import { defineTool } from "eve/tools";
import { z } from "zod";
import { policies } from "../lib/fixtures/operations";

export default defineTool({
  description: "Exact help-centre policy wording to quote to customers. Never promise more than the policy says.",
  inputSchema: z.object({ topic: z.enum(["orphanPayment", "lateNightPricing", "otpFallback", "appUpdate"]) }),
  async execute({ topic }) {
    return { topic, policy: policies[topic] };
  },
});
