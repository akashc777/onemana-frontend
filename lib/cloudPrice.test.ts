import { describe, expect, it } from "vitest";
import { answers, asPrice, besideTools, chargedPaise, choiceFromParams, cloudLive, heldWords, liveCheckoutDescription, machineLine, peopleIn, priceFromSizes, quoteOutcome, readLine, sameDeal, stepPeople, type CloudPrice, type CloudQuote } from "./cloudPrice";
import { defaultPricing } from "./pricing";

const live = { on: true, read_at: "2026-12-25T06:00:00Z", stale: false, from_paise: 2200000, sizes: [{ code: "s100", people_to: 100, price_paise: 2550000, region_name: "Canada" }, { code: "s30", people_to: 30, price_paise: 2200000, region_name: "Canada" }] };

describe("the live Cloud price", () => {
  it("is shown only when the store says it is on and has a price", () => {
    expect(cloudLive(defaultPricing)).toBeNull();
    expect(cloudLive({ ...defaultPricing, cloud_live: { ...live, on: false } })).toBeNull();
    expect(cloudLive({ ...defaultPricing, cloud_live: { ...live, sizes: [] } })).toBeNull();
    expect(cloudLive({ ...defaultPricing, cloud_live: live })).toBe(live);
  });

  it("takes the smallest size that carries the team, and none above the largest", () => {
    expect(priceFromSizes(live, 30)?.price_paise).toBe(2200000);
    expect(priceFromSizes(live, 31)?.price_paise).toBe(2550000);
    expect(priceFromSizes(live, 101)).toBeNull();
  });

  it("reads a typed number and steps from it", () => {
    expect([peopleIn("1,200"), peopleIn(""), peopleIn("0"), peopleIn("12a"), peopleIn("999999")]).toEqual([1200, null, null, null, 100000]);
    expect([stepPeople(12, 1), stepPeople(30, 1), stepPeople(42, 1), stepPeople(42, -1), stepPeople(100, 1), stepPeople(100, -1), stepPeople(1, -1)]).toEqual([13, 35, 45, 40, 125, 95, 1]);
    expect(choiceFromParams({ people: "x", region: "<b>", period: "week" })).toEqual({ people: 30, region: "any", period: "month" });
  });

  it("refuses an answer that is not a price, and says plainly what one is", () => {
    const p = priceFromSizes(live, 30) as CloudPrice;
    expect(asPrice({ ...p, price_paise: null })).toBeNull();
    expect(asPrice({ ...p, price_paise: null, reason: "out_of_stock" })?.reason).toBe("out_of_stock");
    expect(asPrice({ data: p })?.price_paise).toBe(2200000);
    expect(sameDeal(p, { ...p, price_paise: 2300000 })).toBe(false);
    expect([chargedPaise(2200000, true), chargedPaise(2200000, false), chargedPaise(2200000, undefined)]).toEqual([2596000, 2200000, 2200000]);
    expect([answers(p, { people: 30, region: "any", period: "month" }), answers(p, { people: 31, region: "any", period: "month" }), answers(p, { people: 30, region: "ca", period: "month" })]).toEqual([true, false, false]);
    expect(machineLine({ ...p, server_region: { code: "uk", name: "United Kingdom" } })).toBe("A server of your own in the United Kingdom, in stock now.");
    expect([readLine(live.read_at, null), readLine(live.read_at, Date.parse(live.read_at) + 180000)]).toEqual(["Read from our supplier at 06:00 UTC.", "Read from our supplier 3 minutes ago."]);
  });

  it("says where one of the tools alone costs less", () => {
    expect(besideTools(12, 2200000, 92.5)).toBeNull();
    expect(besideTools(30, 2200000, 92.5)).toEqual({ both: 517.5, less: { name: "Slack Pro", usd: 217.5 } });
    expect(besideTools(60, 2550000, 92.5)?.less).toBeNull();
  });

  it("lets a quote through only at the price, size and country on the page", () => {
    const p = priceFromSizes(live, 30) as CloudPrice;
    const q: CloudQuote = { ...p, quote_id: "q1", held_until: "2026-12-25T06:30:00Z" };
    const moved = { ...q, server_region: { code: "fr", name: "France" } };
    expect([q, { ...q, price_paise: q.price_paise! - 1 }, { ...q, price_paise: q.price_paise! + 1 }, moved, { ...q, price_paise: null }, null].map((x) => quoteOutcome(p, x))).toEqual(["held", "changed", "changed", "changed", "gone", "gone"]);
    expect(quoteOutcome(null, q)).toBe("gone");
    expect([heldWords("", false), heldWords(q.held_until, true)]).toEqual(["We hold the price for 30 minutes once you begin.", "The time for this price ran out. We check it again before you pay."]);
    expect(heldWords(q.held_until, false, "en-GB")).toMatch(/^This price is held for you until \d{2}:\d{2}\.$/);
    expect(liveCheckoutDescription(p)).toBe("OneCamp Cloud for up to 30 people, monthly, server in Canada");
  });
});
