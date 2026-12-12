import { defineTool } from "eve/tools";
import { z } from "zod";
import { APP } from "../lib/brand";

export default defineTool({
  description: "What a genuine ChantaGo screen looks like (wordmark, colours, navigation, cart layout), to check whether a screenshot is really from ChantaGo.",
  inputSchema: z.object({}),
  async execute() {
    return { app: APP.name, cues: APP.screenCues };
  },
});
