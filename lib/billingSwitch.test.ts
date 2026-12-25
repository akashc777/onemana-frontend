import { describe, expect, it } from "vitest";
import { changesNow, sizeConfirm, switchConfirm, switchLabel } from "./billingSwitch";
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
    // At a live price: the page doesn't know the present price, so it says the rule; the country is named wherever a server may change.
    const q = { people: 60, period: "month", server_region: { code: "gb", name: "United Kingdom" } } as CloudPrice;
    const month = { plan_code: "onecamp_cloud_team", seats: 30 };
    const bigger = sizeConfirm(q, month, "₹25,500 a month");
    expect(bigger).toContain("The new price is ₹25,500 a month.");
    expect(bigger).toContain("that one stands in the United Kingdom");
    expect(bigger).toContain("If that is more than you pay now, it starts now and Razorpay charges the difference for the rest of this month.");
    expect(bigger).toContain("we do not offer refunds");
    const yearly = sizeConfirm({ ...q, people: 30, period: "year" }, month, "₹2,80,500 a year");
    expect(yearly).toContain("Your workspace stays on the server it has.");
    expect(yearly).toContain("when your paid month ends. Nothing is charged until then");
    expect(yearly).not.toContain("United Kingdom");
    expect(sizeConfirm(q, { ...month, plan_code: "onecamp_cloud_team_yearly" }, "₹25,500 a month")).toContain("when your paid year ends");
  });

  // The estimate beside a price is in the reader's money, as on every other
  // page (lib/pricing priceWithEstimate), and none in India.
  it("gives Business's price with the reader's own estimate", () => {
    const gb = { ...p, rates: { USD: 96.87, GBP: 129.16 } };
    expect(switchConfirm("business", "onecamp_cloud_team", gb, regionFor("GB", "en-GB"))).toContain("Business is ₹24,999 a month (≈ £194) for a larger machine sized for 100 people");
    expect(switchConfirm("business", "onecamp_cloud_team", gb, regionFor("IN", "en-IN"))).toContain("Business is ₹24,999 a month for a larger machine sized for 100 people");
  });
});
