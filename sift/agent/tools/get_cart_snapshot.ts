import { defineTool } from "eve/tools";
import { z } from "zod";
import { carts } from "../lib/fixtures/operations";

export default defineTool({
  description: "The customer's current ChantaGo cart, to compare with what they say (or show) is wrong.",
  inputSchema: z.object({ customerId: z.string() }),
  async execute({ customerId }) {
    const items = carts[customerId];
    return items ? { found: true, items } : { found: false, items: [] };
  },
});
