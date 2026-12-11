import { describe, expect, it, vi } from "vitest"

/**
 * A post's card stays under WhatsApp's 300 KB: a busy cover (a photo more
 * than a screenshot) can push the PNG past it, and such a post gets its
 * topic's mark instead of a card with no picture at all.
 */
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
const drawn: (string | null)[] = []
let limit = 10_000_000

vi.mock("@/lib/blog", async (orig) => ({
  ...(await orig<typeof import("@/lib/blog")>()),
  getPost: async () => ({ slug: "p", title: "A post", tags: ["chat"], author: "A Writer", cover_image: "/onecamp/blog/media/x", published_at: "2026-12-01T00:00:00Z", created_at: "2026-12-01T00:00:00Z" }),
}))
// The renderer's own font, so the test reads nothing from the network.
vi.mock("@/lib/og-fonts", () => ({ loadOgFonts: async () => undefined }))
vi.mock("@/lib/og-post-card", async (orig) => {
  const real = await orig<typeof import("@/lib/og-post-card")>()
  return {
    ...real,
    get CARD_MAX_BYTES() {
      return limit
    },
    loadCover: async () => PNG,
    PostOgCard: (props: Parameters<typeof real.PostOgCard>[0]) => {
      drawn.push(props.cover ?? null)
      return real.PostOgCard(props)
    },
  }
})

describe("a post's card", () => {
  it("keeps its cover when the card is within the budget", async () => {
    const { default: Image } = await import("./opengraph-image")
    drawn.length = 0
    const res = await Image({ params: { slug: "p" } })
    expect(res.headers.get("content-type")).toBe("image/png")
    expect((await res.arrayBuffer()).byteLength).toBeGreaterThan(1000)
    expect(drawn).toEqual([PNG])
  }, 60_000)

  it("draws the topic's mark instead when the cover would take it over", async () => {
    const { default: Image } = await import("./opengraph-image")
    limit = 1000
    drawn.length = 0
    const res = await Image({ params: { slug: "p" } })
    expect(res.headers.get("content-type")).toBe("image/png")
    await res.arrayBuffer()
    expect(drawn).toEqual([PNG, null])
  }, 60_000)
})
