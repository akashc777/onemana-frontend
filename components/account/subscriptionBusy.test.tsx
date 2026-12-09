// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { PortalOverview, PortalSubscription } from "@/lib/portalApi"

/**
 * EACH ACTION SAYS ITS OWN STATE. One busy flag a subscription drove every
 * button on it, so while a customer paid for a switch to yearly in the
 * payment window, the Cancel button beside it read "Cancelling…". Only the
 * pressed button says it is working now; the others on that subscription
 * wait (disabled) with their own words.
 */

vi.mock("next/script", () => ({ default: () => null }))

const checkout = vi.hoisted(() => ({ on: null as null | { paid: () => void; closed: () => void; failed: (m: string) => void } }))
vi.mock("@/lib/razorpayCheckout", async (actual) => ({
  ...(await actual<typeof import("@/lib/razorpayCheckout")>()),
  openSubscriptionCheckout: (_c: unknown, _d: string, on: typeof checkout.on) => {
    checkout.on = on
  },
}))

const api = vi.hoisted(() => ({ cancel: null as null | (() => void) }))
vi.mock("@/lib/portalApi", async (actual) => ({
  ...(await actual<typeof import("@/lib/portalApi")>()),
  portalApi: {
    changePlan: async () => ({ detail: "Confirm the new plan in the payment window.", checkout: { subscription_id: "sub_x", razorpay_key_id: "k", name: "", email: "" } }),
    cancelSubscription: () => new Promise<void>((resolve) => { api.cancel = resolve }),
    subscriptions: async () => [SUB],
    instances: async () => [],
  },
}))

const SUB: PortalSubscription = {
  id: "s1", plan_code: "onecamp_cloud_monthly", label: "Team, monthly", switch_options: ["yearly"], status: "active", seats: 30,
  next_due_date: "2026-12-20T00:00:00Z", cancel_at_period_end: false, can_cancel: true, can_change_card: true, created_at: "2026-10-20T00:00:00Z",
}
const overview: PortalOverview = {
  customer: { id: "c", email: "meera@example.com", name: "Meera Iyer", gstin: "", phone: "", address_line: "", city: "", state: "", state_code: "", country: "India", created_at: "2026-07-14T09:12:00Z" },
  licenses: [], order_count: 1, invoice_count: 1, subscriptions: [SUB],
}

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | undefined
beforeEach(() => {
  checkout.on = null
  api.cancel = null
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 503 })))
  window.history.replaceState(null, "", "/account?tab=subscription")
})
afterEach(async () => {
  if (root) await act(async () => root?.unmount())
  root = undefined
  document.body.innerHTML = ""
  vi.unstubAllGlobals()
})

async function mount() {
  const { AccountDashboard } = await import("@/components/account/AccountDashboard")
  const host = document.createElement("div")
  document.body.appendChild(host)
  root = createRoot(host)
  await act(async () => root!.render(<AccountDashboard overview={overview} instances={[]} onLogout={() => {}} onReload={() => {}} />))
  return host
}

const buttons = (host: HTMLElement) => Array.from(host.querySelectorAll("button"))
const byText = (host: HTMLElement, re: RegExp) => buttons(host).find((b) => re.test(b.textContent ?? ""))!

async function press(b: HTMLButtonElement) {
  await act(async () => {
    b.click()
    await Promise.resolve()
  })
}

/** Answers the confirm sheet with its acting button. */
async function confirmYes(yes: RegExp) {
  const sheet = document.querySelector('[role="alertdialog"]') as HTMLElement
  const go = Array.from(sheet.querySelectorAll("button")).find((b) => yes.test(b.textContent ?? ""))!
  await act(async () => {
    go.click()
    await new Promise((r) => setTimeout(r, 0))
  })
}

describe("a subscription's buttons while one action runs", () => {
  it("paying for a switch never relabels Cancel as Cancelling", async () => {
    const host = await mount()
    await press(byText(host, /Switch to/))
    await confirmYes(/Go ahead|Schedule it/)
    expect(checkout.on).not.toBeNull()
    // The payment window is open: the switch is working, Cancel is not.
    const cancel = byText(host, /Cancel/)
    expect(cancel.textContent).toBe("Cancel subscription")
    expect(cancel.disabled).toBe(true)
    expect(byText(host, /Use a different card/).textContent).toBe("Use a different card")
    expect(buttons(host).filter((b) => /Working|Cancelling/.test(b.textContent ?? "")).map((b) => b.textContent)).toEqual(["Working…"])
    // Closing the window puts every button back.
    await act(async () => checkout.on!.closed())
    expect(byText(host, /Switch to/).disabled).toBe(false)
    expect(byText(host, /Cancel subscription/).disabled).toBe(false)
  })

  it("cancelling relabels only Cancel", async () => {
    const host = await mount()
    await press(byText(host, /Cancel subscription/))
    await confirmYes(/^Cancel subscription$/)
    expect(byText(host, /Cancelling…/)).toBeDefined()
    expect(buttons(host).some((b) => /^Switch to /.test(b.textContent ?? ""))).toBe(true)
    expect(buttons(host).filter((b) => /Working/.test(b.textContent ?? ""))).toHaveLength(0)
    await act(async () => {
      api.cancel!()
      await new Promise((r) => setTimeout(r, 0))
    })
    expect(buttons(host).filter((b) => /Cancelling/.test(b.textContent ?? ""))).toHaveLength(0)
  })
})
