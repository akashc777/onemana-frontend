// @vitest-environment jsdom
import { act } from "react"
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
import type { CloudStock } from "@/lib/cloudStock"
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

async function mount(cloud_stock?: CloudStock, money_back_days?: number) {
  const host = document.createElement("div")
  document.body.appendChild(host)
  root = createRoot(host)
  await act(async () =>
    root!.render(<BuyCheckout initialPlan={cloud_stock ? "cloud" : "lifetime"} initialBilling="monthly" initialPricing={{ ...defaultPricing, cloud_configured: true, cloud_stock, money_back_days }} initialCountry="US" />),
  )
  return host
}

const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
const type = (input: HTMLInputElement, value: string) =>
  act(async () => {
    setValue.call(input, value)
    input.dispatchEvent(new Event("input", { bubbles: true }))
  })
const submit = (host: HTMLElement) =>
  act(async () => {
    ;(host.querySelector("form.pay-form") as HTMLFormElement).dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
  })
const asked = (path: string) => vi.mocked(fetch).mock.calls.filter(([url]) => String(url).endsWith(path)).length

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
    await type(email, "buyer@example.com")
    await submit(host)
    const button = pay(host)
    expect(button.disabled).toBe(true)
    expect(said(button)).toBe("Processing…")
    const holder = button.querySelector('[aria-hidden="true"]') as HTMLElement
    expect(holder.className).toMatch(/\binvisible\b/)
    expect(holder.textContent).toMatch(/^Pay .* and get your key$/)

    // Cloud: no order is asked for while no server can be had, whatever the state is called.
    const fill = async (page: HTMLElement) => {
      await type(page.querySelector("#workspace-address") as HTMLInputElement, "acme")
      await type(page.querySelector("#buy-email") as HTMLInputElement, "buyer@example.com")
      await submit(page)
    }
    for (const [state, words] of [["none", "No server available right now"], ["paused", "Not taking new Cloud orders now"], ["available", "No server available right now"]]) {
      await act(async () => root!.unmount())
      const page = await mount({ team: { state: state!, can_buy: false } })
      await fill(page)
      expect(pay(page).disabled, state).toBe(true)
      expect(said(pay(page)), state).toBe(words)
      expect(page.querySelector(`#${pay(page).getAttribute("aria-describedby")}`)!.textContent, state).toContain("we don't take your money.")
      // The way on stands right under the news, once, before the form.
      const own = [...page.querySelectorAll("a")].filter((a) => a.textContent!.startsWith("Install it on your own server"))
      expect(own, state).toHaveLength(1)
      expect(page.querySelector("#cloud-stock")!.nextElementSibling!.contains(own[0]!), state).toBe(true)
      expect(own[0]!.compareDocumentPosition(page.querySelector("form")!) & Node.DOCUMENT_POSITION_FOLLOWING, state).toBeTruthy()
      expect(asked("/onecamp/checkout/cloud"), state).toBe(0)
    }

    // The store says no as the order is made: its words, the button shut, no payment window.
    await act(async () => root!.unmount())
    const page = await mount({ team: { state: "available", can_buy: true } })
    let answer = (_: Response) => {}
    vi.mocked(fetch).mockImplementation((url) => new Promise((done) => { if (String(url).endsWith("/onecamp/checkout/cloud")) answer = done }))
    await fill(page)
    expect(said(pay(page))).toBe("Checking for a server…")
    const msg = "No server of this size is available right now, so we don't take your money."
    await act(async () => answer(new Response(JSON.stringify({ msg, status: "failed", stock: { state: "none", can_buy: false } }), { status: 409 })))
    expect(window.Razorpay).not.toHaveBeenCalled()
    expect(page.querySelector('[role="alert"]')!.textContent).toBe(msg)
    expect(pay(page).disabled).toBe(true)
    expect(said(pay(page))).toBe("No server available right now")

    // The money goes back when no server comes: said under the server's line and by the button, only while the store promises it.
    const promise = "If we can't give you a working server within 7 days of your payment, we send all of it back."
    const words = async (can_buy: boolean, days?: number) => {
      await act(async () => root!.unmount())
      return (await mount({ team: { state: can_buy ? "available" : "none", can_buy } }, days)).textContent!
    }
    const on = await words(true, 7)
    expect(on.split(promise)).toHaveLength(3)
    expect(on).toContain(`${promise} You don't have to ask. Otherwise payments are final.`)
    expect(on).toContain(`${promise} Otherwise payments are final; we do not offer refunds.`)
    expect(on).not.toContain("Payments are final")
    // None to be had: nothing can be paid, so only the sentence by the button keeps it.
    expect((await words(false, 7)).split(promise)).toHaveLength(2)
    for (const days of [undefined, 0]) {
      const off = await words(true, days)
      expect(off).not.toMatch(/send all of it back|otherwise payments/i)
      expect(off.split("Payments are final")).toHaveLength(3)
    }
  })
})
