// @vitest-environment jsdom
import { act, type ComponentProps } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const went = vi.hoisted((): string[] => [])
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: (to: string) => void went.push(to), replace: () => {}, prefetch: () => {} }),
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

/** The checkout on Cloud at its fixed prices, with the store's answer about servers. */
const stocked = (cloud_stock: CloudStock) => mount({ initialPlan: "cloud", initialPricing: { ...defaultPricing, cloud_configured: true, cloud_stock } })

async function mount(props: Partial<ComponentProps<typeof BuyCheckout>> = {}) {
  const host = document.createElement("div")
  document.body.appendChild(host)
  root = createRoot(host)
  await act(async () =>
    root!.render(<BuyCheckout initialPlan="lifetime" initialBilling="monthly" initialPricing={defaultPricing} initialCountry="US" {...props} />),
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
      const page = await stocked({ team: { state: state!, can_buy: false } })
      await fill(page)
      expect(pay(page).disabled, state).toBe(true)
      expect(said(pay(page)), state).toBe(words)
      expect(page.querySelector(`#${pay(page).getAttribute("aria-describedby")}`)!.textContent, state).toContain(state === "paused" ? "at the moment. We don't take your money until we do." : "so we don't take your money.")
      // The way on stands right under the news, once, before the form.
      const own = [...page.querySelectorAll("a")].filter((a) => a.textContent!.startsWith("Install it on your own server"))
      expect(own, state).toHaveLength(1)
      expect(page.querySelector("#cloud-stock")!.nextElementSibling!.contains(own[0]!), state).toBe(true)
      expect(own[0]!.compareDocumentPosition(page.querySelector("form")!) & Node.DOCUMENT_POSITION_FOLLOWING, state).toBeTruthy()
      expect(asked("/onecamp/checkout/cloud"), state).toBe(0)
    }

    // The store says no as the order is made: its words, the button shut, no payment window.
    await act(async () => root!.unmount())
    const page = await stocked({ team: { state: "available", can_buy: true } })
    expect(page.querySelector(".pay-bar")!.className).toMatch(/\bshadow-e3\b/)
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
    // The way on stands beside the refusal too, where the buyer is reading; the bar round the shut button is no card.
    expect([...page.querySelectorAll("form a")].filter((a) => a.textContent!.startsWith("Install it on your own server"))).toHaveLength(1)
    expect(page.querySelector(".pay-bar")!.className).not.toMatch(/\bshadow-e3\b/)

    // Payments are final: said on the plan's card and by the button, with or without a server, and with no condition.
    const final = (words: string) => {
      expect(words.split("Payments are final")).toHaveLength(3)
      expect(words.split("Payments are final; we do not offer refunds.")).toHaveLength(2)
      expect(words).not.toMatch(/payments are final,|otherwise payments|exception|money back/i)
    }
    for (const can_buy of [true, false]) {
      await act(async () => root!.unmount())
      final((await stocked({ team: { state: can_buy ? "available" : "none", can_buy } })).textContent!)
    }

    // Cloud at a live price the store does not confirm: the button is off, as
    // the words over it say, and no sum is named that can't be paid.
    await act(async () => root?.unmount())
    document.body.innerHTML = ""
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 502 })))
    const cloud_live = { on: true, read_at: "2026-12-25T06:00:00Z", stale: false, from_paise: 2200000, sizes: [{ code: "s30", people_to: 30, price_paise: 2200000, region_name: "Canada" }] }
    const live = await mount({ initialPlan: "cloud", initialPricing: { ...defaultPricing, cloud_configured: true, cloud_live }, initialChoice: { people: 30, region: "any", period: "month" } })
    final(live.textContent!)
    await act(async () => vi.waitFor(() => expect(live.textContent).toContain("The live price did not load. Nothing can be paid yet.")))
    expect(pay(live).disabled).toBe(true)
    // While nothing can be paid, neither the button nor the note names a sum.
    expect(said(pay(live))).toBe("Subscribe")
    expect(live.textContent).toContain("Razorpay shows the amount in rupees. Your bank")
    expect(live.querySelector(".pay-bar")!.className).not.toMatch(/\bsticky\b/)

    // No price at all: a button nobody can press doesn't follow a phone's
    // reader over the fields.
    await act(async () => root?.unmount())
    document.body.innerHTML = ""
    const none = await mount({ initialPlan: "cloud", initialPricing: { ...defaultPricing, cloud_configured: true, cloud_live: { ...cloud_live, from_paise: 0, sizes: [] } }, initialChoice: { people: 30, region: "any", period: "month" } })
    expect(pay(none).disabled).toBe(true)
    final(none.textContent!)
    expect(said(pay(none))).toBe("Subscribe")
    expect(none.querySelector(".pay-bar")!.className).not.toMatch(/\bsticky\b/)

    // The held price ran out while the form was filled in, so paying asks for
    // it again. A new sum is shown first and nothing is sent until it is
    // accepted; the same sum is paid at once. Either way with the new quote.
    // `unknown`: the price is still held, but the store does not know its id
    // and answers without a new quote. The page asks for one itself and says so.
    const priced = (paise: number) => ({
      live: true, people: 30, period: "month", size: { code: "s30", people_to: 30, memory_gb: 32, cores: 4, disk_gb: 240, disk: "nvme" },
      region: { code: "any", name: "Any country" }, server_region: { code: "ca", name: "Canada" }, regions: [{ code: "ca", name: "Canada", price_paise: paise }],
      price_paise: paise, price_with_gst_paise: Math.round(paise * 1.18), months: 1, per_person_paise: Math.round(paise / 30), read_at: cloud_live.read_at, stale: false, reason: "",
    })
    const enter = async (host: HTMLElement, selector: string, text: string) =>
      act(async () => {
        const field = host.querySelector(selector) as HTMLInputElement
        setValue.call(field, text)
        field.dispatchEvent(new Event("input", { bubbles: true }))
        field.dispatchEvent(new Event("focusin", { bubbles: true }))
      })
    const send = (host: HTMLElement) =>
      act(async () => {
        ;(host.querySelector("form.pay-form") as HTMLFormElement).dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
      })
    // The store finds no server as the order is made. From then on nothing on
    // the page promises the old price or a server: the price is read again,
    // once, with the button busy, and then the page shows what is true.
    const promised = /held for you until|hold the price|Your server stands|available in Canada/
    const nobody = "No server of this size is available right now, so we don't take your money. We check every few minutes."
    for (const then of ["none", "again", "unread"] as const) {
      await act(async () => root?.unmount())
      document.body.innerHTML = ""
      sessionStorage.clear()
      const paid: (string | undefined)[] = []
      let quotes = 0
      let reread = (_: Response) => {}
      const say = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
      const quoted = (paise: number, id: string) => say({ ...priced(paise), quote_id: id, held_until: new Date(Date.now() + 1800000).toISOString() })
      vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
        const to = String(url)
        if (to.endsWith("/checkout/cloud")) {
          paid.push(JSON.parse(String(init?.body)).quote_id)
          return say({ msg: nobody, status: "failed", reason: "stock", stock: { state: "none", can_buy: false } }, 409)
        }
        if (to.includes("/slug-available")) return say({ data: { slug: "acme", available: true, checked: true } })
        if (to.endsWith("/onecamp/pricing")) return say({ data: { cloud_configured: true, cloud_live } })
        if (to.includes("/cloud/price")) return say(priced(2200000))
        if (to.endsWith("/cloud/quote")) return ++quotes === 1 ? quoted(2200000, "q1") : new Promise<Response>((done) => { reread = done })
        return new Promise<Response>(() => {})
      }))
      const buying = await mount({ initialPlan: "cloud", initialPricing: { ...defaultPricing, cloud_configured: true, cloud_live }, initialChoice: { people: 30, region: "any", period: "month" } })
      await enter(buying, "#workspace-address", "acme")
      await enter(buying, "#buy-email", "buyer@example.com")
      await act(async () => vi.waitFor(() => expect(buying.textContent).toMatch(/held for you until .*Your server stands in Canada/)))
      // How long the price holds is said where the price is, before the form.
      expect(buying.textContent!.split("We hold the price for 30 minutes once you begin the form.")).toHaveLength(2)
      await send(buying)
      await act(async () => vi.waitFor(() => expect(buying.textContent).toContain(nobody)))
      expect(buying.textContent, then).not.toMatch(promised)
      expect(pay(buying).disabled).toBe(true)
      expect(said(pay(buying))).toBe("Processing…")
      expect(buying.textContent).toContain("We are reading the price again.")
      await act(async () => vi.waitFor(() => expect(quotes).toBe(2)))
      // A reload must not take up the price that was refused.
      expect(sessionStorage.getItem("cloud-quote")).toBeNull()
      const none = { ...priced(0), price_paise: null, price_with_gst_paise: null, per_person_paise: null, server_region: null, regions: [{ code: "ca", name: "Canada", price_paise: null }], reason: "out_of_stock" }
      await act(async () => reread(then === "none" ? say(none, 409) : then === "again" ? quoted(2500000, "q2") : say({}, 502)))
      // The store's words stay until the buyer does something, and so does what was typed.
      await act(async () => vi.waitFor(() => expect(said(pay(buying))).not.toBe("Processing…")))
      // Once there is a server again they are over: the box goes, and the note says what happened.
      expect(buying.textContent!.split(nobody), then).toHaveLength(then === "again" ? 1 : 2)
      expect((buying.querySelector("#workspace-address") as HTMLInputElement).value).toBe("acme")
      expect((buying.querySelector("#buy-email") as HTMLInputElement).value).toBe("buyer@example.com")
      if (then === "again") {
        expect(buying.textContent).toMatch(/There was no server a moment ago\. We asked again, and there is one now\. This price is held for you until .*Your server stands in Canada/)
        expect(pay(buying).disabled).toBe(false)
        expect(said(pay(buying))).toMatch(/^Subscribe for ₹25,000/)
        await enter(buying, "#buy-email", "other@example.com")
        expect(buying.textContent).not.toMatch(/a moment ago|available right now/)
        await send(buying)
        await act(async () => vi.waitFor(() => expect(paid).toEqual(["q1", "q2"])))
        continue
      }
      expect(buying.textContent, then).not.toMatch(promised)
      expect(pay(buying).disabled).toBe(true)
      expect(said(pay(buying))).toBe("Subscribe")
      expect(pay(buying).className).toMatch(/!bg-muted/)
      // From the refusal to the waiting list, which starts from the address the buyer gave.
      const toList = buying.querySelector('form a[href="#cloud-wait"]')
      expect(!!toList, then).toBe(then === "none")
      if (then === "none") {
        expect((document.getElementById("cloud-wait")!.querySelector('input[type="email"]') as HTMLInputElement).value).toBe("buyer@example.com")
        expect(buying.textContent).toContain("Tell me when there is one")
        expect(buying.textContent).toContain("buy the licence")
      } else expect(buying.textContent).toContain("The live price did not load. Nothing can be paid yet.")
      expect(paid).toEqual(["q1"])
      expect(quotes).toBe(2)
    }

    // `fixed`: the store went back to fixed prices while the page was open.
    for (const [now, unknown, fixed] of [[2500000, false, false], [2200000, false, false], [2500000, true, false], [2200000, true, false], [0, true, false], [0, true, true]] as const) {
      await act(async () => root?.unmount())
      document.body.innerHTML = ""
      sessionStorage.clear()
      const paid: { quote_id?: string }[] = []
      let quotes = 0
      const json = (body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status: 200 }))
      vi.stubGlobal("fetch", vi.fn((url: string, init?: RequestInit) => {
        const to = String(url)
        if (to.endsWith("/checkout/cloud")) {
          paid.push(JSON.parse(String(init?.body)))
          if (unknown && paid.length === 1) return Promise.resolve(new Response(JSON.stringify({ msg: "We can't find that price.", status: "failed", reason: "quote_expired", quote: null }), { status: 409 }))
        }
        if (to.includes("/slug-available")) return json({ data: { slug: "acme", available: true, checked: true } })
        if (to.endsWith("/onecamp/pricing")) return json({ data: { cloud_configured: true, cloud_live: { ...cloud_live, on: !fixed } } })
        if (to.includes("/cloud/price")) return json(priced(2200000))
        if (to.endsWith("/cloud/quote")) {
          quotes++
          if (quotes === 2 && !now) return Promise.resolve(new Response("{}", { status: 502 }))
          return json({ ...priced(quotes === 1 ? 2200000 : now || 2200000), quote_id: `q${quotes}`, held_until: new Date(Date.now() + (quotes === 1 && !unknown ? -1000 : 1800000)).toISOString() })
        }
        return new Promise<Response>(() => {})
      }))
      const buying = await mount({ initialPlan: "cloud", initialPricing: { ...defaultPricing, cloud_configured: true, cloud_live }, initialChoice: { people: 30, region: "any", period: "month" } })
      await enter(buying, "#workspace-address", "acme")
      await enter(buying, 'input[type="email"]', "buyer@example.com")
      await act(async () => vi.waitFor(() => expect(buying.textContent).toContain(unknown ? "This price is held for you until" : "The time for this price ran out.")))
      // On a phone the bar follows while there is something to press, and stays
      // under a note that has to be read first, which a press brings into view.
      const bar = () => buying.querySelector(".pay-bar")!.className
      const shown = vi.fn()
      Element.prototype.scrollIntoView = shown
      expect(bar()).toMatch(/\bsticky bottom-3\b/)
      await send(buying)
      const refused = unknown ? ["q1"] : []
      if (fixed) {
        // It sells at the fixed price in the same form at once, and says so:
        // nothing typed is lost, and no other quote is asked for or sent.
        await act(async () => vi.waitFor(() => expect(buying.textContent).toContain("Cloud's prices have changed since you opened this page.")))
        expect(buying.textContent).not.toContain("The live price did not load.")
        await act(async () => vi.waitFor(() => expect(pay(buying).disabled).toBe(false)))
        expect(said(pay(buying))).toMatch(/^Subscribe for ₹9,999/)
        await send(buying)
        await act(async () => vi.waitFor(() => expect(paid).toHaveLength(2)))
        expect(paid[1]).toMatchObject({ slug: "acme", email: "buyer@example.com" })
        expect(paid[1]).not.toHaveProperty("quote_id")
        expect(quotes).toBe(1)
        continue
      }
      if (!now) {
        // No new price either: the page says so, the button names no sum, and
        // "Try again" brings the button back.
        await act(async () => vi.waitFor(() => expect(buying.textContent).toContain("The live price did not load. Nothing can be paid yet.")))
        expect(pay(buying).disabled).toBe(true)
        expect(said(pay(buying))).toBe("Subscribe")
        expect(bar()).not.toMatch(/\bsticky\b/)
        expect(shown).toHaveBeenCalledTimes(1)
        await act(async () => [...buying.querySelectorAll("button")].find((b) => b.textContent === "Try again")!.click())
        await act(async () => vi.waitFor(() => expect(pay(buying).disabled).toBe(false)))
        expect(said(pay(buying))).toMatch(/^Subscribe for ₹22,000/)
        await send(buying)
        await act(async () => vi.waitFor(() => expect(paid.map((p) => p.quote_id)).toEqual(["q1", "q3"])))
        continue
      }
      if (unknown) await act(async () => vi.waitFor(() => expect(buying.textContent).toContain("The price you saw was no longer held, so we asked for it again.")))
      if (now !== 2200000) {
        await act(async () => vi.waitFor(() => expect(buying.textContent).toContain("The price is now")))
        expect(buying.textContent).toMatch(/₹25,000.*It was .*₹22,000.*Nothing has been charged/)
        expect(pay(buying).disabled).toBe(true)
        // The old sum is gone from the button and the note; Accept is the brand's own button.
        expect(said(pay(buying))).toBe("Subscribe")
        expect(buying.textContent).toContain("Razorpay shows the amount in rupees. Your bank")
        expect(bar()).not.toMatch(/\bsticky\b/)
        expect(shown).toHaveBeenCalledTimes(1)
        expect(paid.map((p) => p.quote_id)).toEqual(refused)
        const accept = [...buying.querySelectorAll("button")].find((b) => b.textContent?.startsWith("Accept"))!
        expect(accept.className).toContain("ui-btn-primary")
        await act(async () => accept.click())
        expect(said(pay(buying))).toMatch(/^Subscribe for ₹25,000/)
        expect(paid.map((p) => p.quote_id)).toEqual(refused)
        await send(buying)
      }
      await act(async () => vi.waitFor(() => expect(paid.map((p) => p.quote_id)).toEqual([...refused, "q2"])))
      expect(quotes).toBe(2)
    }

    // Declined once, then paid in the same window: nothing may offer a second
    // payment while the store is asked, however long it takes.
    type Window = { handler: (r: object) => void; modal: { ondismiss: () => void } }
    const on: Record<string, (r: object) => void> = {}
    const opened: Window[] = []
    vi.stubGlobal("Razorpay", vi.fn(function (options: Window) {
      opened.push(options)
      return { open: () => {}, on: (name: string, cb: (r: object) => void) => void (on[name] = cb) }
    }))
    await act(async () => root?.unmount())
    const paying = await mount()
    await type(paying.querySelector('input[type="email"]') as HTMLInputElement, "buyer@example.com")
    vi.mocked(fetch).mockImplementation((url) =>
      String(url).endsWith("/onecamp/checkout/order") ? Promise.resolve(new Response(JSON.stringify({ data: { amount: 1, currency: "INR" } }))) : new Promise(() => {}))
    await submit(paying)
    await act(async () => on["payment.failed"]({ error: { reason: "payment_failed" } }))
    expect(paying.querySelector('[role="alert"]')).not.toBeNull()
    expect(paying.textContent).not.toContain("Processing…")
    vi.useFakeTimers()
    try {
      await act(async () => void opened[0].handler({ razorpay_order_id: "o" }))
      await act(async () => opened[0].modal.ondismiss())
      expect(paying.textContent).toContain("Processing…")
      expect(paying.querySelector('[role="alert"]')).toBeNull()
      await submit(paying)
      expect(opened).toHaveLength(1)
      expect(went).toEqual([])
      await act(async () => vi.advanceTimersByTimeAsync(20_000))
      expect(went).toEqual(["/buy/success?pending=1"])
      expect(paying.textContent).toContain("Processing…")
    } finally {
      vi.useRealTimers()
    }
  })
})
