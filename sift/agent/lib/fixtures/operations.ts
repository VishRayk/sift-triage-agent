/** Fictional OTP delivery stats, pricing, carts, reviews, policies and intake history. ★ = planted truth. */

// ─── OTP delivery (SMS) ──────────────────────────────────────────────────────

export interface OtpBucket {
  /** Start of a 15-minute bucket, IST. */
  at: string;
  carrier: string;
  region: "north-kerala" | "central-kerala" | "south-kerala";
  sent: number;
  delivered: number;
}

/**
 * ★ Report #5: SMS delivery for VayuNet in north Kerala collapses from ~97% to ~8% after 21:40.
 * Every other carrier and region stays normal. We don't name the SMS vendor.
 */
function buildOtpStats(): OtpBucket[] {
  const out: OtpBucket[] = [];
  const start = Date.parse("2026-12-11T20:00:00+05:30");
  const end = Date.parse("2026-12-12T02:00:00+05:30");
  const regions = ["north-kerala", "central-kerala", "south-kerala"] as const;
  for (let t = start; t < end; t += 15 * 60_000) {
    const at = toIst(t);
    for (const region of regions) {
      for (const carrier of ["VayuNet", "OtherCarrier"]) {
        const sent = carrier === "VayuNet" ? (region === "north-kerala" ? 120 : 30) : 260;
        let rate = 0.97;
        if (carrier === "VayuNet" && region === "north-kerala") {
          const minute = (t - start) / 60_000; // minutes after 20:00
          if (minute >= 105) rate = 0.08; // from 21:45
          else if (minute >= 90) rate = 0.55; // 21:30–21:45: the drop starts at 21:40
        }
        out.push({ at, carrier, region, sent, delivered: Math.round(sent * rate) });
      }
    }
  }
  return out;
}

export function toIst(ms: number): string {
  const d = new Date(ms + 5.5 * 3_600_000);
  return d.toISOString().replace(/\.\d{3}Z$/, "+05:30");
}

export const otpDelivery: OtpBucket[] = buildOtpStats();

// ─── Pricing ─────────────────────────────────────────────────────────────────

export interface CatalogItem {
  sku: string;
  name: string;
  category: "dairy" | "bakery" | "snacks" | "beverages" | "staples" | "produce";
  basePrice: number;
}

export const catalog: CatalogItem[] = [
  { sku: "MILK-500", name: "Toned milk 500 ml", category: "dairy", basePrice: 28 },
  { sku: "CURD-400", name: "Curd 400 g", category: "dairy", basePrice: 40 },
  { sku: "BREAD-WHT", name: "Sandwich bread 400 g", category: "bakery", basePrice: 45 },
  { sku: "CHIPS-BAN", name: "Banana chips 200 g", category: "snacks", basePrice: 90 },
  { sku: "TEA-250", name: "Tea powder 250 g", category: "beverages", basePrice: 135 },
  { sku: "RICE-MATTA-5", name: "Kerala Matta rice 5 kg", category: "staples", basePrice: 310 },
  { sku: "OIL-COCO-1", name: "Coconut oil 1 L", category: "staples", basePrice: 245 },
  { sku: "BAN-NEN-1", name: "Nendran banana 1 kg", category: "produce", basePrice: 70 },
];

/** ★ Report #7: late-night pricing is working as designed. */
export const pricingRules = [
  {
    id: "LATE-NIGHT-2026",
    name: "Late-night delivery pricing",
    window: { from: "23:00", to: "05:00", timezone: "Asia/Kolkata" },
    upliftPct: 8,
    categories: ["dairy", "bakery", "snacks", "beverages"] as CatalogItem["category"][],
    exempt: ["staples", "produce"] as CatalogItem["category"][],
    since: "2026-11-01",
    // The product gap behind the complaint: customers only see it at checkout.
    customerVisibility: "Shown only as a line in the price breakdown at checkout; no banner on product pages.",
  },
];

/** What the app actually showed at Kayalvaram Stores at 23:40 (★ it matches the rule). */
export const shownPrices = {
  storeId: "S-KAY-01",
  at: "2026-12-11T23:40:00+05:30",
  items: [
    { sku: "MILK-500", shown: 30 },
    { sku: "CURD-400", shown: 43 },
    { sku: "BREAD-WHT", shown: 49 },
    { sku: "CHIPS-BAN", shown: 97 },
    { sku: "TEA-250", shown: 146 },
    { sku: "RICE-MATTA-5", shown: 310 },
    { sku: "OIL-COCO-1", shown: 245 },
    { sku: "BAN-NEN-1", shown: 70 },
  ],
};

// ─── Carts ───────────────────────────────────────────────────────────────────

/** ★ Report #4: Neha's real ChantaGo cart (nothing like the items in the other app's screenshot). */
export const carts: Record<string, Array<{ sku: string; name: string; qty: number }>> = {
  C1002: [
    { sku: "RICE-MATTA-5", name: "Kerala Matta rice 5 kg", qty: 1 },
    { sku: "OIL-COCO-1", name: "Coconut oil 1 L", qty: 1 },
    { sku: "BAN-NEN-1", name: "Nendran banana 1 kg", qty: 2 },
  ],
  C1003: [{ sku: "MILK-500", name: "Toned milk 500 ml", qty: 1 }],
};

// ─── Play Store reviews (Play-style metadata) ────────────────────────────────

/** ★ Report #1: the review metadata already tells us device and app version. */
export const playReviews = [
  {
    reviewId: "gp:AOqpTOE7c2Lr0WQ",
    authorName: "Anand R",
    text: "App not working. Worst app. 1 star.",
    starRating: 1,
    device: "Redmi 9A",
    deviceManufacturer: "Xiaomi",
    androidOsVersion: "12",
    appVersionName: "4.9.0",
    language: "en",
    lastModified: "2026-12-11T21:32:00+05:30",
  },
];

// ─── Help-centre policies Sift may quote (never promise beyond these) ────────

export const policies = {
  orphanPayment:
    "If money is debited but no order is created, the amount is automatically reversed to the original payment method. Banks usually complete this within 5–7 working days. Customers can track it in Account → Help → Payments.",
  lateNightPricing:
    "Between 11 pm and 5 am, an 8% late-night delivery charge applies to dairy, bakery, snacks and beverages. Staples and fresh produce are not affected.",
  otpFallback: "If an SMS OTP does not arrive, tap 'Get OTP on WhatsApp' on the login screen.",
  appUpdate: "The latest version is always on the Play Store / App Store; updating fixes many known issues.",
} as const;

// ─── Intake history: input for Intake Doctor ─────────────────────────────────

/** Last 7 days: how often each source left out each detail (so someone had to ask). */
export const intakeHistory = {
  window: { from: "2026-12-05", to: "2026-12-11" },
  sources: [
    { source: "support_ticket", reports: 27, missing: { upi_reference: 11, payment_time: 7, order_id: 9 } },
    { source: "play_store", reports: 31, missing: { app_version: 14, device: 12 }, note: "Both are in the review metadata already." },
    { source: "github", reports: 9, missing: { steps: 6, app_version: 5, expected_vs_actual: 7 } },
    { source: "whatsapp", reports: 12, missing: { item_or_order: 8 } },
    { source: "support_chat", reports: 40, missing: { phone_carrier: 10, app_version: 9 } },
    { source: "email", reports: 15, missing: { correct_screenshot: 6 } },
    { source: "slack_qa", reports: 18, missing: { build_number: 7 } },
  ],
  avgReporterReplyHours: 19,
};
