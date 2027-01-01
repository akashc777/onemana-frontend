import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { AudienceView } from "@/components/site/AudienceView"
import { alternativeBySlug } from "@/lib/alternatives"
import { audienceBySlug } from "@/lib/audiences"
import { PLAN } from "@/lib/plans"
import { defaultPricing } from "@/lib/pricing"
import { TRUE_WORDS, trueWords } from "@/lib/trueWords"

/**
 * The /for and /alternatives pages: each point a painted tile, what the rival
 * does better and how to move on the paint of the area it replaces, and the
 * record drawn, not photographed.
 */
describe("an alternatives page", () => {
    const a = alternativeBySlug("slack")!
    const html = renderToString(<AudienceView a={a} pricing={{ ...defaultPricing, cloud_configured: true }} />)

    it("paints every point a tile of its own, the first in the paint of the area it replaces (Slack: chat)", () => {
        const tiles = [...html.matchAll(/data-paint="([a-z]+)" class="au-tile ob-paint/g)].map((m) => m[1])
        expect(tiles).toHaveLength(a.points.length)
        expect(tiles[0]).toBe("chat")
        for (const p of a.points) expect(html.replace(/&#x27;/g, "'")).toContain(`>${p.title}</h2>`)
    })

    it("says where the rival is better, and how to move, on that paint, before the prices", () => {
        const band = html.slice(html.indexOf('<section data-paint="chat" class="ob-paint'))
        expect(band.indexOf('id="they-win"')).toBeGreaterThan(-1)
        expect(band.indexOf('aria-labelledby="move"')).toBeGreaterThan(band.indexOf('id="they-win"'))
        expect(html.indexOf('id="they-win"')).toBeLessThan(html.indexOf(`${PLAN.licence.name}</`))
    })
})

describe("the compliance page", () => {
    const html = renderToString(<AudienceView a={trueWords(audienceBySlug("compliance")!)} pricing={defaultPricing} />)

    it("draws the record as the app draws it, never a screenshot, and prints two rows of it on paper", () => {
        expect(html).not.toMatch(/<img\b/)
        // What a page's list says too much of is said as it is, and each pair still finds its sentence there.
        expect(html).toContain("A setting takes email addresses")
        expect(html).toContain("If it cannot be written down, it does not happen.")
        for (const [slug, pairs] of Object.entries(TRUE_WORDS)) {
            const page = audienceBySlug(slug) ?? alternativeBySlug(slug)!
            const [listed, shown] = [page, trueWords(page)].map((p) => JSON.stringify(p))
            for (const [was, is] of pairs) {
                expect(listed, slug).toContain(JSON.stringify(was).slice(1, -1))
                expect(shown.replaceAll(is || "\0", ""), slug).not.toContain(JSON.stringify(was).slice(1, -1))
            }
            expect(shown, slug).not.toContain('""')
        }
        expect(html).toMatch(/role="img" aria-label="[^"]+"/)
        const card = html.slice(html.indexOf("What the record looks like"))
        expect(card).toMatch(/data-record="true" class="strip /)
        // What an auditor gets, said before the rows and without the word hash.
        expect(card.slice(0, card.indexOf("data-record"))).toContain("An auditor gets one file")
        expect(card).toMatch(/href="\/verify"[^>]*>Check a record you were given</)
    })
})
