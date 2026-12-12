import { defineTool } from "eve/tools";
import { z } from "zod";
import { customers } from "../lib/fixtures/customers";
import { playReviews } from "../lib/fixtures/operations";

export default defineTool({
  description:
    "Device, OS and app version WITHOUT asking: from app telemetry for a customerId, or from Play Store review metadata for a reviewId.",
  inputSchema: z.object({
    customerId: z.string().optional(),
    reviewId: z.string().optional(),
  }),
  async execute({ customerId, reviewId }) {
    if (reviewId) {
      const r = playReviews.find((x) => x.reviewId === reviewId);
      if (!r) return { found: false, reason: "No review with that ID." };
      return {
        found: true,
        source: "Play Store review metadata",
        device: r.device,
        manufacturer: r.deviceManufacturer,
        platform: "android",
        osVersion: r.androidOsVersion,
        appVersion: r.appVersionName,
        starRating: r.starRating,
        reviewedAt: r.lastModified,
      };
    }
    const c = customers.find((x) => x.id === customerId);
    if (!c) return { found: false, reason: "No customer with that ID." };
    return { found: true, source: "app telemetry", devices: c.devices };
  },
});
