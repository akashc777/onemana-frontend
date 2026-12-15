import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { AudienceView } from "@/components/site/AudienceView"
import { PlanBoxes } from "@/components/site/PlanBoxes"
import { alternatives } from "@/lib/alternatives"
import { defaultPricing } from "@/lib/pricing"

/**
 * A card lifts because it opens something, and only then (the interaction
 * layer's card kind). Storefront audit H16 and A5: the plan cards and the
 * audience pages' mini price cards lifted though they were not links, while
 * the button inside had a hover of its own; A3: a point's tile turned when
 * its row, which does nothing, was hovered.
 */
const read = (rel: string) => readFileSync(resolve(__dirname, "../..", rel), "utf8")
const opening = (html: string, re: RegExp) => html.match(re) ?? []

describe("cards that are not links", () => {
  it("the plan boxes hold still; the button in each is what answers", () => {
    const html = renderToString(<PlanBoxes pricing={defaultPricing} />)
    const classes = [...html.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1]!.split(/\s+/))
    expect(classes.filter((c) => /^(lift|lift-2|lift-move|hover-lift|hover:ring.*)$/.test(c))).toEqual([])
    expect(html).not.toContain('data-interactive="card"')
    expect(opening(html, /<a[^>]*class="ob-plate-btn[^"]*"[^>]*>/g)).toHaveLength(3)
  })

  it("the audience pages' price boxes hold still, with the plate's 48 px buttons, and a point's tile does not turn", () => {
    const html = renderToString(<AudienceView a={alternatives[0]!} pricing={{ ...defaultPricing, cloud_configured: true }} />)
    const classes = [...html.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1]!.split(/\s+/))
    expect(classes.filter((c) => /^(lift|lift-2|lift-move|hover-lift)$/.test(c))).toEqual([])
    expect(html).not.toMatch(/group-hover:-rotate-6/)
    const buy = opening(html, /<a[^>]*href="\/buy(\?plan=cloud)?"[^>]*>/g)
    expect(buy).toHaveLength(2)
    for (const b of buy) expect(b).toContain("ob-plate-btn")
  })
})

describe("cards that open something", () => {
  const css = read("components/site/objects/objects.css")
  const still = (selector: string) => new RegExp(`prefers-reduced-motion: reduce\\) \\{[^\\n]*${selector.replace(/[.*]/g, "\\$&")}`)

  // B1: the featured post lifted and zoomed its cover at once.
  it("the newest post and the tiles are links, and hold still where motion is not welcome", () => {
    const src = read("app/blog/page.tsx")
    expect(src).toMatch(/<Link href=\{`\/blog\/\$\{post\.slug\}`\}[^>]*className="bl-lead group"/)
    expect(src).not.toMatch(/scale-\[1\.02\]/)
    expect(css).toMatch(still(".bl-tile"))
  })

  // T1: the template bars filled over about 530 ms, and under reduced motion too.
  it("the template tiles are links whose week bars fill under the pointer, only where motion is welcome", () => {
    const src = read("app/templates/page.tsx")
    expect(src).toContain("<Link href={`/templates/${t.id}`}")
    expect(src).toContain('className="ob-paint tp-tile"')
    expect(css).toContain(".tp-tile:hover .tp-weeks i")
    expect(css).toMatch(still(".tp-weeks i"))
  })
})
