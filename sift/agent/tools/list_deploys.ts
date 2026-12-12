import { defineTool } from "eve/tools";
import { z } from "zod";
import { releases, stagingDeploys } from "../lib/fixtures/engineering";

export default defineTool({
  description: "What changed and when: staging deploys (builds) and production releases, optionally since a given time.",
  inputSchema: z.object({
    env: z.enum(["staging", "prod"]),
    since: z.string().optional().describe("ISO time"),
  }),
  async execute({ env, since }) {
    const after = since ? Date.parse(since) : 0;
    if (env === "staging") return { deploys: stagingDeploys.filter((d) => Date.parse(d.deployedAt) >= after) };
    return { releases: releases.filter((r) => Date.parse(r.releasedAt) >= after) };
  },
});
