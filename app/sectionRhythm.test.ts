import { readFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { describe, expect, it } from "vitest"

import { SECTION_END, SECTION_SPACING } from "@/components/ui/Section"
import { APP } from "@/lib/appSystem"
import config from "../tailwind.config"

/**
 * One vertical rhythm between sections, on every page (the December
 * refresh): each section holds 72 px above and below its content on a phone
 * and 128 on a wider screen, so two sections' content sit 144 px apart on a
 * phone and 256 on a computer, and a band's edge sits the same 72/128 from
 * its content. The two numbers are one token (APP.section in
 * lib/appSystem.ts), drawn as the spacing steps `section` and `section-lg`.
 * It was 64/96 above and 80/112 below, 208 px apart on a computer.
 *
 * Pages keep it by using Section, or SECTION_END for a first section that
 * follows a PageHeader; no page wrapper sets a bottom padding of its own.
 */
const ROOT = resolve(__dirname, "..")
const PAGES = [
  "app/page.tsx",
  "app/pricing/page.tsx",
  "app/buy/BuyCheckout.tsx",
  "app/free/page.tsx",
  "app/verify/page.tsx",
  "app/not-found.tsx",
  "app/tour/page.tsx",
  "app/templates/page.tsx",
  "components/site/AudienceView.tsx",
  "components/site/PlanComparison.tsx",
  "components/site/AboutView.tsx",
  "components/site/TemplateView.tsx",
  "components/site/CompareView.tsx",
]

describe("the section rhythm", () => {
  it("is one token: 72 px on a phone and 128 from sm, as the spacing steps section and section-lg", () => {
    expect(APP.section).toEqual({ phone: 72, desktop: 128 })
    const spacing = (config.theme?.extend?.spacing ?? {}) as Record<string, string>
    expect(spacing.section).toBe("72px")
    expect(spacing["section-lg"]).toBe("128px")
  })

  it("is one pair of paddings, shared, the same above and below", () => {
    expect(SECTION_SPACING.default).toBe("pt-section pb-section sm:pt-section-lg sm:pb-section-lg")
    expect(SECTION_END).toBe("pb-section sm:pb-section-lg")
    for (const c of SECTION_END.split(" ")) expect(SECTION_SPACING.default).toContain(c)
  })

  it("no page wrapper sets a bottom padding of its own", () => {
    const offenders: string[] = []
    for (const file of PAGES) {
      const src = readFileSync(join(ROOT, file), "utf8")
      for (const m of src.matchAll(/<(section|div)\b[^>]*?className=\{?[`"]([^`"]*)[`"]/g)) {
        const cls = m[2]!
        const wrapper = m[1] === "section" || /\bcontainer-x\b/.test(cls)
        if (!wrapper || !/(^|\s)(sm:)?(pb|py)-(\d|\[|section)/.test(cls)) continue
        if (/(^|\s)pb-section sm:pb-section-lg(\s|$)/.test(cls)) continue
        // /about's rows are one document's rows, 40 px either side of a
        // hairline, inside a section that keeps the rhythm.
        if (file === "components/site/AboutView.tsx" && /(^|\s)py-10(\s|$)/.test(cls)) continue
        offenders.push(`${file}: ${cls}`)
      }
    }
    expect(offenders).toEqual([])
  })

  it("/about's rows sit 40 px from every hairline, the header's included", () => {
    // The first row was 48 px under the header's rule, each later row 40
    // under its own, and the docs index 40 under its header's.
    const src = readFileSync(join(ROOT, "components/site/AboutView.tsx"), "utf8")
    expect(src).toContain("className={`container-x pt-10 ${SECTION_END}`}")
    expect(src).toMatch(/border-b border-border py-10 first:pt-0/)
  })

  it("a band keeps the section's padding", () => {
    for (const file of PAGES) {
      const src = readFileSync(join(ROOT, file), "utf8")
      expect(src, file).not.toMatch(/<Section\b[^>]*\bband=[^>]*spacing="compact"/)
    }
  })
})
