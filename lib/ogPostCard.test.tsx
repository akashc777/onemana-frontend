import { readFileSync } from "node:fs"
import { join } from "node:path"
import { renderToString } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

import { OG } from "@/lib/og-card"
import { cardPalette, loadCover, PostOgCard, POST_CARD_VERSION } from "@/lib/og-post-card"

/**
 * A post's or a guide's link preview looks like the site's (version 5): the
 * page's ground, the words at 600, the topic or group as a chip in its camp
 * hue, the logo's rings. It kept what the site card dropped: a line grid, an
 * orange glow, an orange rule and an orange uppercase eyebrow over a 700
 * weight title, which is the template DESIGN.md names.
 */
describe("the post and guide card", () => {
  const html = renderToString(<PostOgCard eyebrow="Running it" title="The demo worked" meta="Akash Hadagali · 2026" hue="sun" />)

  // Design v3 (site.md OG3): the topic's canvas in the right third is lit
  // by its own hue, once; the old grid, orange rule and heavy weight stay gone.
  it("drops the grid, the orange rule and the heavy weight, and lights only the topic's canvas", () => {
    expect(html).not.toMatch(/linear-gradient\(#e8eaed/)
    expect(html.match(/radial-gradient/g) ?? []).toHaveLength(1)
    expect(html).not.toMatch(/font-weight:(700|800)/)
    expect(html.toLowerCase()).not.toContain("#cc4a0b")
  })

  it("names the topic in sentence case, in its hue's chip", () => {
    expect(html).not.toMatch(/text-transform:uppercase/)
    expect(html.toLowerCase()).toContain(`background:${OG.camp.sun.tint.toLowerCase()}`)
    expect(html.toLowerCase()).toContain(`color:${OG.camp.sun.ink.toLowerCase()}`)
    expect(html).toContain("Running it")
  })

  it("keeps the orange for the address alone, in the link ink", () => {
    expect(html.toLowerCase()).toContain(`color:${OG.link.toLowerCase()}`)
  })
})

/**
 * A card for a post or guide that cannot be read (deleted, or the backend
 * down) still makes a sentence-case card whose line stays clear of the
 * corner's rings: it read "OneCamp Blog" over the site's whole tagline, which
 * ran into the rings.
 */
describe("the fallback cards", () => {
  for (const file of ["blog/[slug]/opengraph-image.tsx", "docs/[slug]/opengraph-image.tsx"]) {
    it(`${file} falls back in sentence case, briefly`, () => {
      const src = readFileSync(join(process.cwd(), "app", file), "utf8")
      expect(src).not.toMatch(/"OneCamp (Blog|Docs)"/)
      expect(src).not.toContain("|| site.tagline")
    })
  }
})

/**
 * The right of the card says what the page is about (site-wide share audit,
 * Dec 2026): it was an empty gradient panel, so on X, which shows only the
 * image, every guide's card looked the same.
 */
describe("the card's picture", () => {
  it("draws a guide's group mark large, white on its hue's gradient, with a small Docs label", () => {
    const html = renderToString(<PostOgCard eyebrow="Chat" title="Polls" hue="sky" mark={{ icon: "chat", label: "Docs" }} />)
    expect(html).toContain(`linear-gradient(140deg, ${OG.camp.sky.a1}, ${OG.camp.sky.a2})`)
    expect(html).toContain('stroke="white"')
    expect(html).toContain(">Docs<")
    // The rings and dots wear the group's hue.
    expect(html).toContain(`dashed ${OG.camp.sky.strong}59`)
  })

  it("draws an AI group in the agent's indigo and a group that is no area in ink, never sky", () => {
    const agent = renderToString(<PostOgCard eyebrow="AI" title="Model per job" hue="agent" mark={{ icon: "agent", label: "Docs" }} />)
    expect(agent).toContain(`linear-gradient(140deg, ${OG.agent.a1}, ${OG.agent.a2})`)
    expect(agent.toLowerCase()).not.toContain(OG.camp.sky.strong.toLowerCase())
    const ink = renderToString(<PostOgCard eyebrow="Deployment" title="Disk space" hue="ink" mark={{ icon: "server", label: "Docs" }} />)
    expect(ink).toContain(`linear-gradient(140deg, ${OG.text2}, ${OG.text})`)
    expect(ink.toLowerCase()).not.toContain(OG.camp.sky.strong.toLowerCase())
    expect(cardPalette("ink").tint).toBe(OG.paper)
  })

  it("draws a group it can't name by its initial", () => {
    const html = renderToString(<PostOgCard eyebrow="Billing" title="Invoices" hue="ink" mark={{ icon: null, label: "Docs" }} />)
    expect(html).toMatch(/>B<\/div>/)
  })

  it("shows a post's cover instead of the mark, and narrows the title beside it", () => {
    const src = "data:image/png;base64,iVBORw0KGgo="
    const html = renderToString(<PostOgCard eyebrow="Tables" title="Tables grow into bases" hue="lake" mark={{ icon: "table", label: "Blog" }} cover={src} />)
    expect(html).toContain(`src="${src}"`)
    expect(html).not.toContain(">Blog<")
    expect(html).toContain("max-width:560px")
  })

  it("is version 8, so social caches fetch the new card", () => {
    expect(POST_CARD_VERSION).toBe("8")
  })
})

describe("a post's cover for the card", () => {
  const reply = (body: BodyInit, type: string, status = 200) => async () => new Response(body, { status, headers: { "content-type": type } })

  it("comes back as a data URL for a JPEG or PNG", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(reply(new Uint8Array([0xff, 0xd8, 0xff]), "image/jpeg"))
    expect(await loadCover("https://backend.example/m/1")).toBe("data:image/jpeg;base64,/9j/")
    fetchSpy.mockRestore()
  })

  it("is null for what the card can't draw, a failed read, or no cover at all", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(reply("x", "image/webp"))
    expect(await loadCover("https://backend.example/m/1")).toBeNull()
    fetchSpy.mockImplementation(reply("x", "image/png", 404))
    expect(await loadCover("https://backend.example/m/1")).toBeNull()
    fetchSpy.mockImplementation(async () => { throw new Error("timeout") })
    expect(await loadCover("https://backend.example/m/1")).toBeNull()
    expect(await loadCover("")).toBeNull()
    fetchSpy.mockRestore()
  })
})
