import { readFileSync } from "node:fs"
import { join } from "node:path"
import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { QuestionList } from "@/components/site/marketing"

/**
 * Answers are shown, not folded away.
 *
 * Every question used to be a <details> with a rotating plus: the FAQ
 * accordion a template ends on, with each answer a tap away. The answers are
 * short, so they are on the page, each pair on the same hairline grid.
 */
describe("questions and answers", () => {
    const items = [
        { q: "Is there a free trial, or a refund?", a: "Neither. Try the demo and the free plan first." },
        { q: "Do prices include GST?", a: "Yes." },
    ]

    it("shows every answer, with each question as a heading", () => {
        const html = renderToString(<QuestionList items={items} columns={2} />)
        expect(html).not.toMatch(/<details|<summary/)
        expect(html.match(/<h3/g)).toHaveLength(2)
        for (const { a } of items) expect(html).toContain(a)
        expect(html).toContain("md:grid-cols-2")
    })

    // The home page groups its six (site.md S13): Paying, Running it, AI and data.
    it("is what the home page uses, in groups", () => {
        const home = readFileSync(join(process.cwd(), "app/page.tsx"), "utf8")
        expect(home).toContain("<QuestionGroups")
        for (const label of ["Paying", "Running it", "AI and data"]) expect(home).toContain(`label: "${label}"`)
        expect(home.indexOf("whyRupees")).toBeLessThan(home.indexOf('label: "Running it"'))
    })

    it("is the box's question drawers on /pricing and the audience pages", () => {
        const pricing = readFileSync(join(process.cwd(), "app/pricing/page.tsx"), "utf8")
        expect(pricing).toMatch(/<Questions title="[^"]+" items=\{questions\}/)
        const audience = readFileSync(join(process.cwd(), "components/site/AudienceView.tsx"), "utf8")
        expect(audience).toContain("<Questions ")
        expect(audience).not.toMatch(/FaqItem/)
    })
})
