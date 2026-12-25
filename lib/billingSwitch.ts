import { inCountry, type CloudPrice } from "./cloudPrice";
import { PEOPLE } from "./freePlan";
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

/**
 * The sentence confirmed before a change to a live price. The page isn't told
 * what the customer pays now, so it says the store's rule: a dearer price for
 * the same period starts now, everything else waits. `sum` is the new price as
 * the page shows it.
 */
export function sizeConfirm(q: CloudPrice, from: { plan_code: string; seats: number }, sum: string): string {
  const server =
    q.people === from.seats
      ? " Your workspace stays on the server it has."
      : q.server_region
        ? ` If your workspace needs another server, that one stands ${inCountry(q.server_region.name)}.`
        : "";
  const price = `The new price is ${sum}.${server}`;
  if (q.period !== paidBy(from.plan_code))
    return `${price} It starts when your paid ${paidBy(from.plan_code)} ends. Nothing is charged until then, and what you have paid for is not refunded. Schedule it?`;
  return `${price} If that is more than you pay now, it starts now and Razorpay charges the difference for the rest of this ${q.period}. If it is not, it starts when your paid ${q.period} ends. Payments are final; we do not offer refunds. Go ahead?`;
}
