// @vitest-environment jsdom
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { act, type ComponentType } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"

/**
 * A PAGE THAT FAILS SAYS SO CALMLY. With no app/error.tsx a page that threw
 * while drawing showed Next's bare "Application error: a client-side
 * exception has occurred", and with no app/global-error.tsx a failure in the
 * site's frame left a blank page. Both now draw in the site's look: one calm
 * sentence, Try again (which draws the page again) and a way home. Nothing of
 * the error itself (its message, its stack) is ever shown to a visitor.
 */

// next/font is compiled by Next; here each loader hands back its class name.
vi.mock("next/font/google", () => ({ Inter: () => ({ variable: "font-sans-var" }), JetBrains_Mono: () => ({ variable: "font-mono-var" }) }))
vi.mock("next/font/local", () => ({ default: () => ({ variable: "font-rupee-var" }) }))

type ErrorProps = { error: Error & { digest?: string }; reset: () => void }

const ROOT = process.cwd()
const SECRET = "db password=hunter2 at render (/srv/app/node_modules/secret.js:1:1)"
const boom = () => Object.assign(new Error(SECRET), { digest: "1234567890" })

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | undefined
afterEach(async () => {
  if (root) await act(async () => root?.unmount())
  root = undefined
  document.body.innerHTML = ""
})

async function page(file: "error" | "global-error"): Promise<ComponentType<ErrorProps>> {
  expect(existsSync(join(ROOT, `app/${file}.tsx`)), `app/${file}.tsx`).toBe(true)
  return (await import(/* @vite-ignore */ `@/app/${file}`)).default
}

describe.each(["error", "global-error"] as const)("app/%s.tsx", (file) => {
  it("is a client component, as Next requires of an error boundary", () => {
    const path = join(ROOT, `app/${file}.tsx`)
    expect(existsSync(path)).toBe(true)
    expect(readFileSync(path, "utf8")).toMatch(/^\s*["']use client["']/)
  })

  it("says one calm sentence, offers Try again and a way home, and shows nothing of the error", async () => {
    const Page = await page(file)
    const html = renderToStaticMarkup(<Page error={boom()} reset={() => {}} />)
    expect(html).toMatch(/<h1[^>]*>[^<]+<\/h1>/)
    expect(html).toMatch(/<button[^>]*type="button"[^>]*>[\s\S]*?Try again/)
    expect(html).toMatch(/<a[^>]*href="\/"/)
    expect(html).not.toContain("hunter2")
    expect(html).not.toContain("secret.js")
    expect(html).not.toContain("Application error")
    // The site's own surfaces and type, not a browser default page.
    expect(html).toContain("text-page")
    expect(html).toContain("ui-btn-primary")
  })

  it("Try again draws the page again", async () => {
    const Page = await page(file)
    const reset = vi.fn()
    const host = document.createElement("div")
    document.body.appendChild(host)
    root = createRoot(host)
    // The global page draws its own <html>, which React notes is not a div's
    // child; the button inside it is what is pressed here.
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {})
    await act(async () => root!.render(<Page error={boom()} reset={reset} />))
    quiet.mockRestore()
    const again = Array.from(host.querySelectorAll("button")).find((b) => /Try again/.test(b.textContent ?? ""))!
    await act(async () => again.click())
    expect(reset).toHaveBeenCalledTimes(1)
  })
})

it("the global page draws the whole document, in the reader's theme", async () => {
  const Page = await page("global-error")
  const html = renderToStaticMarkup(<Page error={boom()} reset={() => {}} />)
  expect(html).toMatch(/^<html[^>]*lang="en"/)
  expect(html).toContain("<body")
  // The site's fonts, as its frame sets them.
  expect(html).toMatch(/<html[^>]*class="font-sans-var font-mono-var font-rupee-var"/)
  // The theme script the site's frame runs, so a dark reader gets a dark page.
  expect(html).toContain("prefers-color-scheme: dark")
})

it("drawn in the browser, where an inline script does not run, the global page keeps the theme the reader had", async () => {
  const Page = await page("global-error")
  const root = document.documentElement
  try {
    root.classList.add("dark")
    const html = renderToStaticMarkup(<Page error={boom()} reset={() => {}} />)
    expect(html).toMatch(/^<html[^>]*class="font-sans-var font-mono-var font-rupee-var dark"/)
    expect(html).toMatch(/^<html[^>]*style="color-scheme:dark"/)
    root.classList.replace("dark", "light")
    expect(renderToStaticMarkup(<Page error={boom()} reset={() => {}} />)).toMatch(/^<html[^>]*class="[^"]*\blight"/)
  } finally {
    root.classList.remove("dark", "light")
  }
})
