import { readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative } from "node:path"

import type { Metadata } from "next"
import { describe, expect, it, vi } from "vitest"

import { pageMetadata, shareCardUrl, SITE_LOCALE, SITE_TWITTER, twitterHandle } from "@/lib/pageMetadata"
import type { Pricing } from "@/lib/pricing"
import { site } from "@/lib/site"

/**
 * Every page carries the site's name, locale and X account, its own address
 * and a picture with words, because every page builds its metadata through
 * lib/pageMetadata.ts. Next merges openGraph and twitter shallowly, so one
 * page that set its own openGraph by hand dropped og:site_name, og:locale and
 * twitter:site, and that was every page but the home page.
 */

// The data a page's generateMetadata reads, so it resolves without a network.
const DOC = {
  id: "d1", slug: "polls", title: "Polls", category: "Chat", content: "", order_index: 1, status: "published" as const,
  seo_title: "Polls in OneCamp", seo_desc: "Ask a channel a question and see the answers come in.",
  published_at: "2026-10-01T10:00:00Z", created_at: "2026-10-01T09:00:00Z", updated_at: "2026-12-10T08:30:00Z",
}
const POST = {
  id: "p1", slug: "a-post", title: "A post", excerpt: "What shipped.", content: "", cover_image: "/onecamp/blog/media/x",
  author: "A Writer", tags: ["chat"], status: "published", seo_title: "", seo_desc: "",
  published_at: "2026-12-01T10:00:00Z", created_at: "2026-12-01T09:00:00Z", updated_at: "2026-12-02T10:00:00Z",
}
vi.mock("@/lib/docs", async (orig) => ({ ...(await orig<typeof import("@/lib/docs")>()), getDoc: async () => DOC, listPublishedDocs: async () => [DOC] }))
vi.mock("@/lib/blog", async (orig) => ({ ...(await orig<typeof import("@/lib/blog")>()), getPost: async () => POST, listPublishedPosts: async () => [POST] }))
vi.mock("@/lib/releases", async (orig) => ({
  ...(await orig<typeof import("@/lib/releases")>()),
  getChangelog: async () => [{ slug: "v2-82-0", title: "Tables grow into bases", publishedAt: "2026-12-11T01:00:00Z", story: "Tables grow into bases.", sections: [], version: "v2.82.0" }],
}))
const store = vi.hoisted(() => ({ cloud_live: undefined as Pricing["cloud_live"] }))
vi.mock("@/lib/pricing", async (orig) => {
  const real = await orig<typeof import("@/lib/pricing")>()
  return { ...real, getPricing: async () => ({ ...real.defaultPricing, ...store }) }
})

const APP = join(process.cwd(), "app")
const EXPORTS_METADATA = /export (const metadata\b|(async )?function generateMetadata\b)/
const NOINDEX = /index:\s*false/
const THROUGH_HELPER = /\b(pageMetadata|landingMetadata|legalMetadata)\(/

function metadataFiles(dir = APP, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry)
    if (statSync(p).isDirectory()) metadataFiles(p, out)
    else if (/^(page|layout)\.tsx?$/.test(entry) && EXPORTS_METADATA.test(readFileSync(p, "utf8"))) out.push(p)
  }
  return out
}

/** A dynamic route's params: the first its generateStaticParams lists, else the mocked records' slugs. */
async function paramsFor(rel: string, mod: { generateStaticParams?: () => unknown }): Promise<Record<string, string>> {
  const listed = mod.generateStaticParams ? ((await mod.generateStaticParams()) as Record<string, string>[]) : []
  if (listed.length) return listed[0]!
  if (rel.startsWith("docs/")) return { slug: DOC.slug }
  if (rel.startsWith("blog/")) return { slug: POST.slug }
  if (rel.startsWith("changelog/")) return { slug: "v2-82-0" }
  return {}
}

function expectSiteWide(m: Metadata, where: string) {
  const og = m.openGraph as Record<string, unknown> | undefined
  const tw = m.twitter as Record<string, unknown> | undefined
  expect(og?.siteName, `${where} og:site_name`).toBe(site.name)
  expect(og?.locale, `${where} og:locale`).toBe(SITE_LOCALE)
  expect(String(og?.url ?? ""), `${where} og:url`).toMatch(new RegExp(`^${site.url}`))
  expect(tw?.site, `${where} twitter:site`).toBe(SITE_TWITTER)
  expect(tw?.creator, `${where} twitter:creator`).toBe(SITE_TWITTER)
  expect(tw?.card, `${where} twitter:card`).toBe("summary_large_image")
  const ogImages = og?.images as { url: string; alt?: string }[]
  const twImages = tw?.images as { url: string; alt?: string }[]
  expect(ogImages?.[0]?.alt, `${where} og:image:alt`).toBeTruthy()
  expect(twImages?.[0]?.alt, `${where} twitter:image:alt`).toBeTruthy()
}

describe("the site's X account", () => {
  it("is read from site.twitter, written once", () => {
    expect(SITE_TWITTER).toBe(twitterHandle(site.twitter))
    expect(SITE_TWITTER).toBe(`@${site.twitter.split("/").pop()}`)
    expect(twitterHandle("https://x.com/someone/")).toBe("@someone")
    expect(twitterHandle("https://example.com/someone")).toBeUndefined()
    expect(twitterHandle("")).toBeUndefined()
  })
})

describe("pageMetadata", () => {
  it("always carries the site's name, locale and X account, and the page's own address", () => {
    const m = pageMetadata({ title: "Compare", description: "How it compares.", path: "/compare" })
    expectSiteWide(m, "/compare")
    expect((m.openGraph as { url: string }).url).toBe(`${site.url}/compare`)
    expect(m.alternates?.canonical).toBe("/compare")
  })

  it("gives an article its times and its own image's words, the same image on every network", () => {
    const m = pageMetadata({
      title: "Polls", description: "d", path: "/docs/polls", type: "article",
      publishedTime: "2026-10-01T10:00:00Z", modifiedTime: "2026-12-10T08:30:00Z",
      image: { url: "/docs/polls/opengraph-image?v=8", alt: "Polls · OneCamp docs" },
    })
    const og = m.openGraph as Record<string, unknown>
    expect(og.type).toBe("article")
    expect(og.publishedTime).toBe("2026-10-01T10:00:00Z")
    expect(og.modifiedTime).toBe("2026-12-10T08:30:00Z")
    expect(og.images).toEqual([{ url: "/docs/polls/opengraph-image?v=8", width: 1200, height: 630, alt: "Polls · OneCamp docs", type: "image/png" }])
    expect((m.twitter as { images: unknown }).images).toEqual([{ url: "/docs/polls/opengraph-image?v=8", alt: "Polls · OneCamp docs" }])
  })

  it("writes no article times on a page that is not one", () => {
    const og = pageMetadata({ title: "t", description: "d", path: "/x", publishedTime: "2026-01-01T00:00:00Z" }).openGraph as Record<string, unknown>
    expect(og.publishedTime).toBeUndefined()
  })

  it("names a card by its design and the page's last change, so a changed page is a new address to every cache", () => {
    expect(shareCardUrl("/docs/polls", "8", "2026-12-10T08:30:00Z")).toBe(`/docs/polls/opengraph-image?v=8.${(Date.parse("2026-12-10T08:30:00Z") / 1000).toString(36)}`)
    expect(shareCardUrl("/docs/polls", "8", "not a time")).toBe("/docs/polls/opengraph-image?v=8")
    expect(shareCardUrl("/docs/polls", "8")).toBe("/docs/polls/opengraph-image?v=8")
  })
})

describe("every page", () => {
  const files = metadataFiles()

  it("builds its metadata through the helper, or is kept out of search", () => {
    expect(files.length).toBeGreaterThan(20)
    const bypass = files
      .filter((f) => {
        const src = readFileSync(f, "utf8")
        return !THROUGH_HELPER.test(src) && !NOINDEX.test(src)
      })
      .map((f) => relative(APP, f))
    expect(bypass).toEqual([])
  })

  it("never writes an openGraph or twitter object by hand, which would drop the site's name and account", () => {
    const byHand = [...files, join(process.cwd(), "lib/landingMetadata.ts"), join(process.cwd(), "lib/legalPages.ts")]
      .filter((f) => /\b(openGraph|twitter)\s*:\s*\{/.test(readFileSync(f, "utf8")))
      .map((f) => relative(process.cwd(), f))
    expect(byHand).toEqual([])
  })

  // The real thing: each page's metadata as Next gets it. The root layout is
  // read above rather than imported (it loads next/font, which only a Next
  // build can).
  for (const file of metadataFiles().filter((f) => relative(APP, f) !== "layout.tsx")) {
    const rel = relative(APP, file)
    it(`${rel} carries the site's name, locale and X account`, async () => {
      if (NOINDEX.test(readFileSync(file, "utf8"))) return
      const mod = (await import(/* @vite-ignore */ file)) as {
        metadata?: Metadata
        generateMetadata?: (a: { params: unknown }) => Promise<Metadata>
        generateStaticParams?: () => unknown
      }
      const params = await paramsFor(rel, mod)
      // Newer routes take their params as a promise; a plain object read through await works for both.
      const m = mod.metadata ?? (await mod.generateMetadata!({ params: Object.assign(Promise.resolve(params), params) }))
      expectSiteWide(m, rel)
      if (rel !== "buy/layout.tsx" && rel !== "pricing/page.tsx") return
      // A link's preview names Cloud's price: the fixed one, a live "from", or
      // none while no server can be sold.
      const said = async () => JSON.stringify(await mod.generateMetadata!({ params: {} }))
      expect(await said()).toContain("₹9,999 a month")
      const live = { on: true, read_at: "2026-12-25T06:00:00Z", stale: false, from_paise: 2200000, sizes: [{ code: "s30", people_to: 30, price_paise: 2200000, region_name: "Canada" }] }
      try {
        store.cloud_live = live
        expect(await said()).toContain("from ₹22,000 a month")
        expect(await said()).not.toContain("9,999 a month")
        store.cloud_live = { ...live, from_paise: 0, sizes: [] }
        expect(await said()).not.toContain("a month")
      } finally {
        store.cloud_live = undefined
      }
    }, 30_000)
  }
})

describe("a guide's and a post's metadata", () => {
  it("names the guide's own card, with the guide's title as its words, and its times", async () => {
    const { generateMetadata } = await import("./docs/[slug]/page")
    const m = await generateMetadata({ params: { slug: "polls" } })
    const og = m.openGraph as Record<string, unknown>
    expect((og.images as { alt: string; url: string }[])[0]).toMatchObject({ alt: "Polls · OneCamp docs", url: expect.stringMatching(/^\/docs\/polls\/opengraph-image\?v=\d+\.[0-9a-z]+$/) })
    expect(og.publishedTime).toBe(DOC.published_at)
    expect(og.modifiedTime).toBe(DOC.updated_at)
  })

  it("names the post's own card, with the post's title as its words", async () => {
    const { generateMetadata } = await import("./blog/[slug]/page")
    const m = await generateMetadata({ params: { slug: "a-post" } })
    expect(((m.openGraph as Record<string, unknown>).images as { alt: string }[])[0]!.alt).toBe("A post · OneCamp blog")
    expect((m.twitter as { images: { alt: string }[] }).images[0]!.alt).toBe("A post · OneCamp blog")
  })

  it("keeps one card route per guide, post and entry", () => {
    for (const dir of ["docs/[slug]", "blog/[slug]", "changelog/[slug]"]) {
      const routes = readdirSync(join(APP, dir)).filter((f) => /^(opengraph|twitter)-image\./.test(f))
      expect(routes, dir).toEqual(["opengraph-image.tsx"])
    }
  })
})
