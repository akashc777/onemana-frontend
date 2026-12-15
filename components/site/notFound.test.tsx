import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"

import NotFound from "@/app/not-found"

/**
 * A missing page is written down like everything else, and is a little
 * playful about it: the box with its cable pulled out, and four ways on as drawers.
 */
describe("the 404", () => {
    const html = renderToString(<NotFound />)

    it("shows the box unplugged, its cable lying loose", () => {
        expect(html).toContain("M-1500 330 C -700 300 -420 390 -250 342")
    })

    it("keeps the record row of the request", () => {
        expect(html).toContain("page.not_found")
    })

    it("offers the usual destinations as painted drawers", () => {
        const drawers = html.match(/<a[^>]*class="ob-drawer"[^>]*>/g) ?? []
        expect(drawers.map((a) => a.match(/href="([^"]+)"/)?.[1])).toEqual(["/", "/pricing", "/docs", "/docs#search"])
    })
})
