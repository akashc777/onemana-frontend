import { formatDay, formatINR } from "./format";
import type { Pricing } from "./pricing";

/**
 * The one exception to "no refunds", as the refund policy has it: a new Cloud
 * workspace that gets no working server in time has everything paid for it sent back.
 *
 * Every sentence of the site that says so is built here, and each of them is
 * empty while the store makes no such promise (0 days, or no word of it), so
 * a page can't promise it on its own. lib/refundClaims.test.ts holds that.
 * Until then a sale of Cloud points to the policy (CLOUD_FINAL): the exception
 * stands there all the same, so no page beside it says there is none.
 */

/** What the store says of a subscription's money: when it goes back, or that it has. */
export interface MoneyBack {
  /** due: the workspace waits for its server; sent: the money is on its way; done: it has gone back. */
  state: string;
  /** The day it goes back if no server has come; none once that day is over. */
  by?: string;
  /** In the currency's smallest unit: all that was charged, or only the rest where a part had gone back before. */
  sum?: number;
  currency?: string;
  at?: string;
}

/** Within how many days of the payment a server comes or the money goes back; 0 while that isn't promised. */
export function moneyBackDays(p: Pricing): number {
  const n = p.money_back_days ?? 0;
  return p.cloud_configured && Number.isInteger(n) && n > 0 ? n : 0;
}

const inDays = (n: number) => (n === 1 ? "1 day" : `${n} days`);
const exception = (days: number) => `f we can't give you a working server within ${inDays(days)} of your payment, we send all of it back.`;

const FINAL = "Payments are final";
const OTHERWISE = "Otherwise payments are final";

/** The rule where a new Cloud workspace is sold, while the store says no days. */
export const CLOUD_FINAL = `${FINAL}, with the one exception in our refund policy.`;

/** On the checkout, under the line about the server. */
export const moneyBackPromise = (days: number) => (days > 0 ? `I${exception(days)} You don't have to ask. ${OTHERWISE}.` : "");

/** After the pricing page's answer about refunds, which stays a no. `cloud`: Cloud is on sale, so with no days it points to the policy. */
export const moneyBackAnswer = (days: number, cloud = false) =>
  days > 0 || cloud ? ` There is one exception to no refunds, for OneCamp Cloud: i${days > 0 ? exception(days) : "t is in our refund policy."}` : "";

/** The sentence by the pay button (paymentTerms) with the exception itself in place of the pointer to it. */
export const termsWithException = (terms: string, days: number) => (days > 0 ? terms.replace(CLOUD_FINAL, `I${exception(days)} ${OTHERWISE}; we do not offer refunds.`) : terms);

/** The last sentence of the money rule, under cards that sell Cloud too. */
export const finalRule = (days: number) => (days > 0 ? `${FINAL}, unless we can't give you a working Cloud server within ${inDays(days)} of your payment.` : `${FINAL}.`);

/**
 * In the owner's question before a workspace is ended by hand: the store pays
 * back one that was paid and never ran. A workspace with a subscription was
 * made by its first charge; a test one has none.
 */
export const endingPaysBack = (w: { subscription_id?: string | null; live_at?: string | null; state: string }, days: number) =>
  days > 0 && w.subscription_id && !w.live_at && !["live", "suspended", "terminated"].includes(w.state)
    ? "This customer paid and never had a working server, so everything they paid goes back to them by itself, and they get a mail about it."
    : "";

const sumWords = ({ sum, currency = "INR" }: MoneyBack) =>
  "your money back" +
  (sum ? ` (${(currency === "INR" ? formatINR(sum) : new Intl.NumberFormat("en-US", { style: "currency", currency }).format(sum / 100)).replace(/\.00$/, "")})` : "");

/**
 * What the account says of it; nothing for a state this page doesn't know.
 * settingUp: its day is over, and its server is being set up at that moment,
 * which the policy gives one more day. ordered: when it was ordered, for an
 * account with several orders, so that each sentence names its own.
 */
export function moneyBackLine(m: MoneyBack | undefined, settingUp = false, ordered?: string): string {
  const line = lineOf(m, settingUp);
  return line && ordered ? `Your order of ${formatDay(ordered)}: ${line[0].toLowerCase()}${line.slice(1)}` : line;
}

function lineOf(m: MoneyBack | undefined, settingUp: boolean): string {
  if (m?.state === "due" && m.by) return `If your server isn't ready by ${formatDay(m.by)}, we send back everything you paid. You don't have to ask.`;
  if (m?.state === "due" && settingUp) return "We're setting up your server right now. If it isn't ready within one more day, we send back everything you paid.";
  if (m?.state === "due") return "No working server came in time, so we're sending back everything you paid. You don't have to ask.";
  if (m?.state !== "sent" && m?.state !== "done") return "";
  const sent = m.at ? `we sent ${sumWords(m)} on ${formatDay(m.at)}` : `we've sent ${sumWords(m)}`;
  return `No working server came in time, so ${sent}. Your bank usually shows it within 5 to 7 working days. The subscription for that order has ended and nothing more is charged for it.`;
}
