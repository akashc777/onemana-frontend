import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PlanBoxes } from "@/components/site/PlanBoxes";
import { saleLine, type ServerStock } from "./adminGaps";
import { shut, standingStock, stockWords, type CloudStock, type StockAnswer } from "./cloudStock";
import { planOptions, PLAN_ROWS } from "./plans";
import { FREE_SEATS } from "./freePlan";
import { defaultPricing, type Pricing } from "./pricing";

const p = {
  lifetime_inr: 24999, lifetime_usd: 299, cloud_inr: 9999, cloud_usd: 105, cloud_seats: 30,
  business_seats: 100, business_configured: true,
} as unknown as Pricing;

describe("planOptions", () => {
  it("offers the three plans, each with every row filled", () => {
    const plans = planOptions(p);
    expect(plans.map((x) => x.key)).toEqual(["free", "lifetime", "cloud"]);
    for (const plan of plans) for (const row of PLAN_ROWS) expect(plan[row.key], `${plan.key}.${row.key}`).toBeTruthy();
  });

  // The table was drawn under the pay button on /buy, and its first column
  // said: build it yourself, free, unlimited people, company controls
  // included. At the moment of paying, the page argued for not paying.
  // Building from source is said once, under the table, as a link to
  // /open-source; it is not a plan beside a price.
  it("never offers a build-it-yourself option beside a price", () => {
    for (const plan of planOptions(p)) {
      expect(plan.key, plan.name).not.toBe("source");
      expect(`${plan.name} ${plan.runs} ${plan.install} ${plan.updates}`, plan.name).not.toMatch(/build|GitHub|source/i);
      expect(plan.cta.external, plan.name).toBeFalsy();
      expect(plan.cta.href, plan.name).toMatch(/^\/(free|buy)\b/);
    }
  });

  it("takes prices and seats from live pricing, never from copy", () => {
    // Whether a server can be had, in the store's own answer: what is said, and whether the plan is shut.
    const where = { code: "CA", name: "Canada" };
    const no = "No server for 30 people is available right now, so we don't take your money.";
    for (const [answer, words, isShut] of [
      [{ state: "available", can_buy: true, where, ready: "hours" }, "A server for 30 people is available now, in Canada. Usually ready the same day.", false],
      [{ state: "available", can_buy: true, where: { code: "GB", name: "United Kingdom" }, ready: "days" }, "A server for 30 people is available now, in the United Kingdom. Usually ready within three days.", false],
      [{ state: "available", can_buy: true }, "A server for 30 people is available now. ", false],
      [{ state: "none", can_buy: false }, `${no} We check every few minutes.`, true],
      [{ state: "none", can_buy: true }, null, false],
      [{ state: "paused", can_buy: false }, "We aren't taking new Cloud orders at the moment. We don't take your money until we do.", true],
      [{ state: "unknown", can_buy: true }, null, false],
      [{ state: "unknown", can_buy: false }, `${no} `, true],
    ] as [StockAnswer, string | null, boolean][]) {
      const said = stockWords(answer, 30);
      expect(said && `${said.fact} ${said.rest}`, JSON.stringify(answer)).toBe(words);
      expect(shut(answer), JSON.stringify(answer)).toBe(isShut);
    }
    // The account, where a workspace runs already: only what stands in the way of the move.
    expect(stockWords({ state: "none", can_buy: false }, 100, "Business")).toEqual({ fact: "No server for 100 people is available right now, so you can't move to Business yet.", rest: "We check every few minutes." });
    expect(stockWords({ state: "paused", can_buy: false }, 100, "Business")!.fact).toBe("We aren't taking new Cloud orders at the moment, so you can't move to Business yet.");
    expect(stockWords({ state: "available", can_buy: true, where, ready: "hours" }, 100, "Business")).toBeNull();
    // The owner's line: which plans are on sale, and why the others aren't.
    const sold = { ...defaultPricing, cloud_configured: true, business_configured: true };
    const limit = "a first bill is over the limit (ovh_unsettled_limit_paise)";
    for (const [stock, pricing, line, more] of [
      [{ team: { state: "available", reason: "a delivered server is unused" }, business: { state: "available", reason: "in gra" } }, sold, "Cloud is on sale: Team, Business.", ""],
      [{ team: { state: "paused", reason: limit, cause: "limit_reached" }, business: { state: "paused", reason: limit, cause: "limit_reached" } }, sold, "Cloud isn't sold right now: the limit on your card at OVH is reached, or isn't set.", limit],
      [{ team: { state: "paused", reason: limit }, business: { state: "paused", reason: limit } }, sold, `Cloud isn't sold right now: ${limit}.`, ""],
      [{ team: { state: "available", reason: "in gra" }, business: { state: "none", reason: "nothing over 64 GB", cause: "no_server" } }, null, "Cloud is on sale: Team. Business isn't sold right now: no server in stock fits your prices and settings.", "Business: nothing over 64 GB"],
      [{ team: { state: "none", reason: "nothing", cause: "no_server" }, business: { state: "available", reason: "in gra" } }, { ...sold, business_configured: false, cloud_stock: { team: { state: "none", can_buy: true } } }, "Cloud is on sale: Team. Business isn't sold right now: no Razorpay plan is set for it.", "Team: nothing"],
      [{ team: { state: "unknown", reason: "OVH didn't answer" }, business: { state: "unknown", reason: "OVH didn't answer" } }, sold, "Cloud is on sale: Team, Business.", "OVH didn't answer"],
      [{ team: { state: "paused", cause: "no_card" }, business: { state: "paused", cause: "key_rights" } }, null, "Team isn't sold right now: OVH has no valid card on file. Business isn't sold right now: the store's key may not ask OVH about your card, so the key must be approved again.", ""],
    ] as [ServerStock, typeof sold | null, string, string][]) {
      expect(saleLine(stock, pricing), JSON.stringify(stock)).toEqual({ line, more, shut: line.includes("isn't sold") });
    }
    expect(saleLine({}, sold)).toBeNull();
    const now = Date.parse("2026-12-25T12:00:00Z");
    const at = (checked_at: string) => ({ state: "none", can_buy: false, checked_at });
    expect(standingStock({ team: at("2026-12-25T11:29:00Z"), business: at("2026-12-25T11:31:00Z") }, now)).toEqual({ business: at("2026-12-25T11:31:00Z") });

    // The price page: the line, and the ways on under a size that can't be had. A store without an answer changes nothing.
    const page = (cloud_stock?: CloudStock) => renderToStaticMarkup(createElement(PlanBoxes, { pricing: { ...defaultPricing, cloud_configured: true, business_configured: true, cloud_stock } }));
    const none = page({ team: { state: "none", can_buy: false }, business: { state: "available", can_buy: true, where } });
    expect(none).toContain("No server for 30 people is available right now");
    expect(none).toContain("Install it on your own server, free for up to 25 people");
    expect(none).toMatch(/href="\/buy\?plan=cloud&amp;size=business"[^>]*>Or choose Cloud Business, sized for 100 people</);
    expect(page({ team: { state: "available", can_buy: true, where } })).not.toContain("Install it on your own server");
    expect(page()).not.toContain("data-stock");

    const plans = planOptions(p);
    // Rupees, which the table writes in the reader's money with the rupee charge (lib/pricing displayPrice).
    const [free, lifetime, cloud] = plans;
    expect(lifetime.price).toEqual({ inr: 24999, per: " once" });
    expect(cloud.price).toEqual({ lead: "From ", inr: 9999, per: "/mo" });
    expect(cloud.people).toContain("30");
    expect(free.people).toContain(String(FREE_SEATS));
    const changed = planOptions({ ...p, lifetime_inr: 30000, cloud_seats: 40, business_configured: false } as Pricing);
    expect(changed[1].price).toEqual({ inr: 30000, per: " once" });
    expect(changed[2].people).toBe("Sized for 40 people");
    const both = planOptions({ ...p, cloud_seats: 40, business_seats: 120, business_configured: true } as Pricing);
    expect(both[2].people).toBe("Sized for 40 people on Team, 120 on Business");
    expect(both[1].people).toBe("Any number of people");
  });

  it("says plainly which ones carry AGPL obligations", () => {
    const [free, lifetime] = planOptions(p);
    expect(free.licence).toMatch(/AGPL/);
    expect(lifetime.licence).toMatch(/no AGPL obligations/);
  });
});

/**
 * A row's label fits its column on one line (16 characters fit a phone's
 * 128 px label column at 14 px); what it covers goes in its note. The
 * controls row's label, with its list in brackets, was four lines of one or
 * two words on a phone.
 */
describe("the plan table's labels", () => {
  it("are short, and put what they cover in a note", () => {
    for (const row of PLAN_ROWS) {
      expect(row.label.length, row.label).toBeLessThanOrEqual(16)
      expect(row.label, row.label).not.toMatch(/[()]/)
    }
    expect(PLAN_ROWS.find((r) => r.key === "controls")?.note).toBe("SSO, LDAP, SCIM, audit export")
  })
})
