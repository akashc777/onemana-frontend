import { readFileSync } from "node:fs"
import { join } from "node:path"
import { renderToString } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

import { PAINT } from "@/lib/og-card"
import { loadCover, PostOgCard, POST_CARD_VERSION } from "@/lib/og-post-card"

/**
 * A guide's, a post's or a changelog entry's card: the title, the author line,
 * and a box in its drawer's paint with the page's mark and label on it, or the
 * post's cover as the box's screen. The author's face is the only gradient.
 */
describe("the post and guide card", () => {
  it("keeps the author line, with the face as the only gradient, beside a box in the topic's paint", () => {
    const html = renderToString(<PostOgCard eyebrow="Running it" title="The demo worked" kind="Blog" meta="Priya Raman · 2026" author="Priya Raman" hue="sun" icon="server" />)
    expect(html).toContain(">PR<")
    expect(html).toContain("Priya Raman · 2026")
    expect(html.match(/-gradient\(/g)).toHaveLength(1)
    expect(html).toContain("linear-gradient(140deg")
    expect(html).toContain(`background:${PAINT.calendar.face}`)
    expect(html).toContain("Running it")
  })

  it("draws a group it can't name by its initial, and a post's cover in place of the mark", () => {
    expect(renderToString(<PostOgCard eyebrow="Billing" title="Invoices" kind="Docs" icon={null} />)).toMatch(/>B<\/div>/)
    const src = "data:image/png;base64,iVBORw0KGgo="
    const html = renderToString(<PostOgCard eyebrow="Tables" title="Tables grow into bases" kind="Blog" hue="lake" icon="table" cover={src} />)
    expect(html).toContain(`src="${src}"`)
    expect(html).toContain(`background:${PAINT.tables.face}`)
  })

  // A guide's box was its group's colour, which for most groups is the dark
  // plate; it is the Docs drawer's paint, with the group's mark and name.
  it("paints a guide's box as the Docs drawer, and falls back in sentence case", () => {
    const docs = readFileSync(join(process.cwd(), "app/docs/[slug]/opengraph-image.tsx"), "utf8")
    expect(docs).toContain('paint="docs"')
    for (const file of ["blog/[slug]/opengraph-image.tsx", "docs/[slug]/opengraph-image.tsx"]) {
      const src = readFileSync(join(process.cwd(), "app", file), "utf8")
      expect(src, file).not.toMatch(/"OneCamp (Blog|Docs)"/)
      expect(src, file).not.toContain("|| site.tagline")
    }
  })

  it("is version 9, so social caches fetch the new card", () => {
    expect(POST_CARD_VERSION).toBe("9")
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
