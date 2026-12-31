import { renderToString } from "react-dom/server"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

// The receipt reads its query and /buy routes with the app router, which a
// string render has not mounted.
let query = new URLSearchParams()
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, prefetch: () => {} }),
  useSearchParams: () => query,
  usePathname: () => "/",
}))

import HomePage from "@/app/page"
import PricingPage from "@/app/pricing/page"
import FreePage from "@/app/free/page"
import SuccessPage from "@/app/buy/success/page"
import { BuyCheckout } from "@/app/buy/BuyCheckout"
import { AboutView } from "@/components/site/AboutView"
import { PlanBoxes } from "@/components/site/PlanBoxes"
import { PlanComparison } from "@/components/site/PlanComparison"
import { HomeComparison } from "@/components/site/HomeComparison"
import { CostCalculator } from "@/components/site/CostCalculator"
import { AudienceView } from "@/components/site/AudienceView"
import { alternatives } from "@/lib/alternatives"
import { RegionProvider } from "@/hooks/useVisitorRegion"
import { defaultPricing, type Pricing } from "@/lib/pricing"
import { regionFor, type Region } from "@/lib/visitorCurrency"

/**
 * The storefront for a buyer outside India (plan A3, A4, A5; 11 Oct 2026).
 *
 * Most buyers are abroad and every charge is in rupees. A buyer in the US,
 * the UK, Germany or Singapore must never be told about GST: it means nothing
 * in the US and the UK, and in Singapore, which has a GST of its own, "prices
 * include GST" reads as Singapore's tax being handled. They read "No tax added
 * at checkout" and "an invoice from our Indian company" instead. Nor are they
 * shown rupees in lakh grouping (₹14,60,000), which reads as a typo outside
 * India. Each page is rendered as the region sees it; India is the control.
 */

const ABROAD: [string, string][] = [
  ["US", "en-US"],
  ["GB", "en-GB"],
  ["DE", "de-DE"],
  ["SG", "en-SG"],
]
const INDIA = regionFor("IN", "en-IN")

/** Rupees to one unit of each currency, as the backend answers on a day; a test fixture, not a price. */
const live: Pricing = { ...defaultPricing, rates: { USD: 96.87, EUR: 112.64, GBP: 129.16, SGD: 74.52, AUD: 63.73, CAD: 70.19 } }

const as = (region: Region, node: React.ReactNode) => renderToString(<RegionProvider region={region}>{node}</RegionProvider>)

/** The words a reader sees: markup, attributes, React's comment markers and screen-reader-only words removed. */
const words = (html: string) =>
  html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<span class="sr-only">[^<]*<\/span>/g, "")
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .replace(/ ([,.;:?!])/g, "$1")

const LAKH = /\d,\d\d,\d{3}/

// The pages fetch live pricing and releases; offline they use their fallbacks.
const realFetch = globalThis.fetch
beforeAll(() => {
  globalThis.fetch = (() => Promise.reject(new Error("offline in tests"))) as typeof fetch
})
afterAll(() => {
  globalThis.fetch = realFetch
})

async function pagesFor(region: Region): Promise<Record<string, string>> {
  const out: Record<string, string> = {}
  out.home = as(region, await HomePage())
  out.pricing = as(region, await PricingPage())
  out.free = as(region, await FreePage())
  out.about = as(region, <AboutView />)
  for (const plan of ["lifetime", "cloud"] as const) {
    out[`buy-${plan}`] = renderToString(
      <BuyCheckout initialPlan={plan} initialBilling="monthly" initialPricing={live} initialCountry={region.country} />,
    )
  }
  for (const q of ["", "pending=1", "cloud=1"]) {
    query = new URLSearchParams(q)
    out[`success${q ? `?${q}` : ""}`] = as(region, <SuccessPage />)
  }
  query = new URLSearchParams()
  return out
}

describe("a buyer outside India", () => {
  for (const [country, locale] of ABROAD) {
    const region = regionFor(country, locale)

    it(`in ${country} is never told about GST, on pricing, buy, free, the receipt or about`, async () => {
      const pages = await pagesFor(region)
      for (const [page, html] of Object.entries(pages)) {
        expect(words(html), `${country} ${page}`).not.toMatch(/GST/)
      }
      expect(words(pages.pricing)).toContain("No tax added at checkout")
      expect(words(pages["buy-lifetime"])).toContain("no tax added at checkout")
      expect(words(pages["success?pending=1"])).toContain("an invoice from our Indian company")
      expect(words(pages.pricing)).toContain("Is tax added at checkout?")
    })

    it(`in ${country} reads no lakh grouping on the home page or /compare's calculator`, () => {
      for (const html of [as(region, <HomeComparison pricing={live} />), as(region, <CostCalculator lifetimeUsd={live.lifetime_usd} pricing={live} />)]) {
        expect(words(html)).not.toMatch(LAKH)
        expect(words(html)).not.toMatch(/₹\d{1,2},\d\d,/)
      }
    })
  }

  it("is shown the rivals' stack in dollars in the US and at the day's rate elsewhere", () => {
    const us = words(as(regionFor("US"), <HomeComparison pricing={live} />))
    // 40 people on Slack Pro and Notion Plus: $17.25 a seat-month, $8,280 a year, from lib/teamCost.
    expect(us).toContain("About $8,300")
    expect(us).toContain("at their US-dollar list prices")
    const de = words(as(regionFor("DE", "de-DE"), <HomeComparison pricing={live} />))
    expect(de).toMatch(/About 7\.100 €/)
    const sg = words(as(regionFor("SG", "en-SG"), <HomeComparison pricing={live} />))
    expect(sg).toContain("About S$10,800")
  })

  // The home comparison's price row read "₹24,999 once" beside "About
  // $8,300": a dollar reader compared 24,999 with 8,300, and ours was the
  // bigger number. Every row, on a wide screen and on a phone, compares in one
  // currency; the rupee charge may be said only as the charge, in brackets.
  it("never sets rupees beside a rival's dollars in one row", () => {
    const shown = (html: string) => words(html.replace(/<span class="sr-only">[^<]*<\/span>/g, "")).replace(/\(charged ₹[\d,]+\)/g, "")
    for (const [country, locale] of [...ABROAD, ["JP", "ja-JP"] as [string, string]]) {
      const html = as(regionFor(country, locale), <HomeComparison pricing={live} />)
      const table = html.slice(html.indexOf("<table"), html.indexOf("</table>"))
      const rows = [...(table.match(/<tr[^>]*>[\s\S]*?<\/tr>/g) ?? []), ...(html.slice(html.indexOf("</table>")).match(/<li [\s\S]*?<\/li>/g) ?? [])]
      expect(rows.length).toBeGreaterThan(8)
      for (const row of rows) expect(shown(row), `${country}: ${shown(row).slice(0, 60)}`).not.toContain("₹")
    }
    const india = as(INDIA, <HomeComparison pricing={live} />)
    expect(shown(india)).not.toMatch(/\$\d|€|£/)
  })

  it("sees the free plan as Free, never ₹0", () => {
    const html = words(as(regionFor("US"), <PlanBoxes pricing={live} />))
    expect(html).toMatch(/Free Up to 25 people|Free\b/)
    expect(html).not.toContain("₹0")
  })

  // Changed on purpose (9 Nov 2026): the rupee figure was the big one and the
  // reader's own money a 13 px line under it, so a buyer in New York met
  // "₹24,999" at 48 px. The owner's rule for buyers abroad is their money
  // first. The rupee charge is still on every card, in ink, directly under
  // the figure, and the pay button still says the rupees first: they are
  // what the card is charged and what the payment window shows.
  it("sees each price in their own money first, with the rupee charge under it", async () => {
    const by = (c: string, l: string) => words(as(regionFor(c, l), <PlanBoxes pricing={live} />))
    expect(by("US", "en-US")).toContain("≈ $258 one-time Charged as ₹24,999 · why rupees?")
    expect(by("GB", "en-GB")).toContain("≈ £194 one-time Charged as ₹24,999")
    expect(by("DE", "de-DE")).toContain("≈ 222 € one-time Charged as ₹24,999")
    expect(by("SG", "en-SG")).toContain("≈ S$335 one-time Charged as ₹24,999")
    expect(by("AU", "en-AU")).toContain("≈ A$392 one-time")
    expect(by("CA", "en-CA")).toContain("≈ C$356 one-time")
    // A country with no display currency sees dollars.
    expect(by("JP", "ja-JP")).toContain("≈ $258 one-time")
    // Cloud a month, and what it comes to for one person.
    expect(by("US", "en-US")).toContain("≈ $103 /mo Charged as ₹9,999 · why rupees? ≈ $3.44 per person a month")
    // The checkout's price card says it the same way; the pay button keeps the rupees first.
    const buy = words((await pagesFor(regionFor("US", "en-US")))["buy-lifetime"])
    expect(buy).toContain("≈ $258 one-time Charged as ₹24,999")
    expect(buy).toContain("Pay ₹24,999 (≈ $258) and get your key")
    // The rival and audience pages' two prices, and the calculator's licence line under a dollar total.
    expect(words(as(regionFor("US"), <AudienceView a={alternatives[0]!} pricing={live} />))).toContain("≈ $258 one-time Charged as ₹24,999")
    expect(words(as(regionFor("US"), <CostCalculator lifetimeUsd={live.lifetime_usd} pricing={live} />))).toContain("≈ $258 (charged ₹24,999) licence, paid once")
  })

  // "Which OneCamp is for you" said "(about $261)" under cards that said
  // "≈ £197" to the same reader (storefront audit §5.2 and P3). The table
  // writes its prices the cards' way (lib/pricing displayPrice), so a reader
  // meets the same figure, in their own money first, in both.
  it("reads the plan table's prices in the same money as the cards above it", () => {
    const readers = [["US", "en-US", "≈ $258"], ["GB", "en-GB", "≈ £194"], ["DE", "de-DE", "≈ 222 €"], ["SG", "en-SG", "≈ S$335"]] as const
    for (const [country, locale, figure] of readers) {
      const region = regionFor(country, locale)
      const cards = words(as(region, <PlanBoxes pricing={live} />))
      const table = words(as(region, <PlanComparison pricing={live} />))
      expect(cards, country).toContain(figure)
      expect(table, country).toContain(`${figure} once (charged ₹24,999)`)
      expect(table, country).toMatch(/From ≈ [^(]+\/mo \(charged ₹9,999\)/)
      expect(table, country).not.toMatch(/about \$/)
    }
    const india = words(as(INDIA, <PlanComparison pricing={live} />))
    expect(india).toContain("₹24,999 once")
    expect(india).not.toContain("≈")

    // A live Cloud price is before GST. In India the boxes show it with GST,
    // so the table under them does too, and says so.
    const cloud_live = { on: true, read_at: "2026-12-25T06:00:00Z", stale: false, from_paise: 2200000, sizes: [{ code: "s30", people_to: 30, price_paise: 2200000, region_name: "Canada" }] }
    const sold = { ...live, cloud_configured: true, cloud_live }
    expect(words(as(INDIA, <PlanBoxes pricing={sold} />))).toContain("₹25,960")
    // While no orders are taken the box says so once, in the same words at
    // either kind of price, and has no button to a price that isn't there.
    const shut = { state: "paused", can_buy: false }
    const paused = { cloud_stock: { team: shut, business: shut } }
    for (const pricing of [{ ...live, cloud_configured: true, ...paused }, { ...sold, cloud_live: { ...cloud_live, from_paise: 0, sizes: [] }, ...paused }]) {
      const box = words(as(INDIA, <PlanBoxes pricing={pricing} />))
      expect(box.split("We aren't taking new Cloud orders at the moment")).toHaveLength(2)
      expect(box).toContain("at the moment. We don't take your money until we do.")
      expect(box).toContain("Install it on your own server, free for up to 25 people")
      expect(box).not.toMatch(/See your team's price|Start Cloud/)
      if ("cloud_live" in pricing) expect(box).toContain("Or buy the licence, for any number of people")
    }
    const both = words(as(INDIA, <PlanComparison pricing={sold} />))
    expect(both).toContain("From ₹25,960/mo, GST included")
    expect(both).toContain("₹24,999 once, GST included")
    expect(both).not.toContain("₹22,000")
    const abroad = words(as(regionFor("US", "en-US"), <PlanComparison pricing={sold} />))
    expect(abroad).toMatch(/From ≈ [^(]+\/mo \(charged ₹22,000\)/)
    expect(abroad).not.toContain("GST")
  })

  // Under the pay button the note named "Dollar amounts" and the dollar's
  // rate, beside a button that said "(≈ £194)", and said the same in India,
  // where no estimate is shown at all. It names the estimate's own currency.
  it("is told the rate of the currency the checkout's estimate is in", async () => {
    const gb = words((await pagesFor(regionFor("GB", "en-GB")))["buy-lifetime"])
    expect(gb).toContain("Pay ₹24,999 (≈ £194) and get your key")
    expect(gb).toContain("The estimate is at today's exchange rate (₹129.16 to the pound)")
    expect(gb).not.toMatch(/Dollar amounts|to the dollar/)
    const india = words((await pagesFor(INDIA))["buy-lifetime"])
    expect(india).toContain("You pay in Indian rupees, with a GST invoice.")
    expect(india).not.toMatch(/exchange rate|to the dollar/)
  })
})

describe("a buyer in India, the control", () => {
  it("is told about GST and sees no estimate", async () => {
    const pages = await pagesFor(INDIA)
    expect(words(pages.pricing)).toContain("Prices include GST")
    expect(words(pages.pricing)).toContain("Do prices include GST?")
    expect(words(pages["buy-lifetime"])).toContain("GST included")
    expect(words(pages["success?pending=1"])).toContain("a GST invoice")
    expect(words(as(INDIA, <PlanBoxes pricing={live} />))).not.toContain("≈")
    expect(words(as(INDIA, <PlanBoxes pricing={live} />))).toContain("₹24,999 one-time GST included")
    expect(words(pages["buy-lifetime"])).toContain("₹24,999 one-time GST included")
  })

  it("reads rupees in lakh grouping", () => {
    expect(words(as(INDIA, <HomeComparison pricing={live} />))).toMatch(LAKH)
  })
})
