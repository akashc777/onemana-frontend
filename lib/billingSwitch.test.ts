import { describe, expect, it } from "vitest";
import { changesNow, sizeConfirm, sizeStartsNow, switchConfirm, switchLabel } from "./billingSwitch";
import type { CloudPrice } from "./cloudPrice";
import { defaultPricing } from "./pricing";
import { regionFor } from "./visitorCurrency";

const p = { ...defaultPricing, cloud_yearly_free_months: 2 };

describe("plan change words", () => {
  it("happens now only when paying more, sooner, from Team monthly", () => {
    expect(changesNow("yearly", "onecamp_cloud_team")).toBe(true);
    expect(changesNow("business", "onecamp_cloud_team")).toBe(true);
    expect(changesNow("business", "onecamp_cloud_team_yearly")).toBe(false);
    expect(changesNow("monthly", "onecamp_cloud_business")).toBe(false);
    expect(changesNow("monthly", "onecamp_cloud_team_yearly")).toBe(false);
  });

  it("labels each change by what it does and when", () => {
    expect(switchLabel("business", "onecamp_cloud_team", p)).toBe("Upgrade to Business, sized for 100 people");
    expect(switchLabel("business", "onecamp_cloud_team_yearly", p)).toContain("when the year ends");
    expect(switchLabel("yearly", "onecamp_cloud_team", p)).toBe("Switch to yearly, 2 months free");
    expect(switchLabel("monthly", "onecamp_cloud_business", p)).toBe("Move down to Team when this month ends");
    expect(switchLabel("monthly", "onecamp_cloud_team_yearly", p)).toBe("Switch to monthly when the year ends");
  });

  it("says what Business's number means, in people: the people its larger machine is sized for", () => {
    // The number is not a cap (nobody past it is turned away) and not a
    // price step: it is what the machine is sized for. "100 users" read as a
    // cap beside a licence for any number of people.
    expect(switchLabel("business", "onecamp_cloud_team", p)).toBe("Upgrade to Business, sized for 100 people");
    const up = switchConfirm("business", "onecamp_cloud_team", p, null);
    expect(up).toContain("a larger machine sized for 100 people");
    for (const words of [switchLabel("business", "onecamp_cloud_team", p), up]) expect(words).not.toMatch(/\b(users?|seats?)\b/i);
  });

  it("says what is charged and that nothing is refunded", () => {
    const up = switchConfirm("business", "onecamp_cloud_team", p, null);
    expect(up).toContain("difference");
    expect(up).toContain("₹24,999");
    expect(up).toContain("we do not offer refunds");
    const down = switchConfirm("monthly", "onecamp_cloud_business", p, null);
    expect(down).toContain("Nothing is charged");
    expect(down).toContain("not refunded");
    expect(switchConfirm("monthly", "onecamp_cloud_team_yearly", p, null)).toContain("the paid year ends");
    // At a live price: only the branch that applies, with what is paid now and what leaves today; the country is named wherever a server may change.
    const [ca, gb] = [{ code: "ca", name: "Canada" }, { code: "gb", name: "United Kingdom" }];
    const q = { people: 60, period: "month", price_paise: 2550000, server_region: gb } as CloudPrice;
    const month = { plan_code: "onecamp_cloud_team", seats: 30, price_paise: 2200000, server_region: ca, next_due_date: "2027-01-23T00:00:00Z" };
    const say = (paise: number, period?: string) => `₹${(paise / 100).toLocaleString("en-IN")}${period ? ` a ${period}` : ""}`;
    const at = Date.parse("2027-01-08T00:00:00Z");
    const bigger = sizeConfirm(q, month, say, at);
    expect(bigger).toContain("You pay ₹22,000 a month now; the new price is ₹25,500 a month.");
    expect(bigger).toContain("Your server stands in Canada now. If your workspace needs another server, that one stands in the United Kingdom.");
    // 15 of the period's 31 days are left: 15/31 of ₹3,500.
    expect(bigger).toContain("It starts now: Razorpay charges the difference for the rest of this month today, about ₹1,694.");
    expect(bigger).toContain("we do not offer refunds");
    expect(bigger).not.toMatch(/If that is|Nothing is charged/);
    expect(sizeConfirm({ ...q, server_region: ca }, { ...month, next_due_date: null }, say, at)).toMatch(/stays in Canada\. If you need a bigger machine, we move your workspace to one there\..*this month today\. Payments/);
    // No dearer, or another period: nothing leaves today, and the day it starts is named.
    for (const [to, from] of [[{ ...q, price_paise: 2200000 }, month], [{ ...q, people: 30, period: "year" as const, price_paise: 28050000 }, month]] as const) {
      expect(sizeStartsNow(to, from)).toBe(false);
      const waits = sizeConfirm(to, from, say, at);
      expect(waits).toContain("It starts on 23 Jan 2027, when your paid month ends. Nothing is charged today");
      expect(waits).not.toMatch(/Razorpay|If that is/);
    }
    const yearly = sizeConfirm({ ...q, people: 30, period: "year" }, month, say, at);
    expect(yearly).toContain("Your workspace stays on the server it has, in Canada.");
    expect(yearly).not.toContain("United Kingdom");
    expect(sizeConfirm(q, { ...month, plan_code: "onecamp_cloud_team_yearly" }, say, at)).toContain("when your paid year ends");
    // A store that doesn't say what is paid now: its rule in words.
    const rule = sizeConfirm(q, { ...month, price_paise: null, server_region: null }, say, at);
    expect(rule).toContain("The new price is ₹25,500 a month. If your workspace needs another server, that one stands in the United Kingdom.");
    expect(rule).toContain("If that is more than you pay now, it starts now and Razorpay charges the difference for the rest of this month.");
  });

  // The estimate beside a price is in the reader's money, as on every other
  // page (lib/pricing priceWithEstimate), and none in India.
  it("gives Business's price with the reader's own estimate", () => {
    const gb = { ...p, rates: { USD: 96.87, GBP: 129.16 } };
    expect(switchConfirm("business", "onecamp_cloud_team", gb, regionFor("GB", "en-GB"))).toContain("Business is ₹24,999 a month (≈ £194) for a larger machine sized for 100 people");
    expect(switchConfirm("business", "onecamp_cloud_team", gb, regionFor("IN", "en-IN"))).toContain("Business is ₹24,999 a month for a larger machine sized for 100 people");
  });
});
