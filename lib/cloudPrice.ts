// The live price of a Cloud workspace: the one place that asks for it and puts
// it into words.
//
// A Cloud workspace is a server of its own, so its price follows the server
// that is in stock for the number of people. The store works the price out;
// the site only asks and shows. While pricing.cloud_live is off or missing,
// nothing here is drawn and Cloud is sold at its fixed prices, as before.

import { FREE_SEATS } from "./freePlan";
import type { Pricing } from "./pricing";
import { site } from "./site";
import { SEAT_COSTS } from "./teamCost";

export type CloudPeriod = "month" | "year";
export type NoPrice = "too_many_people" | "out_of_stock" | "not_read" | "paused";

export interface CloudSize {
  code: string;
  people_to: number;
  memory_gb?: number;
  cores?: number;
  disk_gb?: number;
  disk?: string;
}

export interface CloudPrice {
  live: boolean;
  people: number;
  period: CloudPeriod;
  size: CloudSize | null;
  /** The country that was asked for: "any", or one by name, also when it has no server. */
  region: { code: string; name: string } | null;
  /** The country the machine of this price stands in; null when there is no price. */
  server_region: { code: string; name: string } | null;
  /** Every country with a server of this size now, each with its own price. */
  regions: { code: string; name: string; price_paise: number }[];
  /** Before GST; a year's whole sum when the period is a year. Null when there is no price. */
  price_paise: number | null;
  price_with_gst_paise: number | null;
  months: number;
  /** One person's month. */
  per_person_paise: number;
  read_at: string;
  stale: boolean;
  reason: NoPrice | "";
}

export interface CloudQuote extends CloudPrice {
  quote_id: string;
  held_until: string;
  state?: "held" | "expired" | "used";
}

/** What /onecamp/pricing says of the live prices. */
export interface CloudLive {
  on: boolean;
  read_at: string;
  stale: boolean;
  from_paise: number;
  sizes: { code: string; people_to: number; price_paise: number; region_name: string }[];
}

export interface CloudChoice {
  people: number;
  region: string;
  period: CloudPeriod;
}

/** The countries Cloud's servers can stand in, for a store that doesn't send its own list. */
export const CLOUD_COUNTRIES: readonly { code: string; name: string }[] = [
  { code: "any", name: "Any country" },
  { code: "ca", name: "Canada" },
  { code: "fr", name: "France" },
  { code: "de", name: "Germany" },
  { code: "pl", name: "Poland" },
  { code: "gb", name: "United Kingdom" },
  { code: "sg", name: "Singapore" },
  { code: "au", name: "Australia" },
];

/** The number the page opens on when a link names none. */
export const FIRST_PEOPLE = 30;
export const MOST_PEOPLE = 100000;
/** Numbers a buyer can press instead of typing. */
export const USUAL_PEOPLE = [10, 30, 60, 100, 250] as const;

/**
 * The live prices, or null while they are off or missing. On with no size to
 * sell is still live, from nothing: the fixed price is not for sale then, so
 * it must not come back.
 */
export function cloudLive(p: Pricing): CloudLive | null {
  const live = p.cloud_live;
  if (!live?.on) return null;
  return live.from_paise > 0 && live.sizes?.length > 0 ? live : { ...live, from_paise: 0, sizes: [] };
}

/** The least a month of Cloud costs, in rupees before GST: live, or the fixed price while live is off. Null when nothing can be sold now. */
export function cloudFromInr(p: Pricing): number | null {
  const live = cloudLive(p);
  if (!live) return p.cloud_inr;
  return live.from_paise > 0 ? live.from_paise / 100 : null;
}

/** Cloud's live offer for the page's structured data: the range of the sizes on sale, good for a day. None when nothing can be sold. */
export function liveOffers(live: CloudLive, now: number) {
  const sums = live.sizes.map((s) => s.price_paise / 100).filter((n) => n > 0);
  if (sums.length === 0) return [];
  return [
    {
      "@type": "AggregateOffer",
      lowPrice: String(Math.min(...sums)),
      highPrice: String(Math.max(...sums)),
      offerCount: sums.length,
      priceCurrency: "INR",
      priceValidUntil: new Date(now + 86400000).toISOString().slice(0, 10),
      name: "OneCamp Cloud, monthly, by team size",
    },
  ];
}

/** The whole number of people in what was typed ("1,200" is twelve hundred), or null while it holds none. */
export function peopleIn(text: string): number | null {
  const digits = text.replace(/[\s,'\u00a0\u202f_]/g, "");
  const n = /^\d+$/.test(digits) ? Number(digits) : 0;
  return n >= 1 ? Math.min(MOST_PEOPLE, n) : null;
}

/** The next number up or down: ones to 30, fives to 100, then twenty-fives. */
export function stepPeople(n: number, way: 1 | -1): number {
  const at = way === 1 ? n : n - 1;
  const step = at < 30 ? 1 : at < 100 ? 5 : 25;
  const next = way === 1 ? (Math.floor(n / step) + 1) * step : (Math.ceil(n / step) - 1) * step;
  return Math.min(MOST_PEOPLE, Math.max(1, next));
}

/** The choice a link names. */
export function choiceFromParams(q: { people?: string | null; region?: string | null; period?: string | null }): CloudChoice {
  return {
    people: peopleIn(q.people ?? "") ?? FIRST_PEOPLE,
    region: /^[a-z]{2,8}$/.test(q.region ?? "") ? q.region! : "any",
    period: q.period === "year" ? "year" : "month",
  };
}

export function buyHref(c: CloudChoice): string {
  return `/buy?plan=cloud&people=${c.people}&region=${c.region}&period=${c.period}`;
}

/** What the page's own pricing already says for a number of people, before the first live answer. */
export function priceFromSizes(live: CloudLive, people: number): CloudPrice | null {
  const s = [...live.sizes].sort((a, b) => a.people_to - b.people_to).find((x) => x.people_to >= people && x.price_paise > 0);
  if (!s) return null;
  return {
    live: true,
    people,
    period: "month",
    size: { code: s.code, people_to: s.people_to },
    region: { code: "any", name: "Any country" },
    server_region: { code: "", name: s.region_name },
    regions: [],
    price_paise: s.price_paise,
    price_with_gst_paise: null,
    months: 1,
    per_person_paise: Math.round(s.price_paise / people),
    read_at: live.read_at,
    stale: live.stale,
    reason: "",
  };
}

/** Whether the store has no machine of a size at all: refused for any country, or for one while no other has it. */
export function refusedEverywhere(p: CloudPrice | null): boolean {
  return p?.reason === "out_of_stock" && (p.region?.code === "any" || p.regions.length === 0);
}

/**
 * The list of sizes under an answer. The list may have been read earlier, or
 * leave out a size that is gone; either way the size the answer has just
 * refused stands in it with no price. Refused in one country alone, it stands
 * there with the cheapest of the others, never with the country that has just
 * refused it. While nothing can be confirmed there is no list.
 */
export function sizesBeside(sizes: CloudLive["sizes"], answer: CloudPrice | null): CloudLive["sizes"] {
  if (answer?.reason === "not_read" || (answer?.reason === "paused" && answer.region?.code === "any")) return [];
  const gone = answer?.reason === "out_of_stock" ? answer.size : null;
  if (!answer || !gone) return sizes;
  const [other] = refusedEverywhere(answer) ? [] : [...answer.regions].sort((a, b) => a.price_paise - b.price_paise);
  if (other && !sizes.some((s) => s.code === gone.code && s.region_name === answer.region?.name)) return sizes;
  // The list is by the month, and a year's sum is eleven of them.
  const month = other ? Math.round(other.price_paise / (answer.period === "year" ? 11 : 1)) : 0;
  return [...sizes.filter((s) => s.code !== gone.code), { code: gone.code, people_to: gone.people_to, price_paise: month, region_name: other?.name ?? "" }].sort((a, b) => a.people_to - b.people_to);
}

/** GST, which a buyer in India pays on top of a Cloud price. */
const GST = 0.18;

/** What a reader is charged for a sum before GST: with it in India, the sum itself elsewhere. */
export function chargedPaise(beforeGst: number, inIndia: boolean | undefined): number {
  return inIndia ? Math.round(beforeGst * (1 + GST)) : beforeGst;
}

/** The sum a price charges this reader: the store's own total with GST in India. */
export function chargedOf(p: CloudPrice, inIndia: boolean | undefined): number {
  return (inIndia && p.price_with_gst_paise) || chargedPaise(p.price_paise ?? 0, inIndia);
}

/** Whether an answer is for this choice, and not for the one before it. */
export function answers(p: CloudPrice, c: CloudChoice): boolean {
  return p.people === c.people && p.period === c.period && p.region?.code === c.region;
}

const PATH = "/onecamp/cloud";

/** The store's answer as a price, or null when it is not one. */
export function asPrice<T extends CloudPrice>(json: unknown): T | null {
  const body = ((json as { data?: unknown } | null)?.data ?? json) as T | null;
  if (!body || body.live !== true || !Array.isArray(body.regions)) return null;
  const sold = typeof body.price_paise === "number" && body.price_paise > 0 && !!body.size && !!body.server_region;
  if (!sold && !body.reason) return null;
  // The store names every country it sells in, with no sum where it has no machine now: those can't be bought.
  const regions = body.regions.filter((r) => typeof r.price_paise === "number");
  if (!sold) return { ...body, regions };
  // The price's own country costs what the price says, also where the list beside it was read earlier.
  return { ...body, regions: regions.map((r) => (r.code === body.server_region!.code ? { ...r, price_paise: body.price_paise! } : r)) };
}

/** The store takes so many questions a minute from one place. */
class AskedTooOften extends Error {}

/** Why the page has no price to show, in the buyer's words. */
export function notLoadedWords(why: unknown): string {
  return why instanceof AskedTooOften ? "Many prices were asked for in a short time. Wait a minute." : "The live price did not load.";
}

async function ask<T extends CloudPrice>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${site.backendUrl}${PATH}${path}`, init);
  if (res.status === 429) throw new AskedTooOften();
  const price = asPrice<T>(await res.json().catch(() => null));
  // 409 carries the same body with the reason there is no price.
  if (!price || (!res.ok && res.status !== 409)) throw new Error("no answer");
  return price;
}

const post = (body: unknown): RequestInit => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

/** `anew`: past what the browser keeps of an answer for a minute. */
export function fetchCloudPrice(c: CloudChoice, signal?: AbortSignal, anew = false): Promise<CloudPrice> {
  return ask(`/price?people=${c.people}&region=${encodeURIComponent(c.region)}&period=${c.period}`, { signal, ...(anew && { cache: "no-cache" as const }) });
}

/** Holds the price for half an hour. Without a price the answer has a reason and no quote_id. */
export function askQuote(c: CloudChoice): Promise<CloudQuote> {
  return ask<CloudQuote>("/quote", post(c));
}

/** A quote as it was given, and whether it still holds. */
export function fetchQuote(id: string): Promise<CloudQuote> {
  return ask<CloudQuote>(`/quote/${encodeURIComponent(id)}`);
}

/** What the wait list does with an address, said beside the field that takes it. */
export const WAIT_KEEPS = "We write to you once, when such a server is there, and then delete your address.";

/** What joinWait answers when such a server is there already: nothing was written down, so the price is read again. */
export const THERE_NOW = "There is a server for you now, so we are reading its price again.";

/**
 * Puts an address on the wait list. Answers "" once it is there, and otherwise
 * what is wrong: the store's own words for an address it refuses or cannot
 * save. The store never says whether an address was known.
 */
export async function joinWait(email: string, c: CloudChoice): Promise<string> {
  const res = await fetch(`${site.backendUrl}${PATH}/wait`, post({ email, people: c.people, region: c.region })).catch(() => null);
  if (res?.ok) return ((await res.json().catch(() => null)) as { in_stock?: boolean } | null)?.in_stock ? THERE_NOW : "";
  if (res?.status === 409) return "This list is closed. Load the page again to see today's price.";
  const said = res && (res.status === 400 || res.status === 503) ? ((await res.json().catch(() => null)) as { msg?: string } | null)?.msg : "";
  return said || "That didn't work just now. Try again in a minute.";
}

/** Whether two answers are the same thing to a buyer: the sum, the period, the size and the country. */
export function sameDeal(a: CloudPrice | null, b: CloudPrice | null): boolean {
  return !!a && !!b && a.price_paise === b.price_paise && a.period === b.period && a.size?.code === b.size?.code && a.server_region?.name === b.server_region?.name;
}

/** What a quote means to a buyer who sees this price: the same deal, a new one to accept, or none. */
export function quoteOutcome(shown: CloudPrice | null, q: CloudQuote | null): "held" | "changed" | "gone" {
  if (!shown || !q?.price_paise || !q.quote_id) return "gone";
  return sameDeal(shown, q) ? "held" : "changed";
}

/** How long the price on the checkout holds. */
export function heldWords(until: string, over: boolean, locale?: string): string {
  if (over) return "The time for this price ran out. We check it again before you pay.";
  if (!until) return "We hold the price for 30 minutes once you begin.";
  return `This price is held for you until ${new Date(until).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" })}.`;
}

/** "in Canada", "in the United Kingdom". */
export function inCountry(name: string): string {
  return `in ${/^(United|Netherlands)/.test(name) ? "the " : ""}${name}`;
}

/** "1 person", "1,200 people". */
export function peopleWords(n: number): string {
  return `${n.toLocaleString("en-US")} ${n === 1 ? "person" : "people"}`;
}

/**
 * Whether there is a server for this many people, and when it is ordered.
 * `customer`: their workspace runs already, so a change orders one only when
 * it needs another machine, and that isn't always today.
 */
export function availableLine(p: CloudPrice, customer = false): string {
  if (!p.server_region) return "";
  return `A server for ${peopleWords(p.people)} is available ${inCountry(p.server_region.name)}.${customer ? "" : " We order it the moment you pay."}`;
}

/** What that server is made of. */
export function machineLine(p: CloudPrice): string {
  const s = p.size;
  const parts = [s?.memory_gb && `${s.memory_gb} GB of memory`, s?.disk_gb && `${s.disk_gb} GB of ${s.disk === "nvme" ? "NVMe" : "SSD"} storage`].filter(Boolean);
  return parts.length ? `A machine of your own: ${parts.join(" and ")}.` : "";
}

/** "Read from our supplier 3 minutes ago." Without a clock (the server's HTML) it names the time instead. */
export function readLine(readAt: string, now: number | null): string {
  const at = Date.parse(readAt);
  if (!Number.isFinite(at)) return "";
  if (now === null) return `Read from our supplier at ${new Date(at).toISOString().slice(11, 16)} UTC.`;
  const min = Math.max(0, Math.round((now - at) / 60000));
  const ago = min < 1 ? "just now" : min === 1 ? "1 minute ago" : min < 60 ? `${min} minutes ago` : min < 120 ? "over an hour ago" : `${Math.floor(min / 60)} hours ago`;
  return `Read from our supplier ${ago}.`;
}

/** The shop is shut for a while. */
export const NOT_TAKING = "We aren't taking new Cloud orders at the moment.";

/** Why there is no price, in the buyer's words; `until`: what happens to their money meanwhile. */
export function noPriceWords(reason: NoPrice, c: CloudChoice, countryName?: string, customer = false): { title: string; until?: string; text: string } {
  if (reason === "too_many_people")
    return { title: "Write to us", text: `We size a workspace for ${c.people.toLocaleString("en-US")} people by hand. Tell us about your team and we answer with a price.` };
  if (reason === "out_of_stock")
    return {
      title: `No server of this size is available ${countryName ? `${inCountry(countryName)} ` : ""}right now.`,
      until: customer ? "Your plan stays as it is until one is." : "We don't take your money until one is.",
      text: `We can't say yet what ${countryName ? `a server ${inCountry(countryName)}` : "one"} will cost.`,
    };
  if (reason === "paused")
    return customer
      ? { title: NOT_TAKING, until: "Your plan stays as it is.", text: "You can change it once we take orders again." }
      : { title: NOT_TAKING, until: "We don't take your money until we do.", text: "" };
  return { title: "We can't confirm a server right now.", text: "Our supplier has not answered for a while, so there is no price we can promise." };
}

/** What the payment window says is being bought. */
export function liveCheckoutDescription(p: CloudPrice | null): string {
  return p?.size && p.server_region ? `OneCamp Cloud for up to ${p.size.people_to} people, ${p.period === "year" ? "yearly" : "monthly"}, server ${inCountry(p.server_region.name)}` : "OneCamp Cloud";
}

/** What stays true of every Cloud workspace, said before paying. */
export const CLOUD_FACTS = [
  "Your own server, with nobody else on it.",
  "The price you buy at stays yours while the subscription runs.",
  "If your team outgrows the size for a whole month, we email you the next size's price and you decide. Nobody is locked out, and the charge never rises by itself.",
  `A self-host licence comes with it for as long as Cloud is paid. After it ends you have 14 days to export your data; the free key runs OneCamp on your own server for up to ${FREE_SEATS} people.`,
] as const;

/** From here on the tools Cloud replaces are worth setting beside it. */
const COMPARE_FROM = 16;

/**
 * Cloud's month beside the tools it replaces, in dollars at the list prices
 * they ask when billed yearly, and the one of them that alone costs less, if
 * one does. Null for a small team, and without a rate to compare at.
 */
export function besideTools(people: number, monthPaise: number, usdRate: number): BesideTools | null {
  return people < COMPARE_FROM ? null : toolsBeside(people, monthPaise, usdRate);
}

interface BesideTools {
  both: number;
  less: { name: string; usd: number } | null;
}

/** The same for a team of any size, where the reader is comparing already. */
export function toolsBeside(people: number, monthPaise: number, usdRate: number): BesideTools | null {
  if (!(usdRate > 0) || !(monthPaise > 0)) return null;
  const tools = SEAT_COSTS.filter((t) => t.when !== "ai").map((t) => ({ name: t.name, usd: t.usd * people }));
  const least = tools.reduce((a, b) => (b.usd < a.usd ? b : a));
  return { both: tools.reduce((n, t) => n + t.usd, 0), less: least.usd < monthPaise / 100 / usdRate ? least : null };
}
