// @vitest-environment jsdom
import { act, type ComponentProps } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, prefetch: () => {} }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "",
}))
// The payment library reports itself ready, so a submit starts paying.
vi.mock("next/script", async () => {
  const { useEffect } = await import("react")
  return {
    default: function Script({ onReady }: { onReady?: () => void }) {
      useEffect(() => onReady?.(), [onReady])
      return null
    },
  }
})

import { BuyCheckout } from "@/app/buy/BuyCheckout"
import { defaultPricing } from "@/lib/pricing"

/**
 * THE PAY BUTTON'S LOCK RIDES WITH ITS WORDS, AND ITS HEIGHT HOLDS. Wrapped to
 * two lines on a phone, the button's words were centred in the room the lock
 * left, so the lock sat 53 px from "Pay", a stray mark. The lock is now part
 * of the words, beside "Pay" on the first line, and the words are centred as
 * one. While it is busy, "Processing…" sits over the label made invisible, so
 * a two-line button stays two lines tall and nothing under it jumps.
 */

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | undefined

beforeEach(() => {
  // Every request waits: the order being made keeps the button busy.
  vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => {})))
  // The payment library's global, there once its script has loaded.
  vi.stubGlobal("Razorpay", vi.fn())
})

afterEach(async () => {
  if (root) await act(async () => root?.unmount())
  root = undefined
  document.body.innerHTML = ""
  vi.unstubAllGlobals()
})

async function mount(props: Partial<ComponentProps<typeof BuyCheckout>> = {}) {
  const host = document.createElement("div")
  document.body.appendChild(host)
  root = createRoot(host)
  await act(async () =>
    root!.render(<BuyCheckout initialPlan="lifetime" initialBilling="monthly" initialPricing={defaultPricing} initialCountry="US" {...props} />),
  )
  return host
}

const pay = (host: HTMLElement) => host.querySelector('form.pay-form button[type="submit"]') as HTMLButtonElement

/** What the button says: its words without the invisible copy that holds its size. */
function said(b: HTMLElement): string {
  const copy = b.cloneNode(true) as HTMLElement
  copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove())
  return copy.textContent ?? ""
}

describe("the pay button's words", () => {
  it("the lock is part of the words, beside Pay, and the words are one centred block", async () => {
    const host = await mount()
    const button = pay(host)
    // One block inside the button, so the flex row centres the words as a whole.
    expect(button.children).toHaveLength(1)
    const words = button.children[0] as HTMLElement
    expect(words.tagName).toBe("SPAN")
    const lock = button.querySelector("svg")!
    expect(lock.parentElement).not.toBe(button)
    expect(lock.parentElement!.textContent).toMatch(/^Pay /)
    expect(lock.getAttribute("class")).toMatch(/\binline-block\b/)
  })

  it("busy, it says Processing… over its label made invisible, so its height holds", async () => {
    const host = await mount()
    const email = host.querySelector('input[type="email"]') as HTMLInputElement
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
    await act(async () => {
      set.call(email, "buyer@example.com")
      email.dispatchEvent(new Event("input", { bubbles: true }))
    })
    await act(async () => {
      ;(host.querySelector("form.pay-form") as HTMLFormElement).dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
    })
    const button = pay(host)
    expect(button.disabled).toBe(true)
    expect(said(button)).toBe("Processing…")
    const holder = button.querySelector('[aria-hidden="true"]') as HTMLElement
    expect(holder.className).toMatch(/\binvisible\b/)
    expect(holder.textContent).toMatch(/^Pay .* and get your key$/)

    // Cloud at a live price the store does not confirm: the button is off, as
    // the words over it say, and the window's sum is the one on the button.
    await act(async () => root?.unmount())
    document.body.innerHTML = ""
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 502 })))
    const cloud_live = { on: true, read_at: "2026-12-25T06:00:00Z", stale: false, from_paise: 2200000, sizes: [{ code: "s30", people_to: 30, price_paise: 2200000, region_name: "Canada" }] }
    const live = await mount({ initialPlan: "cloud", initialPricing: { ...defaultPricing, cloud_configured: true, cloud_live }, initialChoice: { people: 30, region: "any", period: "month" } })
    await act(async () => vi.waitFor(() => expect(live.textContent).toContain("The live price did not load. Nothing can be paid yet.")))
    expect(pay(live).disabled).toBe(true)
    expect(said(pay(live))).toMatch(/^Subscribe for ₹22,000/)
    expect(live.textContent).toContain("Razorpay shows the amount in rupees (₹22,000).")
  })
})
