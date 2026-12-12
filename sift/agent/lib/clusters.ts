/**
 * Concentration analysis: what do a group of reports have in common?
 * This is how Sift tests a claim like "since the update": if the reporters are on mixed
 * app versions but share one carrier and region, the update is not the common factor.
 */
import { customers } from "./fixtures/customers";

export interface Member {
  caseId: string;
  customerId?: string;
}

export interface Dimension {
  dimension: "carrier" | "region" | "district" | "appVersion" | "device" | "osVersion";
  topValue: string;
  share: number;
  distinctValues: number;
  breakdown: Record<string, number>;
}

export interface ConcentrationResult {
  size: number;
  resolved: number;
  commonFactors: string[];
  notCommon: string[];
  dimensions: Dimension[];
  summary: string;
}

export function concentration(members: Member[]): ConcentrationResult {
  const rows = members
    .map((m) => customers.find((c) => c.id === m.customerId))
    .filter((c): c is NonNullable<typeof c> => Boolean(c))
    .map((c) => ({
      carrier: c.carrier,
      region: c.region,
      district: c.district,
      appVersion: c.devices[0]?.appVersion ?? "unknown",
      device: c.devices[0]?.model ?? "unknown",
      osVersion: c.devices[0] ? `${c.devices[0].platform} ${c.devices[0].osVersion}` : "unknown",
    }));

  const dims: Dimension["dimension"][] = ["carrier", "region", "district", "appVersion", "device", "osVersion"];
  const dimensions: Dimension[] = dims.map((dimension) => {
    const breakdown: Record<string, number> = {};
    for (const r of rows) breakdown[r[dimension]] = (breakdown[r[dimension]] ?? 0) + 1;
    const [topValue, topCount] = Object.entries(breakdown).sort((a, b) => b[1] - a[1])[0] ?? ["none", 0];
    return {
      dimension,
      topValue,
      share: rows.length ? Math.round((topCount / rows.length) * 100) / 100 : 0,
      distinctValues: Object.keys(breakdown).length,
      breakdown,
    };
  });

  const common = dimensions.filter((d) => d.share >= 0.9 && rows.length >= 3);
  const notCommon = dimensions.filter((d) => d.share < 0.75);
  const fmt = (d: Dimension) => `${d.dimension}=${d.topValue} (${Math.round(d.share * 100)}%)`;
  const versionDim = dimensions.find((d) => d.dimension === "appVersion");
  const versionNote =
    versionDim && versionDim.share < 0.9 && rows.length >= 3
      ? ` App versions are mixed (${Object.entries(versionDim.breakdown)
          .map(([v, n]) => `${n}× ${v}`)
          .join(", ")}), so an app update is NOT the common factor.`
      : "";

  return {
    size: members.length,
    resolved: rows.length,
    commonFactors: common.map(fmt),
    notCommon: notCommon.map(fmt),
    dimensions,
    summary:
      rows.length === 0
        ? "No reporters could be matched to customer records."
        : `${rows.length} reporters. Shared by (almost) all: ${common.map(fmt).join(", ") || "nothing"}.${versionNote}`,
  };
}
