// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import type { BlogPost } from "@/lib/blog"

/**
 * A TOPIC SHOWS ONLY ITS MONTHS. Choosing a topic on /blog hid the other
 * topics' posts but kept every month's heading, so "Security" showed
 * "October 2026", "September 2026" and so on with nothing under them. A month
 * with no post in the chosen topic is now hidden with its posts. The filter
 * stays CSS (the whole list is in the page for crawlers and readers without
 * script), so this reads what the browser draws from the page's own rules.
 */

const post = (id: string, published: string, tags: string[]): BlogPost => ({
  id, slug: id, title: `Post ${id}`, excerpt: "", cover_image: "", content: "", author: "",
  tags, status: "published", seo_title: "", seo_desc: "", published_at: published, created_at: published, updated_at: published,
})

// Newest first, as the API returns them. The first is the lead post and the
// next six are tiles; the months are the older notes under them.
const POSTS = [
  post("featured", "2026-12-20T10:00:00Z", ["chat"]),
  ...[1, 2, 3, 4, 5, 6].map((d) => post(`tile-${d}`, `2026-12-1${d}T10:00:00Z`, ["chat"])),
  post("nov-chat", "2026-11-10T10:00:00Z", ["chat"]),
  post("nov-security", "2026-11-05T10:00:00Z", ["security"]),
  post("oct-chat", "2026-10-20T10:00:00Z", ["chat"]),
  post("oct-chat-2", "2026-10-02T10:00:00Z", ["calls"]),
  post("sep-tables", "2026-09-12T10:00:00Z", ["tables"]),
]

vi.mock("@/lib/blog", async (actual) => ({
  ...(await actual<typeof import("@/lib/blog")>()),
  listPublishedPosts: async () => POSTS,
}))

async function page(): Promise<HTMLElement> {
  const { default: BlogIndexPage } = await import("@/app/blog/page")
  document.body.innerHTML = renderToStaticMarkup(await BlogIndexPage())
  // The page's <style> rules, applied as a browser would.
  for (const style of Array.from(document.body.querySelectorAll("style"))) document.head.appendChild(style)
  return document.getElementById("posts")!
}

const shown = (el: Element) => getComputedStyle(el).display !== "none"

/** The month headings a reader sees with `topic` chosen ("" for All). */
async function months(topic: string): Promise<string[]> {
  const list = await page()
  if (topic) list.setAttribute("data-topic-filter", topic)
  return Array.from(list.querySelectorAll("section"))
    .filter(shown)
    .map((s) => s.querySelector("h3")?.textContent ?? "")
}

describe("the blog's topic filter", () => {
  it("All shows every month", async () => {
    expect(await months("")).toEqual(["November 2026", "October 2026", "September 2026"])
  })

  it("a topic shows only the months that have a post in it", async () => {
    expect(await months("security")).toEqual(["November 2026"])
    expect(await months("chat")).toEqual(["November 2026", "October 2026"])
    expect(await months("tables")).toEqual(["September 2026"])
  })

  it("a shown month still hides the other topics' posts", async () => {
    const list = await page()
    list.setAttribute("data-topic-filter", "security")
    const visible = Array.from(list.querySelectorAll("li[data-topic]")).filter(shown)
    expect(visible.map((li) => li.getAttribute("data-topic"))).toEqual(["security"])
  })
})
