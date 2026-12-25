import type { Pricing } from "./pricing";

/**
 * Whether a server can be had for one more Cloud customer, as the store
 * answers it in /onecamp/pricing (cloud_stock) and in a refused checkout.
 *
 * A machine is ordered once a customer has paid, so a plan is not sold while
 * none can be had, and the page says so before the form. The page goes by
 * can_buy alone, never by the word of the state. A store that sends no answer
 * leaves the page as it is without one.
 */
export type CloudSize = "team" | "business";

export interface StockAnswer {
  /** available, none, paused or unknown; a word this page doesn't know is said as none. */
  state: string;
  /** Whether the checkout would take the order now. */
  can_buy: boolean;
  where?: { code: string; name: string };
  /** How soon the workspace is there after the payment: hours, day or days. */
  ready?: string;
  checked_at?: string;
  /** The checkout's own words, when it refused the order. */
  said?: string;
}

export type CloudStock = Partial<Record<CloudSize, StockAnswer>>;

export const peopleOn = (p: Pricing, size: CloudSize) => (size === "business" ? p.business_seats : p.cloud_seats);

/** An order for this size would be refused. */
export const shut = (a: StockAnswer | undefined): boolean => a?.can_buy === false;

/** An answer older than this isn't said. */
const STANDS = 30 * 60_000;

/** The answers checked in the last half hour; the others are left out, as if the store had not answered. */
export function standingStock(stock: CloudStock | undefined, now: number): CloudStock | undefined {
  if (!stock) return undefined;
  return Object.fromEntries(Object.entries(stock).filter(([, a]) => !(now - Date.parse(a.checked_at ?? "") > STANDS)));
}

const READY: Record<string, string> = {
  hours: "Usually ready the same day.",
  day: "Usually ready within a day.",
  days: "Usually ready within three days.",
};
const country = (name: string) => (name === "United Kingdom" ? `the ${name}` : name);

/** What a buyer reads: the fact, then what follows from it. Null when there is nothing to say. `moveTo`: the plan a running workspace would move to; its owner reads only what stands in the way. */
export function stockWords(a: StockAnswer | undefined, people: number, moveTo?: string): { fact: string; rest: string } | null {
  if (!a) return null;
  if (!shut(a)) {
    if (moveTo || a.state !== "available" || !a.can_buy) return null;
    return { fact: `A server for ${people} people is available now${a.where?.name ? `, in ${country(a.where.name)}` : ""}.`, rest: READY[a.ready ?? ""] ?? "" };
  }
  const so = moveTo ? `so you can't move to ${moveTo} yet` : "so we don't take your money";
  if (a.state === "paused") {
    const closed = "We aren't taking new Cloud orders at the moment";
    return moveTo ? { fact: `${closed}, ${so}.`, rest: "" } : { fact: `${closed}.`, rest: "We don't take your money until we do." };
  }
  return { fact: `No server for ${people} people is available right now, ${so}.`, rest: a.state === "none" ? "We check every few minutes." : "" };
}

/** The shut pay button's own words. */
export const shutButton = (a: StockAnswer | undefined) => (a?.state === "paused" ? "Not taking new Cloud orders now" : "No server available right now");
