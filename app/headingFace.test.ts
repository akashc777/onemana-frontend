import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

/**
 * Headings are Figtree at 650 (the December refresh, 14 Dec 2026): every h1 to h3,
 * the prices and the wordmark. Body text stays Inter. A heading set at a text
 * size (a template's task, an aside's title, a post's "Read next") is not a
 * display heading: it takes Inter's text cut at an app heading's 590, in one
 * rule the size class decides. Under Inter Tight, at 14 px, display-cut words
 * ran together ("Firstdraft", "Finaldelivery", "Ataglance").
 */
const css = readFileSync(join(__dirname, "globals.css"), "utf8")

describe("a heading set at a text size", () => {
  const rule = css.match(/:is\(h1, h2, h3, h4\):is\(([^)]*)\)\s*\{([^}]*)\}/)

  it("is caught by one rule for every text size on the scale", () => {
    expect(rule).not.toBeNull()
    const sizes = rule![1].split(",").map((s) => s.trim())
    for (const size of [".text-body", ".text-small", ".text-caption"]) expect(sizes).toContain(size)
  })

  it("takes the text cut at 590, with its size's own tracking", () => {
    expect(rule![2]).toMatch(/font-family:\s*var\(--font-rupee\),\s*var\(--font-sans\)/)
    expect(rule![2]).toMatch(/font-variation-settings:\s*normal/)
    expect(rule![2]).toMatch(/font-weight:\s*590/)
  })

  it("gives every other heading Figtree at 650, with no Inter optical size and no Inter Tight", () => {
    const display = css.match(/\nh1, h2, h3, \.font-display \{([^}]*)\}/)?.[1] ?? ""
    expect(display).toMatch(/font-family:\s*var\(--font-rupee\),\s*var\(--font-figtree\),\s*ui-sans-serif, system-ui, sans-serif;/)
    expect(display).not.toMatch(/opsz/)
    expect(css).toMatch(/\nh1, h2, h3 \{[^}]*font-weight:\s*650;/)
    expect(css.replace(/\/\*[\s\S]*?\*\//g, "")).not.toMatch(/font-display-face|Inter Tight/)
    const fonts = readFileSync(join(__dirname, "../lib/fonts.ts"), "utf8")
    expect(fonts).not.toMatch(/Inter_Tight/)
    expect(fonts).toMatch(/axes: \["opsz"\]/)
  })

  // A doc's or a post's own headings are display headings too.
  it("sets a reading page's headings in Figtree at 650", () => {
    const reading = css.match(/\.reading :where\(h2, h3, h4\) \{([^}]*)\}/)?.[1] ?? ""
    expect(reading).toMatch(/font-family:\s*var\(--font-rupee\),\s*var\(--font-figtree\)/)
    expect(reading).not.toMatch(/opsz/)
    expect(reading).toMatch(/font-weight:\s*650;/)
    expect(css).toMatch(/\.prose :where\(h1, h2, h3, h4\):not\(:where\(\[class~="not-prose"\] \*\)\) \{\s*font-weight: 650;/)
  })
})

// The wordmark beside the ring, in the nav and the footer, is display text.
describe("the wordmark", () => {
  it("is set in the display face", () => {
    for (const file of ["components/site/Nav.tsx", "components/site/Footer.tsx"]) {
      const src = readFileSync(join(__dirname, "..", file), "utf8")
      const link = src.match(/<Link href="\/" className="([^"]*)">\s*<LogoRing/)?.[1] ?? ""
      expect(link, file).toMatch(/\bfont-display\b/)
    }
  })
})
