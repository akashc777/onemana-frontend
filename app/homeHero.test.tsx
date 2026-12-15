import { readFileSync } from "node:fs"
import { join } from "node:path"
import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { BoxHero } from "@/components/site/box/BoxHero"
import { AREA, AREAS } from "@/lib/areas"
import { FREE_SEATS } from "@/lib/freePlan"
import { site } from "@/lib/site"

/**
 * The home page's first screen: THE BOX YOU OWN (components/site/box). Words
 * on the left; on the right OneCamp as the small server it runs on, a drawer
 * for each of the seven areas, the chosen area's page standing in its lid,
 * and a name plate that is a real text field.
 *
 * What is held here is what the server sends, so it is also what a reader
 * without JavaScript has: the first drawer is out and its page is drawn.
 * What the drawers and the plate do is components/site/box/box.test.tsx.
 */
const root = process.cwd()
const page = readFileSync(join(root, "app/page.tsx"), "utf8")
const css = readFileSync(join(root, "components/site/box/box.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "")
const html = renderToString(<BoxHero facts={<p>FACTS</p>} />).replace(/<!-- -->/g, "")
const words = html.slice(html.indexOf('class="hb-words"'), html.indexOf('class="hb-scene"'))
const text = (s: string) => s.replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim()

/** Every rule whose selector list names `selector` exactly, outside any @media. */
const flat = css.replace(/@(media|supports|keyframes)[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "")
function rules(selector: string, src = flat): string {
  return [...src.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter((m) => m[1]!.split(",").some((s) => s.trim() === selector))
    .map((m) => m[2])
    .join(";")
}

type RGB = [number, number, number]
const hex = (h: string): RGB => {
  const s = h.length === 4 ? h.replace(/#(.)(.)(.)/, "#$1$1$2$2$3$3") : h
  return [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) as RGB
}
function contrast(a: RGB, b: RGB): number {
  const lum = (c: RGB) => {
    const [r, g, bl] = c.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!
  }
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi! + 0.05) / (lo! + 0.05)
}
const mix = (a: RGB, b: RGB, share: number) => a.map((v, i) => v * (1 - share) + b[i]! * share) as RGB

describe("the hero's words", () => {
  it("are on the page as its first section, with the facts on the same floor", () => {
    const body = page.slice(page.indexOf("export default async function HomePage"))
    expect(body.indexOf("<BoxHero facts={<FactsStrip release={release} pricing={pricing} />} />")).toBeGreaterThan(-1)
    expect(body.indexOf("<BoxHero")).toBeLessThan(body.indexOf('<Section id="product"'))
    expect(html.indexOf("FACTS")).toBeGreaterThan(html.indexOf('class="hb-scene"'))
  })

  it("say what it is in one headline, which never fades, moves or waits (it is the LCP)", () => {
    expect(html.match(/<h1/g)).toHaveLength(1)
    expect(text(/<h1[\s\S]*?<\/h1>/.exec(words)![0])).toBe("Your team's chat, docs and calls, on a server you own.")
    expect(words).not.toMatch(/in-lift|in-rise|fx-fade|reveal|animate-|at-\d/)
    for (const c of [".hb-words", ".hb-h1", ".hb-lead", ".hb-ways"]) expect(rules(c), c).not.toMatch(/animation|opacity|transition/)
    expect(rules(".hb-h1")).toMatch(/font-family: var\(--font-figtree\)/)
  })

  it("have one primary button, the live demo, and Install free beside it for as many people as the plan says", () => {
    expect(words.match(/ui-btn-(primary|brand)/g)).toHaveLength(1)
    expect(words).toMatch(new RegExp(`<a [^>]*href="${site.demoStartUrl.replace(/[.?]/g, "\\$&")}"[^>]*>Try the live demo`))
    expect(words).toMatch(/<a [^>]*href="\/free"[^>]*>Install free<\/a>/)
    expect(text(words)).toContain(`Install free for up to ${FREE_SEATS} people`)
    const src = readFileSync(join(root, "components/site/box/BoxHero.tsx"), "utf8")
    expect(src, "the number is read from the plan, never typed").toContain("for up to {FREE_SEATS} people")
  })

  it("say it is open source, opening the page that says what is open", () => {
    expect(words).toMatch(/<a [^>]*href="\/open-source"[^>]*>open-source<\/a>/)
  })
})

describe("the drawers", () => {
  it("are the seven areas in their order, each a tab by its own name; the first is open, so the page reads whole without a script", () => {
    expect(html).toMatch(/role="tablist" aria-label="What is in OneCamp"/)
    const tabs = [...html.matchAll(/<button [^>]*role="tab"[^>]*>[\s\S]*?<\/button>/g)].map((m) => m[0])
    expect(tabs.map(text)).toEqual(AREAS.map((a) => AREA[a].label))
    expect(tabs.map((t) => /aria-selected="true"/.test(t))).toEqual(AREAS.map((_, i) => i === 0))
    expect(tabs.map((t) => /tabindex="0"/i.test(t)), "one Tab stop").toEqual(AREAS.map((_, i) => i === 0))
    expect(html).toMatch(/<div class="hb-slot" role="tabpanel" id="hb-screen" aria-labelledby="hb-tab-chat">/)
    for (const t of tabs) expect(t).toContain('aria-controls="hb-screen"')
    expect(html.match(/class="hb-bay" [^>]*data-on=""/g)).toHaveLength(1)
    expect(html.match(/class="hb-screen" [^>]*data-on=""/g)).toHaveLength(1)
    // The app's own page stands in it, for a computer and for a phone.
    const screen = html.slice(html.indexOf('class="hb-glass"'), html.indexOf('class="hb-bounce"'))
    expect(screen).toContain("The dark version finally passes contrast on the small text.")
    expect(screen.match(/class="hb-fit/g)).toHaveLength(2)
  })

  it("each name clears 4.5:1 on its own paint, at the paint's lightest and darkest", () => {
    for (const a of AREAS) {
      const own = rules(`.hb [data-area="${a}"]`)
      const solid = hex(/--c: (#[0-9a-f]{6})/.exec(own)![1]!)
      const on = hex((/--on: (#[0-9a-f]{3,6})/.exec(own) ?? /--on: (#[0-9a-f]{3,6})/.exec(rules(".hb [data-area]")))![1]!)
      expect(contrast(on, solid), `${a} on its paint`).toBeGreaterThanOrEqual(4.5)
      // The face is a shade lighter at its top and darker at its foot; the name starts 17 px down.
      const face = /linear-gradient\(rgb\(255 255 255 \/ ([\d.]+)\), transparent (\d+)%/.exec(rules(".hb-face"))!
      const light = Number(face[1]) * (1 - 17 / (206 * (Number(face[2]) / 100)))
      expect(contrast(on, mix(solid, [255, 255, 255], light)), `${a} at the name's top`).toBeGreaterThanOrEqual(4.5)
    }
  })

  // Sorted in depth with its walls, a face was not painted once the box was scrolled half off the screen.
  it("are painted in their order in the page, the face last, never sorted in depth", () => {
    expect(css).not.toMatch(/transform-style:/)
    expect(rules(".hb-bay")).toMatch(/perspective: var\(--p\)/)
    const bay = html.slice(html.indexOf('class="hb-bay"'), html.indexOf('class="hb-name"'))
    expect([...bay.matchAll(/class="hb-(cast|wall|tray|face)"/g)].map((m) => m[1])).toEqual(["cast", "wall", "wall", "tray", "face"])
  })
})

describe("the box's scale", () => {
  // tan(atan2()) over 100vw came out negative in Safari (the box stood on its head) and as nothing in Firefox.
  it("is a plain number above zero at every width, never worked out in the browser", () => {
    const steps = [...css.matchAll(/--k: ([^;]+);/g)].map((m) => m[1]!)
    expect(steps.length).toBeGreaterThan(20)
    for (const k of steps) expect(k).toMatch(/^(0\.[5-9]\d*|1(\.\d+)?)$/)
  })
})

describe("the box's one move", () => {
  it("is the first drawer opening, once, in CSS", () => {
    expect(css).not.toMatch(/infinite|alternate|animation-iteration-count/)
    expect(html).toMatch(/<div class="hb-works" data-boot="">/)
  })

  it("is still under reduced motion, and so is every drawer after it", () => {
    const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"))
    const [, sel, body] = /\{\s*([^{}]+)\{([^{}]*)\}/.exec(reduced)!
    for (const c of [".hb-face", ".hb-tray", ".hb-wall", ".hb-cast", ".hb-bounce", ".hb-screen", ".hb-screen[data-on]"]) expect(sel!.split(",").map((s) => s.trim()), c).toContain(c)
    expect(body).toMatch(/transition: none; animation: none !important/)
  })
})

describe("the name plate", () => {
  it("is a labelled text field that says what to do, capped, with nothing to send", () => {
    const strip = html.slice(html.indexOf('class="hb-strip"'))
    expect(strip).toMatch(/<label class="hb-plate"><span class="sr-only">Your team&#x27;s name, on the box<\/span>/)
    expect(strip).toMatch(/<input [^>]*placeholder="Your team"/)
    expect(strip).toMatch(/<input [^>]*maxLength="22"/i)
    expect(strip).not.toMatch(/<form|name="/)
    expect(text(strip)).toContain("Write your team's name")
  })
})
