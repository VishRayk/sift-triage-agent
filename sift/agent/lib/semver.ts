/**
 * Version comparison for the regression-vs-duplicate decision. Done in code, not by the model.
 * Handles "4.8.2", "v4.8.2" and pre-releases like "4.9.1-rc.4" (a pre-release sorts before its release).
 */

interface Parsed {
  core: [number, number, number];
  pre: Array<string | number>;
}

export function parseVersion(input: string): Parsed | null {
  const m = /^\s*v?(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:-([0-9A-Za-z.-]+))?\s*$/.exec(input);
  if (!m) return null;
  const pre = m[4] ? m[4].split(".").map((p) => (/^\d+$/.test(p) ? Number(p) : p)) : [];
  return { core: [Number(m[1]), Number(m[2] ?? 0), Number(m[3] ?? 0)], pre };
}

/** -1 if a < b, 0 if equal, 1 if a > b. Throws on unparseable input. */
export function compareVersions(a: string, b: string): number {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  if (!pa || !pb) throw new Error(`Cannot compare versions "${a}" and "${b}"`);
  for (let i = 0; i < 3; i++) {
    if (pa.core[i] !== pb.core[i]) return pa.core[i]! < pb.core[i]! ? -1 : 1;
  }
  if (pa.pre.length === 0 && pb.pre.length === 0) return 0;
  if (pa.pre.length === 0) return 1;
  if (pb.pre.length === 0) return -1;
  for (let i = 0; i < Math.max(pa.pre.length, pb.pre.length); i++) {
    const x = pa.pre[i];
    const y = pb.pre[i];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    if (x === y) continue;
    if (typeof x === "number" && typeof y === "number") return x < y ? -1 : 1;
    return String(x) < String(y) ? -1 : 1;
  }
  return 0;
}

export type Relation = "regression" | "duplicate_needs_update" | "unknown_version";

/**
 * A report matches an issue that was closed as fixed in `fixedIn`.
 * - reporter on fixedIn or later → regression (the fix didn't hold): reopen.
 * - reporter on an older version → duplicate: they just need to update.
 */
export function regressionOrDuplicate(reporterVersion: string | undefined, fixedIn: string): {
  relation: Relation;
  explanation: string;
} {
  if (!reporterVersion || !parseVersion(reporterVersion)) {
    return { relation: "unknown_version", explanation: "The reporter's app version is unknown, so regression vs. duplicate can't be decided yet." };
  }
  const cmp = compareVersions(reporterVersion, fixedIn);
  if (cmp >= 0) {
    return {
      relation: "regression",
      explanation: `Reporter is on ${reporterVersion}, which is the same as or newer than the fix in ${fixedIn}: the bug is back (regression).`,
    };
  }
  return {
    relation: "duplicate_needs_update",
    explanation: `Reporter is on ${reporterVersion}, older than the fix in ${fixedIn}: it's the known, already-fixed bug; they need to update.`,
  };
}
