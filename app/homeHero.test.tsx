import { readFileSync } from "node:fs"
import { join } from "node:path"
import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { AreaLegend } from "@/components/site/Areas"
import { HeroScene } from "@/components/site/showcase/HeroScene"
import { AREA, AREAS } from "@/lib/areas"
import { APP, CAMP, PAPER, SHARED } from "@/lib/appSystem"
import config from "../tailwind.config"

/**
 * The home page's first screen (the December refresh): one centred column,
 * the claim in the display face, the two ways in, the key to the area
 * colours, and the product itself directly below, drawn by its own
 * components. No offset glow bleeding off the page's edge behind the window:
 * the hero's one glow is a soft wash at its top, centred.
 *
 * Two small moments, each once and each short: the area tiles land (a drop
 * with a slight tilt, 60 ms apart), and the main call to action beckons with
 * two pulses of a brand ring, then holds still. Every distance and turn is
 * multiplied by --motion, so under reduced motion the tiles only fade in and
 * the ring never moves.
 */
const root = process.cwd()
const page = readFileSync(join(root, "app/page.tsx"), "utf8")
const css = readFileSync(join(root, "components/site/showcase/hero.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "")
const hero = page.slice(page.indexOf("export default async function HomePage"), page.indexOf('<Section id="product"'))
const close = page.slice(page.indexOf('<Section id="start"'))
const at = (s: string) => hero.indexOf(s)

/** The body of the first rule whose selector list is exactly `selector`. */
function rule(selector: string, src = css): string {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  return new RegExp(`(?:^|\\n|\\})\\s*${esc}\\s*\\{([^}]*)\\}`).exec(src)?.[1] ?? ""
}
function keyframes(name: string): string {
  const start = css.indexOf(`@keyframes ${name} {`)
  if (start < 0) return ""
  let depth = 0
  for (let i = css.indexOf("{", start); i < css.length; i++) {
    if (css[i] === "{") depth++
    if (css[i] === "}" && --depth === 0) return css.slice(start, i + 1)
  }
  return ""
}

type RGB = [number, number, number]
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB
function luminance([r, g, b]: RGB): number {
  const c = [r, g, b].map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!
}
function contrast(a: RGB, b: RGB): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi! + 0.05) / (lo! + 0.05)
}

describe("the hero's layout", () => {
  it("is one centred column: no twelve-column split, no right-hand column", () => {
    expect(hero.length, "no hero").toBeGreaterThan(200)
    expect(hero).toMatch(/className="[^"]*\bflex-col items-center text-center\b[^"]*"/)
    expect(hero).not.toMatch(/lg:grid-cols-12|lg:col-span-/)
  })

  it("reads pill, claim, lead, ways in, the area key, then the product and the facts", () => {
    const order = ["<ReleasePill", "<h1", "text-lead", "<HeroWaysIn", "<AreaLegend", "<HeroScene", "<FactsStrip"].map(at)
    expect(order.every((i) => i > -1), String(order)).toBe(true)
    expect([...order].sort((a, b) => a - b)).toEqual(order)
  })

  it("puts the product directly under the key, with nothing between them", () => {
    const between = hero.slice(at("<AreaLegend"), at("<HeroScene"))
    expect(between.match(/<[A-Za-z]/g)).toEqual(["<A", "<d"])
  })

  it("sets the claim in one ink, its second half in the brand-to-berry-to-dusk word, with no faint half", () => {
    const h1 = hero.slice(at("<h1"), hero.indexOf("</h1>"))
    expect(h1).toMatch(/<h1 className="[^"]*\btext-hero\b[^"]*\btext-balance\b|<h1 className="[^"]*\btext-balance\b[^"]*\btext-hero\b/)
    expect(h1).not.toMatch(/text-faint|text-muted-foreground|SunStroke/)
    expect(h1).toMatch(/<span className="hero-word[^"]*">on a server you own\.<\/span>/)
    expect(rule(".hero-word")).toMatch(/linear-gradient\([^;]*rgb\(var\(--brand\)\)[^;]*rgb\(var\(--camp-berry\)\)[^;]*rgb\(var\(--camp-dusk\)\)/)
    expect(rule(".hero-word")).toMatch(/background-clip:\s*text/)
    // One ramp across the whole phrase, wrapped or not: cloned, each line
    // would restart it, and "on" alone at a line's end would take it all.
    expect(rule(".hero-word")).not.toMatch(/box-decoration-break/)
  })

  it("every stop of the word clears large-text AA (3:1) on the page in both themes", () => {
    for (const theme of ["light", "dark"] as const) {
      const ground: RGB = SHARED[theme].background ?? PAPER[theme]
      const stops: Array<[string, RGB]> = [
        ["brand", SHARED[theme].brand as RGB],
        ["berry", hex(CAMP[theme]["camp-berry"]!)],
        ["dusk", hex(CAMP[theme]["camp-dusk"]!)],
      ]
      for (const [name, rgb] of stops) expect(contrast(rgb, ground), `${theme} ${name}`).toBeGreaterThanOrEqual(3)
    }
  })
})

describe("no blob behind the window", () => {
  it("the window has no glow of its own", () => {
    expect(renderToString(<HeroScene />)).not.toContain("sc-hero-glow")
    expect(css).not.toContain(".sc-hero-glow")
  })

  it("the hero's one glow is a soft brand wash behind its top, centred, and decorative", () => {
    expect(hero.match(/(?<![\w-])hero-glow(?![\w-])/g)).toHaveLength(1)
    expect(hero).toMatch(/<div aria-hidden="true" className="hero-glow[ "]/)
    expect(at("hero-glow")).toBeLessThan(at('className="container-x"'))
    const glow = rule(".hero-glow")
    expect(glow).toMatch(/radial-gradient\([^;]*at 50% \d+%,\s*rgb\(var\(--brand\) \/ 0\.1\d?\)/)
    expect(glow).toMatch(/pointer-events:\s*none/)
  })

  it("fades in from nothing at the section's top, so no edge shows under the nav", () => {
    // The wash starts at the section's top, where the radial is already a
    // few per cent in: a mask takes it from nothing to full over its top.
    const glow = rule(".hero-glow")
    for (const prop of ["-webkit-mask-image", "mask-image"]) {
      expect(glow).toMatch(new RegExp(`(?:^|;)\\s*${prop}:\\s*linear-gradient\\(to bottom, transparent, #000 \\d+px\\);`))
    }
    expect(rule(".dark .hero-glow")).not.toMatch(/mask/)
  })
})

describe("the hero's sizes come from the one table", () => {
  const extend = (config.theme?.extend ?? {}) as Record<string, Record<string, string>>

  it("the column is max-w-hero, APP.hero.column wide", () => {
    expect(hero).toMatch(/<div className="mx-auto flex max-w-hero flex-col items-center text-center">/)
    expect(extend.maxWidth?.hero).toBe(`${APP.hero.column}px`)
  })

  it("the glow is h-hero-glow, APP.hero.glow tall, and the stylesheet sets no height of its own", () => {
    expect(hero).toMatch(/<div aria-hidden="true" className="hero-glow h-hero-glow" \/>/)
    expect(extend.height?.["hero-glow"]).toBe(`${APP.hero.glow}px`)
    expect(rule(".hero-glow")).not.toMatch(/(?:^|;)\s*height:/)
  })

  it("the key's tiles are round by the tile's own shape, not an override", () => {
    const areas = readFileSync(join(root, "components/site/Areas.tsx"), "utf8")
    expect(areas).not.toMatch(/className="[^"]*!/)
    expect(areas).toMatch(/<AreaTile area=\{a\} shape="round" \/>/)
    expect(renderToString(<AreaLegend />).match(/rounded-pill/g)).toHaveLength(14)
  })
})

describe("the area tiles land, once", () => {
  const html = renderToString(<AreaLegend />)

  it("are the seven areas, in order, each its name on a pill with its own hue's tile", () => {
    expect(html).toMatch(/^<ul aria-label="What is in OneCamp" class="hero-land /)
    const chips = [...html.matchAll(/<li class="[^"]*\brounded-pill\b[^"]*"><span aria-hidden="true" class="([^ "]+)[^>]*>[\s\S]*?<\/span>([^<]+)<\/li>/g)].map((m) => [m[1], m[2]])
    const hue = (a: (typeof AREAS)[number]) => (AREA[a].hue === "agent" ? "[--hue:var(--agent)]" : `hue-${AREA[a].hue}`)
    expect(chips).toEqual(AREAS.map((a) => [hue(a), AREA[a].label]))
  })

  it("show from sm; a phone goes from the ways in straight to the product", () => {
    expect(hero).toMatch(/<AreaLegend className="[^"]*\bhidden sm:flex\b[^"]*" \/>/)
    expect(html).not.toMatch(/^<ul[^>]*class="[^"]*(?<![-:])\bflex\b(?!-)/)
  })

  it("answer no pointer: a key, not a menu", () => {
    expect(html).not.toMatch(/<a |<button|data-interactive|cursor-pointer|hover:/)
  })

  it("drop in with a −6° tilt over the enter step, 60 ms apart, one time", () => {
    const land = rule(".hero-land > *")
    expect(land).toMatch(/animation:\s*hero-land var\(--d-page\) var\(--ease\) both;/)
    expect(land).not.toMatch(/infinite|\b[2-9]\b\s*;/)
    expect(APP.motion.durations.page).toBeLessThanOrEqual(700)
    const frames = keyframes("hero-land")
    expect(frames).toMatch(/from\s*\{[^}]*opacity:\s*0;/)
    expect(frames).toMatch(/transform:\s*translateY\(calc\(-\d+px \* var\(--motion\)\)\) rotate\(calc\(-6deg \* var\(--motion\)\)\);/)
    const delays = [...css.matchAll(/\.hero-land > \*:nth-child\((\d)\)\s*\{\s*animation-delay:\s*(\d+)ms;\s*\}/g)].map((m) => [Number(m[1]), Number(m[2])])
    expect(delays.map(([n]) => n)).toEqual([1, 2, 3, 4, 5, 6, 7])
    for (let i = 1; i < delays.length; i++) expect(delays[i]![1] - delays[i - 1]![1]).toBe(60)
  })
})

describe("the main call to action beckons twice, then holds still", () => {
  it("is the hero's live demo button, and nothing else on the page beckons", () => {
    expect(page.match(/\bbeckon\b/g)).toHaveLength(1)
    const waysIn = /function HeroWaysIn[\s\S]*?\n}\n/.exec(page)?.[0] ?? ""
    expect(waysIn).toMatch(/<ButtonLink href=\{site\.demoStartUrl\} external variant="brand" size="xl" arrow className="beckon">\s*Try the live demo/)
    expect(close).not.toContain("beckon")
  })

  it("is a brand ring on its own layer beside the button, two pulses under 700 ms each, then none", () => {
    expect(rule(".beckon")).toMatch(/position:\s*relative/)
    const ring = rule(".beckon::after")
    expect(ring).toMatch(/pointer-events:\s*none/)
    expect(ring).toMatch(/border-radius:\s*inherit/)
    // At rest the ring is not there; its spread is times --motion.
    expect(ring).toMatch(/opacity:\s*0;/)
    expect(ring).toMatch(/box-shadow:\s*0 0 0 calc\(\d+px \* var\(--motion\)\) rgb\(var\(--brand\) \/ 0\.\d+\);/)
    const m = /animation:\s*beckon (\d+)ms var\(--ease(-std)?\) (\d+)ms 2 both;/.exec(ring)
    expect(m, ring).not.toBeNull()
    expect(Number(m![1])).toBeLessThanOrEqual(700)
    // It ends hidden, and it only fades and widens a hair (times --motion).
    const frames = keyframes("beckon")
    expect(frames).toMatch(/to\s*\{[^}]*opacity:\s*0;/)
    for (const t of frames.matchAll(/transform:\s*([^;]+);/g)) expect(t[1], t[0]).toMatch(/^scale\(calc\(1 [+-] 0\.0\d \* var\(--motion\)\)\)$/)
  })

  it("under reduced motion, the ring never shows and the tiles only fade", () => {
    const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"))
    expect(reduced).toMatch(/\.beckon::after[^{]*\{\s*animation:\s*none;/)
    // The tiles keep a plain fade there, and every distance and turn they
    // make anywhere is times --motion (0 there).
    expect(reduced).toMatch(/\.hero-land > \*\s*\{\s*animation-name:\s*hero-fade;/)
    expect(keyframes("hero-fade")).not.toMatch(/transform/)
    for (const m of keyframes("hero-land").matchAll(/transform:\s*([^;]+);/g)) {
      if (m[1]!.trim() === "none") continue
      for (const fn of m[1]!.matchAll(/(translate\w*|rotate)\(([^()]*(\([^()]*\))?[^()]*)\)/g)) expect(fn[2], fn[0]).toMatch(/var\(--motion\)/)
    }
  })
})
