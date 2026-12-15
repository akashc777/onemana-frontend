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

    // The home page shows its six as drawers of its own (components/site/home/Questions).
    it("is what /pricing and the audience pages use; the home page's are drawers, the rupees first", () => {
        const home = readFileSync(join(process.cwd(), "app/page.tsx"), "utf8")
        expect(home).toMatch(/<Questions\s+items=\{\[\s+whyRupees,/)
        // /pricing folds its questions into accordions (site.md S13, P4),
        // each a <details> with its <summary>; the trial question opens first.
        const pricing = readFileSync(join(process.cwd(), "app/pricing/page.tsx"), "utf8")
        expect(pricing).toContain("<QuestionAccordion items={questions} open={[0, 2]} />")
        const audience = readFileSync(join(process.cwd(), "components/site/AudienceView.tsx"), "utf8")
        expect(audience).toMatch(/<Question(List|Accordion)/)
        expect(audience).not.toMatch(/FaqItem/)
    })
})
