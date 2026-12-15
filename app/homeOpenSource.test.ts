import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

/**
 * The home page says OneCamp is open source (the owner's ask, 15 Oct 2026),
 * in three places and no more: a word of the hero's lead and the close's hint,
 * each opening /open-source, and a shelf of the four parts (server, web app,
 * desktop app, Omarchy kit) after what running it involves, well below the
 * first screen.
 */
const page = readFileSync(join(process.cwd(), "app/page.tsx"), "utf8")
const waysIn = /function WaysIn[\s\S]*?\n}\n/.exec(page)?.[0] ?? ""

const hero = readFileSync(join(process.cwd(), "components/site/box/BoxHero.tsx"), "utf8")

describe("the hero's line", () => {
  it("is one word of the lead, opening /open-source, and no other line or button of its own", () => {
    const lead = /<p className="hb-lead">[\s\S]*?<\/p>/.exec(hero)?.[0] ?? ""
    expect(lead).toMatch(/One <Link href="\/open-source" className="tap-target">open-source<\/Link> app/)
    expect(hero.match(/\/open-source/g)).toHaveLength(1)
    expect(hero.match(/<ButtonLink/g)).toHaveLength(1)
  })

  it("in the close, is Install free's hint on a computer and the shared hint on a phone, with no new element", () => {
    expect(page).toMatch(/function OpenSourceHint[\s\S]*?<Link href="\/open-source" className="link-quiet tap-target">\s*Open source\s*<\/Link>/)
    expect(waysIn).toMatch(/sm:block">\s*<OpenSourceHint \/> · Free for up to \{FREE_SEATS\} people/)
    expect(waysIn).toMatch(/sm:hidden">\s*<OpenSourceHint \/> · No sign-up · Free for up to \{FREE_SEATS\} people/)
    // The hints under the two buttons and the phone's one line: three, as before.
    expect(waysIn.match(/text-\[12\.5px\]/g)).toHaveLength(3)
    expect(waysIn.match(/<ButtonLink/g)).toHaveLength(2)
  })
})

describe("the band", () => {
  const at = (s: string) => page.indexOf(s)

  it("sits after what running it involves and before the comparison, far below the first screen", () => {
    expect(at('<section id="open-source"')).toBeGreaterThan(at('<section id="run"'))
    expect(at('<section id="open-source"')).toBeLessThan(at('<section id="compare"'))
    expect(at('<section id="open-source"')).toBeGreaterThan(at("<BoxHero"))
  })

  it("is the four parts from the same read, and the way to the page that says more", () => {
    const band = page.slice(at('<section id="open-source"'), at('<section id="compare"'))
    expect(band).toContain(">Open source, end to end</h2>")
    expect(band).toContain("<Parts facts={openSource} />")
    expect(band).toMatch(/<Link href="\/open-source">/)
    expect(page).toMatch(/Promise\.all\(\[getPricing\(\), getReleaseFacts\(\), getOpenSource\(\)\]\)/)
  })

  it("is not the page's night: that is the walkthrough's alone", () => {
    expect(page.match(/<section [^>]*className="night\b/g)).toHaveLength(1)
    expect(page).toMatch(/<section id="demo" className="night\b/)
  })
})
