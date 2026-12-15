import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"

import CostCalculator from "@/components/site/CostCalculator"
import { CompareView } from "@/components/site/CompareView"
import { StackTable } from "@/components/ui/StackTable"
import { appComponents } from "@/lib/tailwindAppSystem"
import { agentsYouBring, recordKeeping, rivals } from "@/lib/compare"
import { defaultPricing } from "@/lib/pricing"

/**
 * /compare on a phone was the least premium place on the site (storefront
 * audit §7 row 1): three tables scrolled sideways in a 390 px box, OneCamp's
 * row cut mid-sentence behind a fade, and the calculator was the plainest
 * control on the site.
 */
const html = renderToString(<CompareView pricing={defaultPricing} />)

describe("the comparison tables", () => {
  it("never scroll sideways: no table and no scrolling box, each rival a drawer that opens on its own panel", () => {
    expect(html).not.toMatch(/overflow-x-auto|\bfade-x\b|<table/)
    expect(html.match(/role="tab"/g)).toHaveLength(rivals.length)
    expect(html.match(/role="tabpanel"/g)).toHaveLength(rivals.length)
  })

  it("asks OneCamp the same three questions as every rival, after them", () => {
    const ours = html.slice(html.indexOf('class="rv-open rv-ours"'))
    expect(html.lastIndexOf('role="tabpanel"')).toBeLessThan(html.indexOf('class="rv-open rv-ours"'))
    expect(ours.slice(0, ours.indexOf("</dl>")).match(/<dt>/g)).toHaveLength(3)
  })

  it("lists every agent you bring and every record-keeping line", () => {
    expect(html.match(/<li class="port"/g)).toHaveLength(agentsYouBring.length)
    const strip = html.slice(html.indexOf('class="strip'))
    expect(strip.slice(0, strip.indexOf("</dl>")).match(/<dt /g)).toHaveLength(recordKeeping.length)
  })

  // G23: the citations were drawn four ways on this page alone.
  it("draws its citations one way: the quiet link, or the site's link in running text", () => {
    expect(html).not.toMatch(/decoration-border-strong|underline-offset-4/)
    expect(html).toMatch(/class="link-quiet tap-target"/)
  })

  it("a StackTable's first column names each card", () => {
    const t = renderToString(<StackTable caption="c" rows={[{ a: "Row one", b: "x" }]} rowKey={(r) => r.a} columns={[{ key: "a", label: "A", cell: (r) => r.a }, { key: "b", label: "B", cell: (r) => r.b }]} />)
    expect(t).toMatch(/<li[^>]*><p class="m-0 text-body font-\[590\] text-foreground">Row one<\/p><dl/)
    expect(t).toContain('<th scope="row"')
  })
})

describe("the cost calculator", () => {
  const calc = renderToString(<CostCalculator lifetimeUsd={261} pricing={defaultPricing} />)

  // C5: the browser's spin buttons; the slider was the only stepper.
  it("steps its number with two buttons, and the field shows no spin buttons", () => {
    expect(calc).toMatch(/<button[^>]*aria-label="One person fewer"[^>]*data-interactive="icon"/)
    expect(calc).toMatch(/<button[^>]*aria-label="One person more"[^>]*data-interactive="icon"/)
    const field = appComponents()[".ui-field"] as Record<string, Record<string, string>>
    expect(field["&[type='number']"]).toMatchObject({ appearance: "textfield" })
    expect(field["&[type='number']::-webkit-inner-spin-button"]).toMatchObject({ WebkitAppearance: "none" })
  })

  // C7: a flat disc that never answered the hand; a 40 px box under a finger.
  it("its slider is the slider kind: grab, a lift while held, a ring on the thumb, 44 px under a finger", () => {
    expect(calc).toMatch(/<input type="range"[^>]*class="ui-range /)
    const range = appComponents()[".ui-range"] as Record<string, unknown>
    expect(range.cursor).toBe("grab")
    expect(range["&:active"]).toEqual({ cursor: "grabbing" })
    expect(range["&:active::-webkit-slider-thumb"]).toEqual({ scale: "1.1", boxShadow: "var(--e-e3)" })
    expect(String((range["&:focus-visible::-webkit-slider-thumb"] as { boxShadow: string }).boxShadow)).toContain("rgb(var(--ring))")
    expect((range["@media (pointer: coarse)"] as { height: string }).height).toBe("2.75rem")
  })

  // "We want AI too.": its label showed the hand, but the box inside it showed
  // the arrow. A checkbox is pressed like its label, so it shows the hand too,
  // except when it is disabled.
  it("its AI checkbox shows the hand, as its label does", () => {
    expect(calc).toMatch(/<label class="[^"]*cursor-pointer[^"]*"><input type="checkbox"[^>]*class="ui-check"/)
    const check = appComponents()[".ui-check"] as Record<string, unknown>
    expect(check.cursor).toBe("pointer")
    expect(check["&:disabled"]).toMatchObject({ cursor: "not-allowed" })
  })
})
