import { renderToString } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, prefetch: () => {} }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "",
}))

import { BuyCheckout } from "@/app/buy/BuyCheckout"
import { TopicFilter } from "@/components/blog/TopicFilter"
import { PlanBoxes } from "@/components/site/PlanBoxes"
import { ProductTabs } from "@/components/site/ProductTabs"
import { ThemeSegments } from "@/components/site/ThemeToggle"
import { firstTourScene } from "@/components/site/showcase/tour"
import { Segmented } from "@/components/ui/Segmented"
import { ALPHA, SHARED } from "@/lib/appSystem"
import { CLOUD_CHOICE_GROUP } from "@/lib/plans"
import { defaultPricing } from "@/lib/pricing"

/**
 * Every choice of one on the site is one Segmented: a radiogroup that is one
 * Tab stop with the arrow keys (lib/roving), drawn by the interaction layer.
 */
const tags = (html: string, re: RegExp) => html.match(re) ?? []
const radios = (html: string) => tags(html, /<button[^>]*role="radio"[^>]*>/g)
const group = (html: string, label: string) => {
  const at = html.indexOf(`aria-label="${label}"`)
  expect(at, `no group "${label}"`).toBeGreaterThan(-1)
  const open = html.lastIndexOf("<div", at)
  // The group's radios, up to the next group or the end of its markup.
  return radios(html.slice(open, html.indexOf('role="radiogroup"', at + 1) > -1 ? html.indexOf('role="radiogroup"', at + 1) : undefined))
}
/** Only the chosen option is in the Tab order. */
const oneTabStop = (rs: string[]) => {
  const stops = rs.filter((r) => r.includes('tabindex="0"'))
  expect(stops).toHaveLength(1)
  expect(stops[0]).toContain('aria-checked="true"')
  for (const r of rs.filter((r) => !r.includes('tabindex="0"'))) expect(r).toContain('tabindex="-1"')
}

describe("Segmented", () => {
  const html = renderToString(
    <Segmented label="Size" options={["s", "m", "l"] as const} value="m" onChange={() => {}} option={(o) => o.toUpperCase()} hue={(o) => (o === "l" ? "sky" : undefined)} />,
  )

  it("is a labelled radiogroup with one Tab stop, the chosen option", () => {
    expect(html).toMatch(/^<div role="radiogroup" aria-label="Size"/)
    const rs = radios(html)
    expect(rs).toHaveLength(3)
    oneTabStop(rs)
    expect(rs[1]).toContain('aria-checked="true"')
  })

  it("draws every option as the layer's kind, in its hue when it has one, with no states of its own", () => {
    for (const r of radios(html)) {
      expect(r).toContain('data-interactive="tab"')
      expect(r).not.toMatch(/\b(hover:|bg-card|shadow-e)/)
    }
    expect(radios(html)[2]).toContain('data-hue="sky"')
  })
})

describe("the checkout's choices", () => {
  const onSale = { ...defaultPricing, cloud_yearly_configured: true, business_configured: true }
  const cloud = renderToString(<BuyCheckout initialPlan="cloud" initialBilling="monthly" initialPricing={onSale} initialCountry="US" />)

  // K1: two aria-pressed buttons, each its own Tab stop, without arrows.
  it("the plan switch is a radiogroup, one Tab stop, neutral (a plan is no area, v3.1)", () => {
    const rs = group(cloud, "Licence or Cloud")
    expect(rs).toHaveLength(2)
    oneTabStop(rs)
    for (const r of rs) expect(r).not.toMatch(/data-hue=/)
  })

  // K2: role="radio" with no roving tabindex or arrow keys.
  it("the billing segments are one Tab stop", () => {
    const rs = group(cloud, "Cloud plan")
    expect(rs.length).toBeGreaterThanOrEqual(2)
    oneTabStop(rs)
  })

  // K3: chosen by a brand border and fill alone.
  it("the AI choice is chosen by a tint, a ring and a tick, not by colour alone", () => {
    const rs = group(cloud, "AI features")
    expect(rs).toHaveLength(2)
    oneTabStop(rs)
    for (const r of rs) expect(r).toContain('data-interactive="chip"')
    const chosen = cloud.slice(cloud.indexOf(rs.find((r) => r.includes('aria-checked="true"'))!))
    expect(chosen.slice(0, chosen.indexOf("</button>"))).toContain("<svg")
    expect(cloud).not.toMatch(/border-brand\/60/)
  })
})

describe("the tabs and the Cloud size", () => {
  // P1: the Cloud size had ←→ only, and no hover.
  it("the Cloud size is a Segmented whose knob is the sliding thumb", () => {
    const html = renderToString(<PlanBoxes pricing={{ ...defaultPricing, cloud_yearly_configured: true, business_configured: true }} />)
    const rs = group(html, CLOUD_CHOICE_GROUP)
    expect(rs.length).toBeGreaterThanOrEqual(2)
    oneTabStop(rs)
    for (const r of rs) {
      expect(r).toContain('data-interactive="tab"')
      expect(r).toContain('data-thumb="true"')
    }
  })

  // H9 and B2: a grey hover, never the tab's own hue.
  it("the home page's product tabs hover in their own hue", () => {
    const tabs = tags(renderToString(<ProductTabs first={firstTourScene()} />), /<button[^>]*role="tab"[^>]*>/g)
    expect(tabs.map((t) => /data-hue="(\w+)"/.exec(t)?.[1])).toEqual(["dusk", "moss", "sun", "sky", "agent", "agent"])
    for (const t of tabs) {
      expect(t).toContain('data-interactive="tab"')
      expect(t).not.toMatch(/\b(hover:|bg-card|shadow-e2 )/)
    }
  })

  it("the blog's topics hover in their own hue", () => {
    const topics = tags(renderToString(<TopicFilter target="x" />), /<button[^>]*aria-pressed[^>]*>/g)
    expect(topics.length).toBeGreaterThan(3)
    for (const t of topics) {
      expect(t).toContain('data-interactive="tab"')
      expect(t).not.toMatch(/\b(hover:|bg-card|shadow-e2 )/)
    }
    // Each area topic hovers in its area's hue; Security and Running it are no area, so they take the accent.
    expect(topics.slice(1).map((t) => /data-hue="(\w+)"/.exec(t)?.[1] ?? null)).toEqual(["dusk", "sky", "moss", "agent", null, null])
  })
})

/**
 * A segmented choice is one pill on the tray: the track is a step of ground
 * with no ring round it, each option is a pill, and the chosen one is a
 * raised pill thumb that slides to it by transform alone, in 280 ms on the
 * one curve, and not at all under reduced motion. The track is equal
 * columns, so the thumb is drawn on the server in the right place: no flash,
 * nothing to measure.
 */
describe("a segmented choice's track and thumb", () => {
  const luminance = (rgb: readonly number[]) => {
    const [r, g, b] = rgb.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b! + 0.05
  }
  const root = (html: string, label: string) => {
    const at = html.indexOf(`aria-label="${label}"`)
    expect(at, `no group "${label}"`).toBeGreaterThan(-1)
    const open = html.lastIndexOf("<div", at)
    return html.slice(open, html.indexOf(">", at) + 1)
  }
  const thumbOf = (html: string, label: string) => {
    const at = html.indexOf(`aria-label="${label}"`)
    const span = /<span[^>]*data-segment-thumb[^>]*>/.exec(html.slice(at))
    return span?.[0] ?? ""
  }
  const render = (value: "s" | "m" | "l", kind: "tab" | "chip" = "tab") =>
    renderToString(<Segmented label="Size" kind={kind} options={["s", "m", "l"] as const} value={value} onChange={() => {}} option={(o) => o} className="grid" />)

  it("is a pill on the tray with no ring, and its options are pills", () => {
    const html = render("m")
    expect(root(html, "Size")).toMatch(/class="[^"]*\bbg-tray\b[^"]*\brounded-pill\b|class="[^"]*\brounded-pill\b[^"]*\bbg-tray\b/)
    expect(root(html, "Size")).not.toMatch(/\b(ring-1|bg-muted|border)\b/)
    for (const r of radios(html)) expect(r).toContain("rounded-pill")
  })

  it("draws one raised thumb under the chosen option, on the server, and slides it by transform", () => {
    for (const [value, at] of [["s", 0], ["m", 1], ["l", 2]] as const) {
      const thumb = thumbOf(render(value), "Size")
      expect(thumb).toContain('aria-hidden="true"')
      for (const c of ["rounded-pill", "bg-card", "shadow-e1", "transition-transform", "duration-lift", "ease-out", "motion-reduce:transition-none"]) expect(thumb).toContain(c)
      expect(thumb).toContain(`transform:translateX(${at * 100}%)`)
      expect(thumb).toContain("width:calc((100% - 4px) / 3)")
    }
    // The layer leaves the knob to the thumb.
    for (const r of radios(render("m"))) expect(r).toContain('data-thumb="true"')
  })

  // --card is three levels off --tray in dark (#1D1D20 on #1A1A1D): too close to see which is chosen.
  it("takes the dark ladder's clearest step in dark, line-3 over the tray, at least 1.4:1 with its track", () => {
    for (const value of ["s", "m", "l"] as const) expect(thumbOf(render(value), "Size")).toContain("dark:bg-line-3")
    const tray = SHARED.dark.tray!
    const [over, alpha] = ALPHA.dark["line-3"]!
    const thumb = over.map((v, i) => v * alpha + tray[i]! * (1 - alpha))
    expect(luminance(thumb) / luminance(tray)).toBeGreaterThan(1.4)
  })

  it("leaves choice cards as they are: no track, no thumb", () => {
    const html = render("m", "chip")
    expect(thumbOf(html, "Size")).toBe("")
    expect(root(html, "Size")).not.toContain("bg-tray")
  })

  it("is the one look at every place: the plan switch, the billing, the Cloud size and the theme", () => {
    const onSale = { ...defaultPricing, cloud_yearly_configured: true, business_configured: true }
    const checkout = renderToString(<BuyCheckout initialPlan="cloud" initialBilling="monthly" initialPricing={onSale} initialCountry="US" />)
    const plans = renderToString(<PlanBoxes pricing={onSale} />)
    const theme = renderToString(<ThemeSegments />)
    const places: [string, string][] = [[checkout, "Licence or Cloud"], [checkout, CLOUD_CHOICE_GROUP], [plans, CLOUD_CHOICE_GROUP], [theme, "Theme"]]
    for (const [html, label] of places) {
      expect(root(html, label), label).toContain("bg-tray")
      expect(root(html, label), label).not.toMatch(/\b(ring-1|bg-muted|rounded-ctl|rounded-md)\b/)
      expect(thumbOf(html, label), label).toContain("data-segment-thumb")
    }
  })
})
