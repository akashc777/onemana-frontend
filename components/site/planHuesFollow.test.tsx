import { readFileSync } from "node:fs"
import { join } from "node:path"
import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"

import FreePage from "@/app/free/page"
import { AREAS } from "@/lib/areas"
import { freeIncludes } from "@/lib/freePlan"
import { GuaranteeList } from "@/components/site/GuaranteeList"
import { PLAN_HUE } from "@/components/site/planHues"

/**
 * A plan's hue follows it onto the pages where it is chosen, and a band's hue
 * onto the numbers inside it.
 */
describe("hues that follow a thing", () => {
    // Ticks are a 16px moss check everywhere (site.md H9).
    // Since v3.1 a plan is no area: its checks take the meaning colour for
    // "included" (success), its ground is neutral, and the areas it holds
    // show as one row of tiles in their own colours.
    it("shows the free plan's areas on /free as drawers in their own paint, then the rest it includes, on no band", () => {
        const html = renderToString(<FreePage />)
        const list = html.slice(html.indexOf("What the free plan includes"))
        for (const a of AREAS) expect(list, a).toContain(`data-paint="${a}"`)
        for (const item of freeIncludes) expect(list.replace(/&#x27;/g, "'")).toContain(`<li>${item}</li>`)
        expect(html).not.toContain("data-band=")
    })

    it("shows the areas and the ticks in the checkout summary, with no plan hue", () => {
        // The checkout needs the app router to render, so its source is read.
        const src = readFileSync(join(process.cwd(), "app/buy/BuyCheckout.tsx"), "utf8")
        expect(src).not.toContain("PLAN_HUE")
        expect(src).toContain("<AreaRow")
        expect(src).toContain("<PlanBenefit key={b}>{b}</PlanBenefit>")
        expect(src).not.toContain("✓")
    })

    it("numbers the guarantees in the band's ink when they sit on one", () => {
        const html = renderToString(<GuaranteeList items={[{ title: "A", body: "B" }]} layout="row" hue="dusk" />)
        expect(html).toContain("hue-dusk flex size-7 items-center justify-center rounded-md bg-card")
    })
})
