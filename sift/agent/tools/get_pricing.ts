import { defineTool } from "eve/tools";
import { z } from "zod";
import { catalog, pricingRules, shownPrices } from "../lib/fixtures/operations";
import { storePartners } from "../lib/fixtures/customers";

function minutesOfDayIst(iso: string): number {
  const d = new Date(Date.parse(iso) + 5.5 * 3_600_000);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}

export default defineTool({
  description:
    "Check prices before calling anything a pricing bug: which pricing rules were active at a store at a given time, " +
    "the expected price of each item under those rules, and what the app actually showed. 'matches: true' means working as designed.",
  inputSchema: z.object({
    storeId: z.string(),
    at: z.string().describe("ISO time of the complaint"),
  }),
  async execute({ storeId, at }) {
    const store = storePartners.find((s) => s.id === storeId);
    const m = minutesOfDayIst(at);
    const rule = pricingRules[0]!;
    const [fh, fm] = rule.window.from.split(":").map(Number) as [number, number];
    const [th, tm] = rule.window.to.split(":").map(Number) as [number, number];
    const from = fh * 60 + fm;
    const to = th * 60 + tm;
    const active = from > to ? m >= from || m < to : m >= from && m < to;
    const shown = shownPrices.storeId === storeId ? shownPrices : undefined;
    const items = catalog.map((item) => {
      const uplift = active && rule.categories.includes(item.category) ? rule.upliftPct : 0;
      const expected = Math.round(item.basePrice * (1 + uplift / 100));
      const s = shown?.items.find((x) => x.sku === item.sku)?.shown;
      return { sku: item.sku, name: item.name, category: item.category, basePrice: item.basePrice, upliftPct: uplift, expected, shown: s, matches: s === undefined ? null : s === expected };
    });
    return {
      store: store ? { id: store.id, name: store.name, area: store.area } : { id: storeId, name: "unknown" },
      at,
      activeRules: active ? [{ id: rule.id, name: rule.name, window: rule.window, upliftPct: rule.upliftPct, categories: rule.categories, exempt: rule.exempt }] : [],
      customerVisibilityOfRule: rule.customerVisibility,
      items,
      allShownPricesMatchRules: items.every((i) => i.matches !== false),
    };
  },
});
