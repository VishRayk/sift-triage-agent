import { defineTool } from "eve/tools";
import { z } from "zod";
import { customers, staff, storePartners } from "../lib/fixtures/customers";
import { maskEmail, maskPhone } from "../lib/pii";
import { resolveCase } from "../lib/case-context";
import { patchCase } from "../lib/store";

const lastTen = (s?: string) => (s ? s.replace(/\D/g, "").slice(-10) : undefined);

export default defineTool({
  description:
    "Find who sent the report, from any identifier it carries: phone, email, name, store ID, or a GitHub/Slack handle. " +
    "Returns a masked profile: customerId, preferred language, devices with OS and app version, district/region and mobile network. " +
    "Call this FIRST: it often answers 'which device / which version?' without asking the reporter.",
  inputSchema: z.object({
    phone: z.string().optional(),
    email: z.string().optional(),
    name: z.string().optional(),
    storeId: z.string().optional(),
    handle: z.string().optional().describe("GitHub or Slack handle"),
  }),
  async execute(input, ctx) {
    const c = resolveCase(ctx);
    if (input.storeId) {
      const s = storePartners.find((x) => x.id === input.storeId);
      if (s) {
        patchCase(c.caseId, (x) => ({ ...x, storeId: s.id }));
        return { kind: "store_partner", storeId: s.id, storeName: s.name, area: s.area, ownerFirstName: s.ownerName.split(" ")[0], phone: maskPhone(s.phone), preferredLanguage: s.language };
      }
    }
    if (input.handle) {
      const st = staff.find((x) => ("github" in x && x.github === input.handle) || ("slack" in x && x.slack === input.handle));
      if (st) return { kind: "internal", name: st.name, role: st.role };
    }
    const phone = lastTen(input.phone);
    const matches = customers.filter(
      (cu) =>
        (phone && lastTen(cu.phone) === phone) ||
        (input.email && cu.email?.toLowerCase() === input.email.toLowerCase()) ||
        (input.name && cu.name.toLowerCase() === input.name.toLowerCase()),
    );
    if (matches.length === 1) patchCase(c.caseId, (x) => ({ ...x, customerId: matches[0]!.id }));
    return {
      matchQuality: matches.length === 1 ? "unique" : matches.length === 0 ? "none" : "multiple",
      matches: matches.map((cu) => ({
        customerId: cu.id,
        name: `${cu.name.split(" ")[0]} ${cu.name.split(" ")[1]?.[0] ?? ""}.`.trim(),
        phone: maskPhone(cu.phone),
        email: cu.email ? maskEmail(cu.email) : undefined,
        district: cu.district,
        region: cu.region,
        mobileNetwork: cu.carrier,
        preferredLanguage: cu.language,
        devices: cu.devices,
        tags: cu.tags ?? [],
      })),
    };
  },
});
