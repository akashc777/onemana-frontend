import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

import { MOTION_TIMES, motionCss } from "@/lib/tailwindAppSystem"

/**
 * Nothing is hidden at load (site.md G5). The entrances that may carry an
 * LCP candidate or text (the hero's copy lift, the window's rise, a
 * section's reveal) move with transform alone: an element at opacity 0 is
 * not painted, so fading the H1 or the hero image would hold back the LCP,
 * and a crawler, a link preview, a print or a browser without scroll
 * timelines would meet an empty page. Opacity is for decoration only (a
 * floating chip, a stamp, a ring).
 */
const css = motionCss() as Record<string, Record<string, unknown>>
const frames = (name: string) => JSON.stringify(css[`@keyframes ${name}`])

describe("entrances never hide", () => {
  it("lift, rise, pop and reveal move with transform alone", () => {
    for (const name of ["v3-lift", "v3-rise", "v3-pop", "v3-reveal"]) {
      expect(frames(name), name).not.toMatch(/opacity|visibility/)
      expect(frames(name), name).toMatch(/transform/)
    }
  })

  it("the classes that carry text use those keyframes", () => {
    expect(String(css[".in-lift"]?.animation)).toMatch(/^v3-lift /)
    expect(String(css[".in-rise"]?.animation)).toMatch(/^v3-rise /)
    const supports = css["@supports (animation-timeline: view())"] as Record<string, Record<string, string>>
    expect(supports[".reveal"]?.animation).toMatch(/^v3-reveal /)
  })

  it("everything moving stops for reduced motion", () => {
    const reduced = css["@media (prefers-reduced-motion: reduce)"] as Record<string, Record<string, string>>
    const stilled = Object.keys(reduced).join(",")
    for (const cls of [".in-lift", ".in-rise", ".in-chip", ".reveal", ".spin-40", ".spin-60", ".spin-90r", ".bob", ".fx-shake", ".fx-stamp"]) {
      expect(stilled, cls).toContain(cls)
    }
  })

  it("keeps no stroke-drawing entrance: the hero's hand-drawn stroke is gone, and nothing else draws one", () => {
    expect(css[".in-draw"]).toBeUndefined()
    expect(css["@keyframes v3-draw"]).toBeUndefined()
    expect(MOTION_TIMES).not.toHaveProperty("draw")
    expect(JSON.stringify(css)).not.toMatch(/in-draw|v3-draw|strokeDash/)
  })

  // The hero's words and its one move are held by app/homeHero.test.tsx: the
  // H1 never fades or waits, and the box's first drawer opens once, in CSS,
  // ending where the page without the animation stands.
  it("the home hero's opening move ends on the box as it is drawn, so nothing waits for it to be seen", () => {
    const css = readFileSync(join(process.cwd(), "components/site/box/box.css"), "utf8")
    const frames = [...css.matchAll(/@keyframes (hb-[\w-]+) \{([^@]*?)\}\s*\}/g)]
    expect(frames).toHaveLength(6)
    for (const [, name, body] of frames) {
      expect(body, name).toMatch(/^\s*from \{/)
      expect(body, name).not.toMatch(/\bto \{|100%/)
    }
  })
})
