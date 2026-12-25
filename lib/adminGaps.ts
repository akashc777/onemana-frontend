// The logic behind the admin screens for what was curl-only (OM10): which
// machine orders need a person, the typed confirm for erasing a workspace,
// the one line about the daily journey, and the one about whether Cloud is on
// sale. Pure, so it is tested as is.

import type { CloudSize } from "./cloudStock";
import { businessOffered } from "./paymentTerms";
import type { Pricing } from "./pricing";

export interface JourneyStep {
  name: string;
  ok: boolean;
  ms: number;
  detail?: string;
}

export interface JourneyReport {
  ran_at: string;
  steps: JourneyStep[];
  problems?: string[];
}

/** needsSettling: a machine order attempt whose checkout did not answer
 *  cleanly. Until a person settles it, nothing more is bought. */
export function needsSettling(o: { state: string }): boolean {
  return o.state === "ordering";
}

/** terminateConfirmed: the typed text is the workspace's own address. The
 *  backend checks the same, case aside. */
export function terminateConfirmed(typed: string, address: string): boolean {
  const want = address.trim().toLowerCase();
  return want !== "" && typed.trim().toLowerCase() === want;
}

/** journeySummary is one line about the last walk of the buyer's path. */
export function journeySummary(r: JourneyReport | null): string {
  if (!r) return "The daily journey has not run yet.";
  const when = new Date(r.ran_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
  const failed = r.steps.filter((s) => !s.ok).map((s) => s.name);
  if (failed.length === 0 && !(r.problems ?? []).length) return `Passed on ${when}: all ${r.steps.length} steps.`;
  const what = failed.length ? failed.join(", ") : (r.problems ?? []).join("; ");
  return `Failed on ${when}: ${what}.`;
}

/** The store's answer to the owner, by size: why, and one of four causes when it is one of them. */
export type ServerStock = Partial<Record<CloudSize, { state: string; reason?: string; cause?: string }>>;

const CAUSES: Record<string, string> = {
  no_server: "no server in stock fits your prices and settings",
  limit_reached: "the limit on your card at OVH is reached, or isn't set",
  no_card: "OVH has no valid card on file",
  key_rights: "the store's key may not ask OVH about your card, so the key must be approved again",
};
const NAMES: Record<CloudSize, string> = { team: "Team", business: "Business" };

/** saleLine says which Cloud plans are on sale and why the others aren't, and
 *  `more`, the store's own words where the line doesn't have them. Whether one
 *  is sold is the buyers' answer (pricing); without it, the word of the state. */
export function saleLine(stock: ServerStock, pricing: Pricing | null): { line: string; more: string; shut: boolean } | null {
  const sizes = (["team", "business"] as const).filter((s) => stock[s]);
  if (!sizes.length) return null;
  const on: string[] = [];
  const off = new Map<string, string[]>();
  for (const size of sizes) {
    const { state, reason, cause } = stock[size]!;
    const offered = !pricing || (size === "team" ? pricing.cloud_configured : businessOffered(pricing));
    if (offered && (pricing?.cloud_stock?.[size]?.can_buy ?? !["none", "paused"].includes(state))) {
      on.push(NAMES[size]);
      continue;
    }
    const why = offered ? CAUSES[cause ?? ""] ?? (reason || "the store gives no reason") : "no Razorpay plan is set for it";
    off.set(why, [...(off.get(why) ?? []), NAMES[size]]);
  }
  const line = [
    ...(on.length ? [`Cloud is on sale: ${on.join(", ")}.`] : []),
    ...[...off].map(([why, names]) => `${names.length === sizes.length ? "Cloud" : names[0]} isn't sold right now: ${why}.`),
  ].join(" ");
  const own = sizes.flatMap((s) => {
    const { state, reason } = stock[s]!;
    return reason && state !== "available" && !line.includes(reason) ? [[NAMES[s], reason]] : [];
  });
  const same = own.length === sizes.length && new Set(own.map(([, why]) => why)).size === 1;
  return { line, more: same ? own[0][1] : own.map(([name, why]) => `${name}: ${why}`).join(". "), shut: off.size > 0 };
}
