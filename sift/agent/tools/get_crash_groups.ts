import { defineTool } from "eve/tools";
import { z } from "zod";
import { crashGroups } from "../lib/fixtures/engineering";

export default defineTool({
  description:
    "Search crash reports. Filter by app version or build (e.g. '4.9.0', '4.9.1-rc.4'), device model, OS version, screen (checkout, splash, cart…) or environment. " +
    "Use it to identify WHICH build crashes when the reporter didn't say, and to link a vague review to a real crash.",
  inputSchema: z.object({
    versionOrBuild: z.string().optional(),
    device: z.string().optional(),
    osVersion: z.string().optional(),
    screen: z.string().optional(),
    env: z.enum(["prod", "staging"]).optional(),
    includeResolved: z.boolean().optional(),
  }),
  async execute(f) {
    const has = (list: string[], v?: string) => !v || list.some((x) => x.toLowerCase().includes(v.toLowerCase()));
    const groups = crashGroups.filter(
      (g) =>
        (f.includeResolved || g.status === "open") &&
        has(g.builds, f.versionOrBuild) &&
        has(g.devices, f.device) &&
        has(g.osVersions, f.osVersion) &&
        (!f.screen || g.screen.toLowerCase().includes(f.screen.toLowerCase())) &&
        (!f.env || g.env === f.env),
    );
    return { count: groups.length, groups };
  },
});
