import { inCountry, type CloudPrice } from "./cloudPrice";
import { formatDay } from "./format";
import { PEOPLE } from "./freePlan";
import type { PortalSubscription } from "./portalApi";
import { priceWithEstimate, type Pricing } from "./pricing";
import type { Region } from "./visitorCurrency";

/**
 * The words around changing plan: Team monthly, Team yearly, Business.
 *
 * The backend decides which changes are offered and when each takes effect;
 * this turns that into the button and the sentence confirmed before it. The
 * rule behind every sentence is the backend's: paying more, sooner (monthly to
 * yearly, Team monthly to Business) happens now with the difference charged;
 * everything else waits for the paid period, and nothing is refunded.
 */
const TEAM_MONTHLY = "onecamp_cloud_team";
const TEAM_YEARLY = "onecamp_cloud_team_yearly";

/** The period a subscription is paid by. */
export function paidBy(planCode: string): "month" | "year" {
  return planCode === TEAM_YEARLY ? "year" : "month";
}

/** Whether a change happens now (true) or at the end of the paid period. */
export function changesNow(to: string, fromPlanCode: string): boolean {
  return fromPlanCode === TEAM_MONTHLY && (to === "yearly" || to === "business");
}

export function switchLabel(to: string, fromPlanCode: string, p: Pricing): string {
  const now = changesNow(to, fromPlanCode);
  switch (to) {
    case "business":
      return now ? `Upgrade to Business, ${PEOPLE.cloud(p.business_seats)}` : "Upgrade to Business when the year ends";
    case "yearly": {
      const free = p.cloud_yearly_free_months > 0 ? `, ${p.cloud_yearly_free_months} months free` : "";
      return now ? `Switch to yearly${free}` : `Switch to Team yearly when this month ends${free}`;
    }
    case "monthly":
      return fromPlanCode === "onecamp_cloud_business" ? "Move down to Team when this month ends" : "Switch to monthly when the year ends";
  }
  return "";
}

/** The sentence confirmed before a change; a price in it has the estimate in the reader's money (priceWithEstimate). */
export function switchConfirm(to: string, fromPlanCode: string, p: Pricing, region: Region | null): string {
  if (changesNow(to, fromPlanCode)) {
    const what =
      to === "business"
        ? `Business is ${priceWithEstimate(p, p.business_inr, region, " a month")} for a larger machine ${PEOPLE.cloud(p.business_seats)}. Your workspace moves to it in the next quiet hours, or at once if you choose Move now.`
        : "The yearly price applies from your next renewal.";
    return `Razorpay charges the difference for the rest of this month now. ${what} Payments are final; we do not offer refunds. Go ahead?`;
  }
  const when = fromPlanCode === TEAM_YEARLY ? "the paid year ends" : "this paid month ends";
  return `This takes effect when ${when}. Nothing is charged until then, and what you have paid for is not refunded. Schedule it?`;
}

/** What a change to a live price is made from. */
type SizedFrom = Pick<PortalSubscription, "plan_code" | "seats" | "price_paise" | "server_region" | "next_due_date">;

/** A sum before GST as this reader pays it; with a period, "a month" or "a year" after it. */
type Say = (paise: number, period?: CloudPrice["period"]) => string;

/**
 * Whether a change to a live price starts now, by the store's rule: a dearer
 * price for the same period does, everything else waits for the paid period to
 * end. Null when the store doesn't say what is paid now.
 */
export function sizeStartsNow(q: CloudPrice, from: SizedFrom): boolean | null {
  if (q.period !== paidBy(from.plan_code)) return false;
  return from.price_paise ? (q.price_paise ?? 0) > from.price_paise : null;
}

/** How much of the paid period is still to come, from 0 to 1; null when its end isn't known. */
function restOfPeriod(period: CloudPrice["period"], ends: string | null, now: number): number | null {
  const end = new Date(ends ?? "");
  if (Number.isNaN(end.getTime())) return null;
  const [y, m, d] = [end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate()];
  const lastOfMonthBefore = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const start = period === "year" ? Date.UTC(y - 1, m, d) : Date.UTC(y, m - 1, Math.min(d, lastOfMonthBefore));
  return Math.min(1, Math.max(0, (end.getTime() - now) / (Date.UTC(y, m, d) - start)));
}

/** The sentence confirmed before a change to a live price: what is paid now, the new price, the server, and what leaves today. */
export function sizeConfirm(q: CloudPrice, from: SizedFrom, say: Say, now = Date.now()): string {
  const here = from.server_region;
  const there = q.server_region;
  const server =
    q.people === from.seats
      ? ` Your workspace stays on the server it has${here ? `, ${inCountry(here.name)}` : ""}.`
      : here && there?.code === here.code
        ? ` Your server stays ${inCountry(here.name)}. If you need a bigger machine, we move your workspace to one there.`
        : there
          ? `${here ? ` Your server stands ${inCountry(here.name)} now.` : ""} If your workspace needs another server, that one stands ${inCountry(there.name)}.`
          : "";
  const own = paidBy(from.plan_code);
  const sum = say(q.price_paise ?? 0, q.period);
  const price = `${from.price_paise ? `You pay ${say(from.price_paise, own)} now; the new price is` : "The new price is"} ${sum}.${server}`;
  const starts = sizeStartsNow(q, from);
  if (starts === false) {
    const day = from.next_due_date ? ` on ${formatDay(from.next_due_date)},` : "";
    return `${price} It starts${day} when your paid ${own} ends. Nothing is charged today, and what you have paid for is not refunded. Schedule it?`;
  }
  const charged = `Razorpay charges the difference for the rest of this ${own}`;
  if (starts === null)
    return `${price} If that is more than you pay now, it starts now and ${charged}. If it is not, it starts when your paid ${own} ends. Payments are final; we do not offer refunds. Go ahead?`;
  const rest = restOfPeriod(own, from.next_due_date, now);
  const today = rest === null ? 0 : Math.round((((q.price_paise ?? 0) - (from.price_paise ?? 0)) * rest) / 100) * 100;
  return `${price} It starts now: ${charged} today${today > 0 ? `, about ${say(today)}` : ""}. Payments are final; we do not offer refunds. Go ahead?`;
}
