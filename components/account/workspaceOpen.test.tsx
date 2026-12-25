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

describe("a live Cloud workspace's card", () => {
  it("opens the workspace from one primary button", async () => {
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

  it("still shows the address, as words", async () => {
    const host = await card()
    expect(host.textContent).toContain("camp.example.com")
    expect(host.textContent).toContain("Backed up nightly on your machine")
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
