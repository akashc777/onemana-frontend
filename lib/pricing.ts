// Dual-currency pricing. Charges always happen in INR (enforced server-side).
//
// THE RUPEE PRICE IS THE CHARGE. Every other figure is that charge at the
// backend's daily exchange rates (usd_rate, rates), rounded. None is typed
// in anywhere: the two that used to be ($299 and $99) were 14% high and 5%
// low against what a US card was actually charged, and yearly, Business and
// storage had none. See business/onecamp/usdRate.go in onemana-backend.
//
// THE READER'S MONEY FIRST, OUTSIDE INDIA (9 Nov 2026; it was rupees first
// from 10 Oct). Most buyers are abroad, and a buyer who has to convert a
// price in their head before they can weigh it is a buyer who worries about
// what the card will really be charged; checkouts that show the local
// currency convert better. So a price a reader weighs (a plan card, a
// comparison, a sentence) is their money first, marked as an estimate, with
// the rupee charge in ink directly under or beside it: displayPrice. Where
// the money is paid (the pay button, the payment window's own words) the
// rupees come first, because that is the figure the window shows:
// priceWithEstimate. In India it is rupees throughout. currencyNote() goes
// wherever money is paid.

import type { CloudLive } from "./cloudPrice";
import { standingStock, type CloudStock } from "./cloudStock";
import { site } from "./site";
import { fmtLocal, type DisplayCurrency, type Region } from "./visitorCurrency";

export interface Pricing {
  currency: string;
  /** Rupees to the dollar every *_usd was worked out at, and when it was fetched. */
  usd_rate: number;
  usd_rate_at: string;
  /** Rupees to one unit of the dollar and of each display currency (EUR,
   *  GBP, SGD, AUD, CAD), from the same daily fetch, and when. Absent from an
   *  older backend: estimates are then in dollars. See lib/visitorCurrency. */
  rates?: Partial<Record<DisplayCurrency, number>>;
  rates_at?: string;
  lifetime_inr: number;
  lifetime_usd: number;
  lifetime_paise: number;
  cloud_inr: number;
  cloud_usd: number;
  cloud_paise: number;
  cloud_seats: number;
  cloud_configured: boolean;
  /** Yearly. Shown only when cloud_yearly_configured; the backend derives the free months from the two prices. */
  cloud_yearly_inr: number;
  cloud_yearly_usd: number;
  cloud_yearly_paise: number;
  cloud_yearly_free_months: number;
  cloud_yearly_configured: boolean;
  /** Extra file storage, bought from the account page for a live workspace. Shown only when configured. */
  storage_addon_inr: number;
  storage_addon_usd: number;
  storage_addon_paise: number;
  storage_addon_gb: number;
  storage_addon_configured: boolean;
  /** Business: a larger machine for up to business_seats people. Shown only when business_configured. */
  business_inr: number;
  business_usd: number;
  business_paise: number;
  business_seats: number;
  business_configured: boolean;
  /** Buyers outside India are charged the dollar price for the licence (the backend's charge_usd). */
  charge_usd: boolean;
  /** How long a new workspace of each size takes, from the backend's one estimate
   *  (business/onecamp/setupEstimate.go). Absent until the backend answers: the
   *  pages then say no time at all rather than a guess of their own. */
  cloud_setup?: SetupEstimate;
  business_setup?: SetupEstimate;
  /** Cloud's live prices (lib/cloudPrice). Absent or off: Cloud sells at the fixed prices above. */
  cloud_live?: CloudLive;
  /** Whether a server can be had for one more customer of each size (lib/cloudStock). Absent from an older store. */
  cloud_stock?: CloudStock;
  /** Days within which a new Cloud workspace has its server or its money goes back (lib/moneyBack). 0 or absent: not promised. */
  money_back_days?: number;
}

/** How long a new Cloud workspace takes; see setupEstimateFor. */
export interface SetupEstimate {
  /** A free machine of the size is in the pool now. */
  spare: boolean;
  /** Fits in a phrase: "about an hour", "usually within a day". */
  short: string;
  /** Says it whole. */
  sentence: string;
}

/** The estimate for the plan being bought, or null when the backend has not said. */
export function setupEstimateFor(p: Pricing, business: boolean): SetupEstimate | null {
  const e = business ? p.business_setup : p.cloud_setup;
  return e && e.sentence ? e : null;
}

/**
 * Pay once and own it, or pay monthly and we run it.
 *
 * The licence USED to be exactly one month of the managed plan, and the copy
 * leaned on that equality. It stopped being true on 14 September 2026 when the
 * licence went to $299 / Rs 24,999 and cloud stayed where it was.
 *
 * The line was not restated as "about three months of cloud", because the
 * multiple is not the same in both currencies — 299/99 is almost exactly three,
 * 24,999/9,999 is two and a half — and a claim that only holds in dollars is not
 * a claim this page can make. So the frame is the choice itself rather than an
 * arithmetic relationship between two numbers that are now free to move
 * independently.
 */
/** Rupees to the dollar for the fallback below, until the backend answers. */
export const DEFAULT_USD_RATE = 95;

/** A rupee price in whole dollars at a rate, as the backend works it out. */
export function usdAt(paise: number, rate: number): number {
  return paise > 0 && rate > 0 ? Math.round(paise / 100 / rate) : 0;
}

export const defaultPricing: Pricing = {
  currency: "INR",
  usd_rate: DEFAULT_USD_RATE,
  usd_rate_at: "",
  lifetime_inr: 24999,
  lifetime_usd: usdAt(2499900, DEFAULT_USD_RATE),
  lifetime_paise: 2499900,
  cloud_inr: 9999,
  cloud_usd: usdAt(999900, DEFAULT_USD_RATE),
  cloud_paise: 999900,
  cloud_seats: 30,
  cloud_configured: false,
  cloud_yearly_inr: 0,
  cloud_yearly_usd: 0,
  cloud_yearly_paise: 0,
  cloud_yearly_free_months: 0,
  cloud_yearly_configured: false,
  storage_addon_inr: 2999,
  storage_addon_usd: usdAt(299900, DEFAULT_USD_RATE),
  storage_addon_paise: 299900,
  storage_addon_gb: 500,
  storage_addon_configured: false,
  business_inr: 24999,
  business_usd: usdAt(2499900, DEFAULT_USD_RATE),
  business_paise: 2499900,
  business_seats: 100,
  business_configured: false,
  charge_usd: false,
};

/** Fetches live pricing from the backend (revalidated), falling back safely. */
export async function getPricing(): Promise<Pricing> {
  try {
    const res = await fetch(`${site.backendUrl}/onecamp/pricing`, { next: { revalidate: 300 } });
    if (!res.ok) return defaultPricing;
    return onServer((await res.json()) as { data?: Partial<Pricing> });
  } catch {
    return defaultPricing;
  }
}

/** An answer as a page is drawn from it: a stock answer too old to say is left out. */
function onServer(json: { data?: Partial<Pricing> }): Pricing {
  return { ...defaultPricing, ...json.data, cloud_stock: standingStock(json.data?.cloud_stock, Date.now()) };
}

/**
 * The checkout's pricing, asked for this visit: getPricing hands the first
 * reader after a quiet night what it kept from the evening before, and
 * whether a server can be had must not be that old. The kept one stands when
 * the backend takes over two seconds.
 */
export async function pricingForVisit(kept: Pricing): Promise<Pricing> {
  try {
    const res = await fetch(`${site.backendUrl}/onecamp/pricing`, { cache: "no-store", signal: AbortSignal.timeout(2000) });
    return res.ok ? onServer(await res.json()) : kept;
  } catch {
    return kept;
  }
}

/** Client-side pricing fetch (no Next cache options). */
export async function fetchPricingClient(): Promise<Pricing> {
  try {
    const res = await fetch(`${site.backendUrl}/onecamp/pricing`);
    if (!res.ok) return defaultPricing;
    const json = (await res.json()) as { data?: Partial<Pricing> };
    return { ...defaultPricing, ...(json.data ?? {}) };
  } catch {
    return defaultPricing;
  }
}

/*
 * ONE DAY'S RATES ON EVERY PAGE (10 Nov 2026). Each page is rendered at its
 * own moment (every five minutes at most, and a page nobody has opened
 * since keeps the pricing it was rendered with), and the backend's rates
 * move once a day. So on the day they moved, one reader was shown the same
 * ₹9,999 month as "≈ £80" on /pricing and "≈ £79" on a rival page: one
 * function, two days' pound. A page whose rates are a day old asks the
 * backend for the day's, and draws whichever pricing is newer
 * (hooks/useDayPricing).
 */

/** When a pricing's rates were fetched; "" for the built-in fallback, which knows no day. */
function ratesAt(p: Pricing): string {
  return p.rates_at || p.usd_rate_at || "";
}

/** The newer of a page's pricing and another (the backend's answer), by when their rates were fetched. Pure. */
export function newerPricing(page: Pricing, other: Pricing | null | undefined): Pricing {
  return other && ratesAt(other) > ratesAt(page) ? other : page;
}

/** Whether a pricing's rates are a day old or more, when the backend has fetched newer ones (or no day at all). Pure. */
export function ratesOutOfDate(p: Pricing, now = Date.now()): boolean {
  return !(now - Date.parse(ratesAt(p)) < 864e5);
}

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

export function fmtUSD(n: number): string {
  return usd.format(n || 0);
}
export function fmtINR(n: number): string {
  return inr.format(n || 0);
}

/** What one unit of each estimate's currency is called: "₹129.16 to the pound". */
const UNIT_NAME: Record<DisplayCurrency, string> = {
  USD: "dollar",
  EUR: "euro",
  GBP: "pound",
  SGD: "Singapore dollar",
  AUD: "Australian dollar",
  CAD: "Canadian dollar",
};

/**
 * The line under every price list and beside every pay button. A card
 * outside India is charged in rupees and converted by the card's issuer, so
 * the estimate is close, not exact, and saying so here is cheaper than a
 * buyer finding out on their statement. It names the currency the estimate
 * beside it is in (the region's, as localEstimate chooses), and in India,
 * where no estimate is shown, it talks of none. Written before the reader
 * is known (/pricing's answer to "Which currency am I charged in?", sent to
 * every reader from the page's own pricing), it names no rate: the one it
 * could name is the dollar's on the day the page was rendered, while the
 * reader's figures may be in pounds, and at the day's rate.
 */
export function currencyNote(p: Pricing, ctx: { inIndia?: boolean; cloud?: boolean; region?: Region | null } = {}): string {
  const inIndia = ctx.inIndia ?? ctx.region?.inIndia;
  const known = ctx.region != null || inIndia !== undefined;
  const estimate = inIndia || !known ? null : estimateIn(p, ctx.region ?? null);
  const converts = "your card converts at its own rate and may add a small foreign transaction fee.";
  const rupees = estimate
    ? `The estimate is at today's exchange rate (₹${estimate.rate.toFixed(2)} to the ${UNIT_NAME[estimate.currency]}); ${converts}`
    : `${converts.charAt(0).toUpperCase()}${converts.slice(1)}`;
  if (!p.charge_usd) return inIndia ? "You pay in Indian rupees, with a GST invoice." : `You pay in Indian rupees. ${rupees}`;
  // The licence is charged in dollars outside India; Cloud is still a rupee
  // subscription. Say which applies to what this note sits under.
  if (ctx.cloud) return `OneCamp Cloud is billed in Indian rupees. ${rupees}`;
  if (inIndia === true) return "You pay in Indian rupees, with a GST invoice.";
  if (inIndia === false) return "Charged in US dollars: the price shown is the amount on your card.";
  return `The licence is charged in US dollars outside India and in rupees in India. OneCamp Cloud is billed in rupees: ${rupees.charAt(0).toLowerCase()}${rupees.slice(1)}`;
}

/**
 * Rupees in a reader's grouping: en-IN ("₹14,60,000") for India and the
 * international grouping ("₹1,460,000") for everyone else, who would read a
 * lakh comma as a typo. The amount is the same.
 */
const inrIntl = new Intl.NumberFormat("en-US", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export function fmtINRFor(n: number, region: Region | null): string {
  return region?.inIndia ? fmtINR(n) : inrIntl.format(n || 0);
}

/** Rupees to one unit of a currency today, or 0 when the backend has not said. */
function rupeesPer(p: Pricing, currency: DisplayCurrency): number {
  if (currency === "USD") return p.rates?.USD || p.usd_rate || 0;
  return p.rates?.[currency] || 0;
}

/**
 * The currency a reader's estimate is in, and its rupees per unit today: the
 * region's own, else dollars when the region is not known yet (the server's
 * HTML) or its currency has no rate. Null in India, where the rupee is home,
 * and with no rate at all. localEstimate writes with it and currencyNote
 * names it, so the two never disagree.
 */
function estimateIn(p: Pricing, region: Region | null): { currency: DisplayCurrency; rate: number } | null {
  if (region?.inIndia) return null;
  let currency: DisplayCurrency = region?.currency ?? "USD";
  if (!rupeesPer(p, currency)) currency = "USD";
  const rate = rupeesPer(p, currency);
  return rate ? { currency, rate } : null;
}

/** A rupee amount in the estimate's currency, unsigned ("€224"), or "" where localEstimate gives none. */
function estimateFigure(p: Pricing, inr: number, region: Region | null, cents = false): string {
  const estimate = estimateIn(p, region);
  if (!estimate || !(inr > 0)) return "";
  return fmtLocal(inr / estimate.rate, estimate.currency, region?.locale ?? "en-US", cents);
}

/**
 * A rupee amount in the reader's own currency, at the day's rate: "≈ €224",
 * in the currency estimateIn picks. "" in India, and when there is no amount
 * or no rate at all. Worked out, never typed.
 */
export function localEstimate(p: Pricing, inr: number, region: Region | null): string {
  const { figure, approx } = displayPrice(p, inr, region);
  return approx ? `≈ ${figure}` : "";
}

/** A price as a reader compares it: see displayPrice. */
export interface DisplayPrice {
  /** The amount to read and compare: "$258", "222 €", "₹24,999". */
  figure: string;
  /** The figure is an estimate at the day's rate, not the amount charged. */
  approx: boolean;
  /** What the card is charged, when it is not the figure ("₹24,999"); "" when the figure is the charge. */
  charge: string;
  /** The currency the card is charged in: rupees, or dollars for the licence abroad when the backend says so. */
  chargedIn: "INR" | "USD";
}

/**
 * A price in one currency, for a row or a sentence that compares it with
 * other amounts in the reader's money (a rival's per-seat bill, say), so the
 * reader never sets rupees against dollars. Abroad the figure is the
 * estimate in their money and the rupee charge comes with it, in their
 * grouping; in India, and with no rate to estimate with, the rupees alone.
 * The licence, when the backend charges it in dollars abroad (charge_usd),
 * is that exact dollar amount, or the reader's estimate of it with the
 * dollars as the charge. `cents` says a small figure (a price per person)
 * to the cent abroad; rupees stay whole. Worked out, never typed.
 *
 * THE ONE WAY a rupee price becomes the reader's money: the price block, a
 * price in a sentence, the pay button (priceWithEstimate, through
 * localEstimate) and the calculator's licence all say it through here, at
 * the day's rates (hooks/useDayPricing).
 */
export function displayPrice(p: Pricing, inr: number, region: Region | null, opts: { licence?: boolean; cents?: boolean } = {}): DisplayPrice {
  if (opts.licence && p.charge_usd && !region?.inIndia) {
    const charged = fmtUSD(p.lifetime_usd);
    const local = estimateIn(p, region)?.currency !== "USD" ? estimateFigure(p, inr, region) : "";
    return local ? { figure: local, approx: true, charge: charged, chargedIn: "USD" } : { figure: charged, approx: false, charge: "", chargedIn: "USD" };
  }
  const figure = estimateFigure(p, inr, region, opts.cents);
  return figure
    ? { figure, approx: true, charge: fmtINRFor(inr, region), chargedIn: "INR" }
    : { figure: fmtINRFor(inr, region), approx: false, charge: "", chargedIn: "INR" };
}

/**
 * A rupee price in running text, with localEstimate beside it: "₹24,999
 * (≈ £194)", "₹9,999/mo (≈ $103)". The rupees alone in India, and when there
 * is no rate to estimate with. The one way a sentence or a button writes a
 * price; a plan card gives the same estimate on a line of its own
 * (components/site/PlanPrice).
 */
export function priceWithEstimate(p: Pricing, inr: number, region: Region | null, per = ""): string {
  const estimate = localEstimate(p, inr, region);
  const rupees = `${fmtINRFor(inr, region)}${per}`;
  return estimate ? `${rupees} (${estimate})` : rupees;
}

/**
 * A US-dollar amount (a rival's list price) in the reader's currency, through
 * the day's rupee rates: the dollar figure itself when the reader is in a
 * dollar country or their currency has no rate. Rupees for India.
 */
export function fromUsd(p: Pricing, usd: number, region: Region | null): string {
  // Round as a reader would say it: a year of a stack to the hundred (the
  // thousand in rupees), a server's month to the unit.
  const round = (n: number, step: number) => (n >= step * 10 ? Math.round(n / step) * step : Math.round(n));
  if (region?.inIndia) return fmtINR(round(usd * (p.usd_rate || DEFAULT_USD_RATE), 1000));
  const currency = region?.currency ?? "USD";
  const usdRate = rupeesPer(p, "USD");
  const target = rupeesPer(p, currency);
  if (currency === "USD" || !usdRate || !target) return fmtLocal(round(usd, 100), "USD", region?.locale);
  return fmtLocal(round((usd * usdRate) / target, 100), currency, region?.locale);
}

/**
 * The words about tax that depend on where the buyer is. India's are about
 * GST. Elsewhere, and on the server before the visitor is known, they make no
 * claim about the buyer's own country's tax at all: the price is the total
 * charged, and the invoice comes from an Indian company. Never a VAT claim.
 */
export function taxWords(inIndia: boolean | undefined) {
  return inIndia
    ? {
        priceLine: "GST included",
        invoice: "a GST invoice",
        faqQ: "Do prices include GST?",
        faqA: "Yes. The price you see is the price you pay, and the GST invoice splits the tax out of it.",
      }
    : {
        priceLine: "No tax added at checkout",
        invoice: "an invoice from our Indian company",
        faqQ: "Is tax added at checkout?",
        faqA: "No. The price shown is the total charged. The invoice comes from OneMana Solutions in India, in rupees.",
      };
}
