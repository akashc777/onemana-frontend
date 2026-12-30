import { readFileSync, readdirSync, statSync } from "node:fs"
import { join, relative, sep } from "node:path"

import { describe, expect, it } from "vitest"
import { LLMS_GUIDES, llmsText } from "@/lib/llms"
import { defaultPricing } from "@/lib/pricing"
import { site } from "@/lib/site"

/**
 * Every public page is in the sitemap.
 *
 * /free, the free install that the nav and every page's second button point
 * to, was missing from it while pages around it were listed. The routes are
 * read from app/ here, so the next page added cannot be missed the same way.
 * Pages made from data (posts, docs, /for, /alternatives, templates) are
 * listed by the sitemap from that data and are not checked here.
 */
const APP = join(process.cwd(), "app")
/** Signed-in or after-payment pages, kept out of search on purpose; the page
 *  that checks a record, for whoever was handed one; and the design showcase,
 *  which is a 404 in every production build. */
const PRIVATE = new Set(["admin", "account", "buy/success", "verify", "playful-dev"])

function pages(dir: string, out: string[] = []): string[] {
    for (const entry of readdirSync(dir)) {
        const p = join(dir, entry)
        if (statSync(p).isDirectory()) pages(p, out)
        else if (entry === "page.tsx") out.push(p)
    }
    return out
}

describe("the sitemap", () => {
    it("lists every public page that is not generated from data", () => {
        const sitemap = readFileSync(join(APP, "sitemap.ts"), "utf8")
        const routes = pages(APP)
            .map((p) => relative(APP, p).split(sep).slice(0, -1).join("/"))
            .filter((route) => route !== "" && !route.includes("[") && !PRIVATE.has(route))
        expect(routes, "no pages found: the walk is broken").toContain("free")
        expect(routes.filter((route) => !sitemap.includes(`"/${route}"`))).toEqual([])
        // Out of the list and out of search are one decision for /verify.
        expect(sitemap).not.toContain('"/verify"')
        expect(readFileSync(join(APP, "verify", "page.tsx"), "utf8")).toContain("robots: { index: false")

        // The page for AIs (/llms.txt) links only pages the sitemap lists, guides
        // that are published, and our own repositories; its prices are the live ones.
        const slugs = [...LLMS_GUIDES.run, ...LLMS_GUIDES.build].map(String)
        const text = llmsText({ ...defaultPricing, lifetime_inr: 12345 }, slugs.map((slug) => ({ slug, title: slug, seo_desc: "A line." })))
        const links = Array.from(text.matchAll(/\]\((\S+)\)/g), (m) => m[1])
        const known = (url: string) => {
            const path = url.startsWith(site.url) ? url.slice(site.url.length).split("?")[0] : null
            if (path === null) return url === site.demoStartUrl || site.githubRepos.some((r) => url === `https://github.com/${r}` || url.startsWith(`https://github.com/${r}/`))
            return path === "/sitemap.xml" || sitemap.includes(`"${path}"`) || slugs.includes(path.replace("/docs/", ""))
        }
        expect(links.length).toBeGreaterThan(20)
        expect(links.filter((url) => !known(url))).toEqual([])
        expect(slugs.filter((slug) => !links.includes(`${site.url}/docs/${slug}`))).toEqual([])
        expect(text).toContain("₹12,345 once")
        expect(text).not.toContain("24,999")
        expect(llmsText(defaultPricing, []), "a guide that isn't published is linked").not.toContain(`${site.url}/docs/`)
        expect(text, "a line is left empty or unfilled").not.toMatch(/undefined|null|\n\n\n/)
    })
})
