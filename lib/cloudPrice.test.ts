import { afterEach, describe, expect, it, vi } from "vitest";
import { answers, asPrice, besideTools, WAIT_KEEPS, chargedPaise, choiceFromParams, cloudFromInr, cloudLive, fetchCloudPrice, availableLine, heldWords, joinWait, THERE_NOW, liveCheckoutDescription, liveOffers, machineLine, noPriceWords, notLoadedWords, peopleIn, priceFromSizes, quoteOutcome, readLine, sameDeal, sizesBeside, stepPeople, type CloudPrice, type CloudQuote } from "./cloudPrice";
import { atLivePrices, faqs } from "./content";
import { planOptions } from "./plans";
import { defaultPricing } from "./pricing";

const live = { on: true, read_at: "2026-12-25T06:00:00Z", stale: false, from_paise: 2200000, sizes: [{ code: "s100", people_to: 100, price_paise: 2550000, region_name: "Canada" }, { code: "s30", people_to: 30, price_paise: 2200000, region_name: "Canada" }] };

afterEach(() => vi.unstubAllGlobals());

describe("the live Cloud price", () => {
  it("is shown only when the store says it is on", () => {
    expect(cloudLive(defaultPricing)).toBeNull();
    expect(cloudLive({ ...defaultPricing, cloud_live: { ...live, on: false } })).toBeNull();
    // On with nothing to sell: still live, so the fixed price does not come back, and no sum is named.
    const none = { ...defaultPricing, cloud_live: { ...live, sizes: [] } };
    expect(cloudLive(none)).toMatchObject({ on: true, from_paise: 0, sizes: [] });
    expect(cloudFromInr(none)).toBeNull();
    expect(planOptions(none)[2]).toMatchObject({ price: "Priced for your team", people: "Sized for your team" });
    expect(liveOffers(cloudLive(none)!, 0)).toEqual([]);
    expect(cloudFromInr(defaultPricing)).toBe(defaultPricing.cloud_inr);
    expect(cloudFromInr({ ...defaultPricing, cloud_live: live })).toBe(22000);
    expect(planOptions({ ...defaultPricing, cloud_live: live })[2]!.price).toEqual({ lead: "From ", inr: 22000, per: "/mo", beforeGst: true });
    expect(liveOffers(live, Date.parse("2026-12-25T06:00:00Z"))).toMatchObject([{ "@type": "AggregateOffer", lowPrice: "22000", highPrice: "25500", offerCount: 2, priceValidUntil: "2026-12-26" }]);
    expect(cloudLive({ ...defaultPricing, cloud_live: live })).toBe(live);
    // The words that must not outlive the fixed prices: the sentence is still there to be changed.
    expect(faqs.filter((f) => atLivePrices(f).a !== f.a).map((f) => atLivePrices(f).a.endsWith("OneCamp Cloud includes a self-host licence for as long as it is paid."))).toEqual([true]);
  });

  it("takes the smallest size that carries the team, and none above the largest", () => {
    expect(priceFromSizes(live, 30)?.price_paise).toBe(2200000);
    expect(priceFromSizes(live, 31)?.price_paise).toBe(2550000);
    expect(priceFromSizes(live, 101)).toBeNull();
    // The list under an answer never sells the size the answer has just refused, whether the list still has it or, read again, has it no more.
    const refused = { ...(priceFromSizes(live, 60) as CloudPrice), price_paise: null, server_region: null, reason: "out_of_stock" as const };
    const shown = (sizes: typeof live.sizes, answer: CloudPrice | null) => sizesBeside(sizes, answer).map((s) => [s.people_to, s.price_paise]);
    const gone = [[30, 2200000], [100, 0]];
    expect([shown(live.sizes, refused), shown(live.sizes.slice(1), refused)]).toEqual([gone, gone]);
    // Refused in one country alone, the size stays: it is for any country. With no country left it goes.
    const inFrance = { ...refused, region: { code: "fr", name: "France" } };
    expect(sizesBeside(live.sizes, { ...inFrance, regions: [{ code: "ca", name: "Canada", price_paise: 2550000 }] })).toBe(live.sizes);
    expect(shown(live.sizes, inFrance)).toEqual(gone);
    // Refused in the very country the list names: the cheapest other one stands there, by the month.
    const inCanada = (times: number, period: "month" | "year") => sizesBeside(live.sizes, { ...refused, period, region: { code: "ca", name: "Canada" }, regions: [{ code: "de", name: "Germany", price_paise: 2650000 * times }, { code: "fr", name: "France", price_paise: 2550000 * times }] })[1];
    expect([inCanada(1, "month"), inCanada(11, "year")]).toEqual([2, 1].map(() => ({ code: "s100", people_to: 100, price_paise: 2550000, region_name: "France" })));
    expect([sizesBeside(live.sizes, null), sizesBeside(live.sizes, priceFromSizes(live, 30)), sizesBeside(live.sizes, { ...refused, reason: "not_read" })]).toEqual([live.sizes, live.sizes, []]);
  });

  it("reads a typed number and steps from it", () => {
    expect([peopleIn("1,200"), peopleIn(""), peopleIn("0"), peopleIn("12a"), peopleIn("999999")]).toEqual([1200, null, null, null, 100000]);
    expect([stepPeople(12, 1), stepPeople(30, 1), stepPeople(42, 1), stepPeople(42, -1), stepPeople(100, 1), stepPeople(100, -1), stepPeople(1, -1)]).toEqual([13, 35, 45, 40, 125, 95, 1]);
    expect(choiceFromParams({ people: "x", region: "<b>", period: "week" })).toEqual({ people: 30, region: "any", period: "month" });
  });

  it("refuses an answer that is not a price, and says plainly what one is", async () => {
    const p = priceFromSizes(live, 30) as CloudPrice;
    expect(asPrice({ ...p, price_paise: null })).toBeNull();
    expect(asPrice({ ...p, price_paise: null, reason: "out_of_stock" })?.reason).toBe("out_of_stock");
    expect(asPrice({ data: p })?.price_paise).toBe(2200000);
    // A country the store sells in and has no machine in now comes without a sum: it is no choice.
    expect(asPrice({ ...p, regions: [{ code: "pl", name: "Poland", price_paise: null }, { code: "ca", name: "Canada", price_paise: 2200000 }] })?.regions.map((r) => r.code)).toEqual(["ca"]);
    // The price's own country never stands at another sum than the price.
    expect(asPrice({ ...p, server_region: { code: "ca", name: "Canada" }, price_paise: 2400000, regions: [{ code: "ca", name: "Canada", price_paise: 2200000 }, { code: "fr", name: "France", price_paise: 2450000 }] })?.regions.map((r) => r.price_paise)).toEqual([2400000, 2450000]);
    expect(sameDeal(p, { ...p, price_paise: 2300000 })).toBe(false);
    expect([chargedPaise(2200000, true), chargedPaise(2200000, false), chargedPaise(2200000, undefined)]).toEqual([2596000, 2200000, 2200000]);
    expect([answers(p, { people: 30, region: "any", period: "month" }), answers(p, { people: 31, region: "any", period: "month" }), answers(p, { people: 30, region: "ca", period: "month" })]).toEqual([true, false, false]);
    // Under the price: whether a server is available, and when it is ordered. A customer's change doesn't always order one today.
    const uk = { ...p, server_region: { code: "uk", name: "United Kingdom" } };
    expect([availableLine(uk), availableLine({ ...uk, people: 1 }, true), availableLine({ ...p, server_region: null })]).toEqual(["A server for 30 people is available in the United Kingdom. We order it the moment you pay.", "A server for 1 person is available in the United Kingdom.", ""]);
    expect([machineLine({ ...p, size: null }), machineLine({ ...p, size: { ...p.size!, memory_gb: 64, disk_gb: 400, disk: "nvme" } })]).toEqual(["", "A server of your own: 64 GB of memory and 400 GB of NVMe storage."]);
    expect([readLine(live.read_at, null), readLine(live.read_at, Date.parse(live.read_at) + 180000)]).toEqual(["Read from our supplier at 06:00 UTC.", "Read from our supplier 3 minutes ago."]);
    // No answer is said in words, and the store's limit on asking names the wait.
    const choice = { people: 30, region: "any", period: "month" } as const;
    const store = (status: number, body: unknown = {}) => vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status })));
    const said: string[] = [];
    for (const status of [429, 503]) {
      store(status);
      said.push(await fetchCloudPrice(choice).then(() => "a price", notLoadedWords));
    }
    expect(said).toEqual(["Many prices were asked for in a short time. Wait a minute.", "The live price did not load."]);
    // The wait list: on it only when the store says so, and otherwise the store's own reason.
    const joined: string[] = [];
    for (const [status, msg] of [[200, ""], [400, "That does not look like an email address."], [503, "Not saved."], [429, "too many requests"], [409, ""]] as const) {
      store(status, { ok: status === 200, msg });
      joined.push(await joinWait("kim@example.com", choice));
    }
    expect(joined).toEqual(["", "That does not look like an email address.", "Not saved.", "That didn't work just now. Try again in a minute.", "This list is closed. Load the page again to see today's price."]);
    // What an address is kept for is said once, beside the field.
    expect(WAIT_KEEPS).toMatch(/once.*then delete your address/);
    for (const reason of ["out_of_stock", "not_read"] as const) expect(noPriceWords(reason, choice).text).not.toMatch(/email|write/i);
    // The shop is shut for a while: no price, no list of sizes, and for a customer nothing changes.
    expect(noPriceWords("paused", choice)).toMatchObject({ title: "We aren't taking new Cloud orders at the moment.", until: "We don't take your money until we do." })
    expect(noPriceWords("paused", choice, undefined, true).until).toBe("Your plan stays as it is.")
    // Such a server is there already: nothing was written down, so the price is read again.
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ ok: true, in_stock: true }))))
    expect(await joinWait("kim@example.com", choice)).toBe(THERE_NOW)
    expect(noPriceWords("out_of_stock", choice)).toMatchObject({ title: "No server of this size is available right now.", until: "We don't take your money until one is." });
    expect(noPriceWords("out_of_stock", choice, "United Kingdom", true)).toMatchObject({ title: "No server of this size is available in the United Kingdom right now.", until: "Your plan stays as it is until one is." });
    // No price of today stands there, so none is spoken of.
    expect(noPriceWords("out_of_stock", choice, "United Kingdom").text).toBe("We can't say yet what a server in the United Kingdom will cost.");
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
    expect(heldWords(q.held_until, false, "en-GB")).toMatch(/^This price is held for you until \d{1,2}:\d{2}\.$/);
    expect(liveCheckoutDescription(p)).toBe("OneCamp Cloud for up to 30 people, monthly, server in Canada");
  });
});
