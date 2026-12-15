import { readFileSync } from "node:fs"
import { join } from "node:path"
import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { PAINT as DRAWER_PAINT } from "@/components/site/objects/parts"
import { alternatives } from "@/lib/alternatives"
import { OG_ALT, OG_IMAGE_VERSION, OgCard, PAINT } from "@/lib/og-card"
import { CARD_PAGES } from "@/lib/og-pages"
import { drawPageCard, leadClause, rupees } from "@/lib/og-pages-draw"
import { pageMetadata } from "@/lib/pageMetadata"
import type { Pricing } from "@/lib/pricing"

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8")

/**
 * The share cards are the site's object world: paint, ink and the pale blue
 * floor. A wash, an orbit or a glow would come back as a gradient, so the only
 * one left is the logo's ring (an SVG gradient, not a CSS one).
 */
describe("the share cards", () => {
  const pricing = { lifetime_inr: 49999, cloud_inr: 4999, cloud_configured: true } as Pricing

  it("draw every page that has a card of its own, in paint with no wash, and never a dollar", () => {
    const pages = Object.keys(CARD_PAGES)
    expect(pages.length).toBeGreaterThan(30)
    for (const path of ["/", ...pages]) {
      const card = path === "/" ? <OgCard /> : drawPageCard(path, { pricing, rupee: true })
      expect(card, path).not.toBeNull()
      const html = renderToString(card!)
      expect(html, path).not.toMatch(/-gradient\(/)
      expect(html, path).not.toContain("$")
    }
    expect(renderToString(drawPageCard("/pricing", { pricing, rupee: true })!)).toContain("₹49,999")
  })

  it("paint the drawers as the site's server does", () => {
    for (const [area, [face, shade]] of Object.entries(DRAWER_PAINT)) expect(PAINT[area as keyof typeof PAINT], area).toMatchObject({ face, shade })
  })

  it("write money in rupees from the live price, the sign only when its glyph loaded", () => {
    expect(rupees(49999, true)).toBe("₹49,999")
    expect(rupees(49999, false)).toBe("INR 49,999")
    expect(read("app/buy/opengraph-image.tsx")).toMatch(/getPricing\(\)[\s\S]*loadRupeeFont\(\)/)
    expect(read("lib/og-fonts.ts")).toContain("text=%E2%82%B9")
  })

  it("say how each rival bills with the start of the page's own words", () => {
    for (const a of alternatives) {
      if (!a.rival) continue
      const clause = leadClause(a.rival.billing)
      expect(a.rival.billing.startsWith(clause.replace(/\.$/, "")), a.slug).toBe(true)
    }
  })

  it("are version 8, named with it on every network, and a page with none of its own shows the home card", () => {
    expect(OG_IMAGE_VERSION).toBe("8")
    expect(read("app/buy/layout.tsx")).toContain("/buy/opengraph-image?v=${OG_IMAGE_VERSION}")
    const own = pageMetadata({ title: "Compare", description: "d", path: "/compare" })
    const url = `/og/compare?v=${OG_IMAGE_VERSION}`
    expect((own.openGraph as { images: { url: string; alt: string }[] }).images[0]).toMatchObject({ url, alt: `Compare: ${CARD_PAGES["/compare"]}.` })
    expect((own.twitter as { card: string; images: { url: string }[] }).images[0]!.url).toBe(url)
    expect((own.twitter as { card: string }).card).toBe("summary_large_image")
    const none = pageMetadata({ title: "Nowhere", description: "d", path: "/nowhere" })
    expect((none.twitter as { images: { url: string; alt: string }[] }).images[0]).toEqual({ url: `/twitter-image?v=${OG_IMAGE_VERSION}`, alt: OG_ALT })
  })
})
