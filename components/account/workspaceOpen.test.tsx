// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { PortalInstance } from "@/lib/portalApi"
import { defaultPricing } from "@/lib/pricing"

/**
 * A LIVE WORKSPACE OPENS FROM ONE BUTTON. A Cloud customer's card had no
 * button to open the workspace: its address was an underlined orange link,
 * one of four orange links on the card (the address, Download the copy, Use
 * my own domain, Upgrade to Business), with an orange Add storage button
 * beside them. The card now has one primary button, Open workspace, and the
 * rest are quiet: links in ink, the storage offer a secondary button.
 */

vi.mock("next/script", () => ({ default: () => null }))
// The backend's pricing: Business offered and sized (so the card's upgrade
// step is drawn) and extra storage on sale (so its offer is drawn too).
const PRICING = { ...defaultPricing, business_seats: 100, storage_addon_configured: true, storage_addon_gb: 50, storage_addon_paise: 49900, storage_addon_inr: 499 }
vi.mock("@/hooks/useDayPricing", async (actual) => ({
  ...(await actual<typeof import("@/hooks/useDayPricing")>()),
  livePricing: async () => PRICING,
}))

const live: PortalInstance = {
  id: "i1", address: "camp.example.com", state: "live", status: "Live", needs_name: false, region: "in", tier: "cloud",
  edition: "ai", has_ai: true, working: false, terminal: false, seats_used: 34, seats_included: 30, size: "team",
  backups_nightly: true, offsite_configured: true, offsite_backup_at: "2026-12-08T02:00:00Z", storage_addon_gb: 0, storage_addon_state: "",
}

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | undefined
beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ data: PRICING }), { status: 200 })))
})
afterEach(async () => {
  if (root) await act(async () => root?.unmount())
  root = undefined
  document.body.innerHTML = ""
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

async function card(inst: PortalInstance = live): Promise<HTMLElement> {
  const { WorkspaceSection } = await import("@/components/account/WorkspaceSection")
  const host = document.createElement("div")
  document.body.appendChild(host)
  root = createRoot(host)
  const team = { id: "s1", plan_code: "onecamp_cloud_monthly", status: "active", seats: 30, next_due_date: null, cancel_at_period_end: false, can_cancel: true, created_at: "", instance_id: "i1", switch_options: ["business"] }
  await act(async () => root!.render(<WorkspaceSection onReload={() => {}} onUpgrade={() => {}} subscriptions={[team]} initial={[inst]} />))
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0))
  })
  return host
}

/** Everything on the card drawn in the brand's orange: filled buttons and orange words. */
function orange(host: HTMLElement): Element[] {
  return Array.from(host.querySelectorAll("a, button")).filter((el) => {
    const cls = ` ${el.getAttribute("class") ?? ""} `
    return /\s(ui-btn-primary|btn-brand|link|text-brand-ink|go)\s/.test(cls)
  })
}

/** The store's answers to a request for a new first link: what the card says to
 *  each, as a status or an alert, and what its button reads once any wait the
 *  store names is over (null: no button). */
const LINK_ANSWERS: [status: number, code: string, wait: number, role: "status" | "alert", then: string | null][] = [
  [200, "", 300, "status", "Send another link"],
  [409, "not_running", 0, "status", null],
  [409, "signed_in", 0, "status", null],
  [429, "too_soon", 221, "alert", "Send me a new link"],
  [429, "", 0, "alert", "Send me a new link"],
  [503, "unreachable", 0, "alert", "Send me a new link"],
  [503, "no_link", 300, "alert", "Send me a new link"],
  [503, "not_sent", 300, "alert", "Send me a new link"],
  [500, "", 0, "alert", "Send me a new link"],
  // Nothing came back at all.
  [0, "", 0, "alert", "Send me a new link"],
]

/** The new link's own part of the card, and its button. */
const way = (host: HTMLElement) => host.querySelector("[data-new-link]")
const linkButton = (host: HTMLElement) => way(host)?.querySelector("button") ?? null

async function askForLink([status, code, wait, role, then]: (typeof LINK_ANSWERS)[number]) {
  const host = await card({ ...live, seats_used: 1 })
  // Under the way in, and quiet beside it.
  expect(way(host)!.previousElementSibling!.textContent).toMatch(/Open workspace/)
  expect(way(host)!.textContent).toBe("Not signed in yet, or has your link run out?Send me a new link")
  expect(orange(host)).toHaveLength(1)
  // A finger's height on a phone.
  expect(linkButton(host)!.className).toMatch(/\bmax-md:min-h-11\b/)

  const said = `The store's words for ${status} ${code}.`
  let answer = () => {}
  const asked = vi.fn((_url: string, _init: RequestInit) => new Promise<Response>((resolve, reject) => {
    answer = () => status
      ? resolve(new Response(JSON.stringify({ msg: said, data: code || wait ? { code, retry_after_seconds: wait || undefined } : undefined }), { status }))
      : reject(new TypeError("network down"))
  }))
  vi.stubGlobal("fetch", asked)
  vi.useFakeTimers()
  await act(async () => linkButton(host)!.click())
  expect(asked.mock.calls.map(([url]) => url)).toEqual([expect.stringMatching(/\/instance\/i1\/new-link$/)])
  // It says what it does for as long as the store takes.
  await act(async () => vi.advanceTimersByTime(59_000))
  expect(linkButton(host)!.textContent).toBe("Sending your link…")
  expect(linkButton(host)!.disabled).toBe(true)
  expect(linkButton(host)!.getAttribute("aria-busy")).toBe("true")

  await act(async () => answer())
  const row = `${status} ${code}`
  expect(way(host)!.querySelector(`[role="${role}"]`)?.textContent, row).toBe(
    status ? said : "We couldn't reach the store. Check your connection and try again.")
  expect(way(host)!.textContent, row).not.toMatch(/Not signed in yet/)
  // Only after a link has gone out: where to look, and what an earlier one still does.
  expect(/Look in your spam folder/.test(way(host)!.textContent!), row).toBe(status === 200)
  expect(/Your earlier link works until it runs out\./.test(way(host)!.textContent!), row).toBe(status === 200)
  // Its own wait, said while the button is shut. A refusal says it in the store's words.
  expect(way(host)!.textContent!.includes(` You can ask for another in ${wait / 60} minutes.`), row).toBe(status === 200)
  if (wait) {
    await act(async () => vi.advanceTimersByTime(wait * 1000 - 1))
    expect(linkButton(host)!.disabled, row).toBe(true)
    await act(async () => vi.advanceTimersByTime(1))
  }
  expect(linkButton(host)?.textContent ?? null, row).toBe(then)
  expect(linkButton(host)?.disabled ?? false, row).toBe(false)
  expect(linkButton(host)?.getAttribute("aria-busy") ?? null, row).toBeNull()
}

describe("a live Cloud workspace's card", () => {
  it("opens the workspace from one primary button, and mails a new first link from a quiet one under it", async () => {
    for (const row of LINK_ANSWERS) {
      await askForLink(row)
      await act(async () => root!.unmount())
      root = undefined
      document.body.innerHTML = ""
      vi.useRealTimers()
    }
    // Not where several people are in already, nor before it runs.
    for (const other of [{ seats_used: 2 }, { seats_used: undefined, state: "building", working: true }]) {
      expect(way(await card({ ...live, ...other })), JSON.stringify(other)).toBeNull()
      await act(async () => root!.unmount())
    }
    // Not counted yet: drawn.
    expect(way(await card({ ...live, seats_used: undefined }))).not.toBeNull()
    await act(async () => root!.unmount())

    const host = await card()
    const open = Array.from(host.querySelectorAll("a")).filter((a) => /Open workspace/.test(a.textContent ?? ""))
    expect(open).toHaveLength(1)
    expect(open[0]!.getAttribute("href")).toBe("https://camp.example.com")
    expect(open[0]!.getAttribute("target")).toBe("_blank")
    expect(open[0]!.getAttribute("class")).toMatch(/\bui-btn-primary\b/)
  })

  it("draws nothing else in orange: the other links and buttons are quiet", async () => {
    const host = await card()
    // The card still offers each of them ...
    for (const words of [/Download the copy/, /Use my own domain/, /Upgrade to Business/, /Add 50 GB/]) {
      expect(Array.from(host.querySelectorAll("a, button")).some((el) => words.test(el.textContent ?? "")), String(words)).toBe(true)
    }
    // ... and only Open is in the brand's orange.
    expect(orange(host).map((el) => el.textContent)).toEqual([expect.stringMatching(/Open workspace/)])
  })

  it("still shows the address, as words; until it is open, its steps have a page, which keeps the last answer when the store is away", async () => {
    const host = await card()
    expect(host.textContent).toContain("camp.example.com")
    expect(host.textContent).toContain("Backed up nightly on your machine")

    const token = "abcdefghijklmnopqrstuvwxyz234567"
    const follow = (h: HTMLElement) => h.querySelector('a[href^="/setup/"]')?.getAttribute("href") ?? null
    const building = { ...live, state: "provisioning", status: "Setting up", working: true }
    for (const [inst, href, why] of [
      [building, null, "an older store names no page"],
      [{ ...building, setup_token: token }, `/setup/${token}`, "one that waits"],
      [{ ...live, setup_token: token }, null, "one that is open opens by its own button"],
      [{ ...building, setup_token: "../admin" }, null, "what isn't a token leads nowhere"],
    ] as [PortalInstance, string | null, string][]) {
      await act(async () => root?.unmount())
      expect(follow(await card(inst)), why).toBe(href)
    }
    await act(async () => root?.unmount())
    document.body.innerHTML = ""

    // The page itself: what it asks, and what stays when nobody answers.
    vi.useFakeTimers()
    const { savePurchase } = await import("@/lib/purchaseHandoff")
    savePurchase({ email: "buyer@example.com", slug: "acme-labs", setup: token })
    const steps = ["Payment received", "Ordering your server", "Your server has arrived", "OneCamp is installed", "Checked and open"].map((name, i) => ({ name, state: ["done", "now"][i] ?? "todo" }))
    const store = vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify({ state: "waiting", steps, sentence: "You can close this page." })))
    vi.stubGlobal("fetch", store)
    const { SetupPage } = await import("@/components/setup/SetupPage")
    const open = async (t: string) => {
      const el = document.body.appendChild(document.createElement("div"))
      root = createRoot(el)
      await act(async () => root?.render(<SetupPage token={t} />))
      return el
    }
    const tab = await open(token)
    expect(tab.textContent).toContain("Step 2 of 5.")
    expect(tab.textContent, "the tab that paid").toContain("acme-labs.onemana.dev")
    expect(document.title).toBe("Step 2 of 5 · OneCamp")
    expect(store.mock.calls[0][0]).toMatch(new RegExp(`/onecamp/setup/${token}$`))
    expect(store.mock.calls[0][1]).toMatchObject({ cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer" })
    store.mockRejectedValue(new Error("offline"))
    await act(async () => void (await vi.advanceTimersByTimeAsync(15000)))
    expect(store).toHaveBeenCalledTimes(2)
    expect(tab.textContent, "the last answer stays").toContain("Step 2 of 5.")
    expect(tab.textContent).toContain("We couldn't check just now.")
    store.mockResolvedValue(new Response(JSON.stringify({ state: "open", steps: steps.map((s) => ({ ...s, state: "done" })), sentence: "Your workspace is open." })))
    await act(async () => void (await vi.advanceTimersByTimeAsync(45000)))
    expect(store, "a store that is away has a minute").toHaveBeenCalledTimes(2)
    await act(async () => void (await vi.advanceTimersByTimeAsync(15000)))
    expect(document.title).toBe("Ready · OneCamp")
    await act(async () => void (await vi.advanceTimersByTimeAsync(60000)))
    expect(store, "an open one asks no more").toHaveBeenCalledTimes(3)
    await act(async () => root?.unmount())
    const other = await open(token.replace("abc", "cba"))
    expect(other.textContent, "somebody else's page in the same tab").not.toContain("acme-labs")
    await act(async () => root?.unmount())
    store.mockClear()
    expect((await open("not-a-token")).textContent).toContain("This page isn't available")
    expect(store, "what can't be a token is never asked for").not.toHaveBeenCalled()
  })
})

it("offers another country only while the store says that is open, and says its answer in its words", async () => {
  const waiting: PortalInstance = { ...live, state: "awaiting_hardware", status: "Preparing", working: true, estimate: "A person is preparing your server. You don't need to do anything: we write to you when it is ready.", waiting: { region: { code: "ca", name: "Canada" } } }
  const early = (await card(waiting)).textContent
  expect(early).not.toContain("Where your server stands")
  // No server yet, so not a word about its backups.
  expect(early).not.toMatch(/backed up|off-site|copy/i)
  // That we write when it is ready is said once: by the store, or else by the card.
  expect(early).toContain("we write to you when it is ready")
  expect(early).not.toContain("We will email you when it is ready")
  await act(async () => root!.unmount())
  expect((await card({ ...waiting, estimate: "Usually ready within the hour." })).textContent).toContain("We will email you when it is ready")
  await act(async () => root!.unmount())

  // jsdom has neither; the site's select needs both to keep the active option in view.
  vi.stubGlobal("CSS", { escape: (id: string) => id.replace(/[^\w-]/g, (c) => `\\${c}`) })
  Element.prototype.scrollIntoView ??= () => {}
  const asked: unknown[] = []
  let answer = new Response(JSON.stringify({ msg: "Saved. We look for a server there now." }), { status: 200 })
  let open: PortalInstance = { ...waiting, country_open: true, regions: [{ code: "ca", name: "Canada" }, { code: "gb", name: "United Kingdom" }] }
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method !== "POST") return new Response(JSON.stringify({ data: [open] }), { status: 200 })
    asked.push([String(url).replace(/.*portal/, ""), init.body])
    return answer
  }))
  const host = await card(open)
  const box = () => host.querySelector<HTMLElement>("[role=combobox]")!
  const go = () => Array.from(host.querySelectorAll("button")).find((b) => b.textContent === "Look for a server there")!
  const choose = async (name: string) => {
    await act(async () => box().click())
    const option = Array.from(document.querySelectorAll<HTMLElement>("[role=option]")).find((o) => o.textContent === name)!
    await act(async () => option.click())
  }
  expect(box().textContent).toContain("Canada")
  expect(go().disabled).toBe(true)
  expect(host.textContent).not.toContain("We will email you when it is ready")

  await choose("United Kingdom")
  // Switched on it stands out in the dark too, and only then.
  expect([go().disabled, go().className.includes("dark:enabled:bg-line-3")]).toEqual([false, true])
  await act(async () => go().click())
  expect(asked).toEqual([["/instance/i1/country", JSON.stringify({ region: "gb" })]])
  expect(host.querySelector("form [role=status]")?.textContent).toBe("Saved. We look for a server there now.")
  const mail = () => host.querySelector('form a[href="mailto:support@onemana.dev"]')
  expect(mail()).toBeNull()

  // Settled meanwhile: the choice goes, the reason stays.
  open = waiting
  answer = new Response(JSON.stringify({ msg: "you can choose another country here only while a person is preparing your server" }), { status: 409 })
  await choose("Any country")
  await act(async () => go().click())
  expect(asked[1]).toEqual(["/instance/i1/country", JSON.stringify({ region: "any" })])
  expect(host.querySelector("form [role=alert]")?.textContent).toBe("You can choose another country here only while a person is preparing your server.")
  expect(mail()?.textContent).toBe("support@onemana.dev")
  expect(host.querySelector("[role=combobox]")).toBeNull()
})
