// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { NoServerError, QuoteExpired } from "@/lib/api"
import type { CloudQuote } from "@/lib/cloudPrice"
import type { PortalOverview, PortalSubscription } from "@/lib/portalApi"
import { defaultPricing } from "@/lib/pricing"

/**
 * EACH ACTION SAYS ITS OWN STATE. One busy flag a subscription drove every
 * button on it, so while a customer paid for a switch to yearly in the
 * payment window, the Cancel button beside it read "Cancelling…". Only the
 * pressed button says it is working now; the others wait (disabled) with
 * their own words.
 *
 * ONE MONEY ACTION AT A TIME. With two subscriptions, a press on the second
 * one while the first one's new card was being asked for started a second
 * money action, and whichever ended first freed the other's buttons mid-way.
 * While any action runs, every money button on the page waits, and a failed
 * or closed payment window puts them all back.
 *
 * THE RUNNING BUTTON STAYS PUT. It keeps its full strength (its neighbours
 * fade) and its width: its own words stay under the busy word, invisible, so
 * nothing slides under the pointer that pressed it.
 */

vi.mock("next/script", () => ({ default: () => null }))

const checkout = vi.hoisted(() => ({ on: null as null | { paid: () => void; closed: () => void; failed: (m: string) => void } }))
vi.mock("@/lib/razorpayCheckout", async (actual) => ({
  ...(await actual<typeof import("@/lib/razorpayCheckout")>()),
  openSubscriptionCheckout: (_c: unknown, _d: string, on: typeof checkout.on) => {
    checkout.on = on
  },
}))

const api = vi.hoisted(() => ({
  cancel: null as null | (() => void),
  replacement: [] as ((v: unknown) => void)[],
  subs: [] as PortalSubscription[],
  change: null as null | ((to: unknown) => Promise<unknown>),
  pricing: null as unknown,
}))
vi.mock("@/hooks/useDayPricing", async (actual) => {
  const real = await actual<typeof import("@/hooks/useDayPricing")>()
  return { ...real, livePricing: () => (api.pricing ? Promise.resolve(api.pricing) : real.livePricing()) }
})
vi.mock("@/lib/portalApi", async (actual) => ({
  ...(await actual<typeof import("@/lib/portalApi")>()),
  portalApi: {
    changePlan: async (_id: string, to: unknown) => api.change ? api.change(to) : ({ detail: "Confirm the new plan in the payment window.", checkout: { subscription_id: "sub_x", razorpay_key_id: "k", name: "", email: "" } }),
    cancelSubscription: () => new Promise<void>((resolve) => { api.cancel = resolve }),
    replacement: () => new Promise((resolve) => { api.replacement.push(resolve) }),
    subscriptions: async () => api.subs,
    instances: async () => [],
  },
}))

const sub = (id: string): PortalSubscription => ({
  id, plan_code: "onecamp_cloud_monthly", label: "Team, monthly", switch_options: ["yearly"], status: "active", seats: 30,
  next_due_date: "2026-12-20T00:00:00Z", cancel_at_period_end: false, can_cancel: true, can_change_card: true, created_at: "2026-10-20T00:00:00Z",
})
const SUB = sub("s1")
const overview = (subscriptions: PortalSubscription[]): PortalOverview => ({
  customer: { id: "c", email: "meera@example.com", name: "Meera Iyer", gstin: "", phone: "", address_line: "", city: "", state: "", state_code: "", country: "India", created_at: "2026-07-14T09:12:00Z" },
  licenses: [], order_count: 1, invoice_count: 1, subscriptions,
})

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | undefined
beforeEach(() => {
  checkout.on = null
  api.cancel = null
  api.replacement = []
  api.change = null
  api.pricing = null
  api.subs = [SUB]
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 503 })))
  window.history.replaceState(null, "", "/account?tab=subscription")
})
afterEach(async () => {
  if (root) await act(async () => root?.unmount())
  root = undefined
  document.body.innerHTML = ""
  vi.unstubAllGlobals()
})

async function mount(subs = [SUB]) {
  api.subs = subs
  const { AccountDashboard } = await import("@/components/account/AccountDashboard")
  const host = document.createElement("div")
  document.body.appendChild(host)
  root = createRoot(host)
  await act(async () => root!.render(<AccountDashboard overview={overview(subs)} instances={[]} onLogout={() => {}} onReload={() => {}} />))
  return host
}

const buttons = (host: HTMLElement) => Array.from(host.querySelectorAll("button"))
/** The words a button says: its text without the invisible copy that holds a running button's width. */
function said(b: HTMLElement): string {
  const copy = b.cloneNode(true) as HTMLElement
  copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove())
  return copy.textContent ?? ""
}
const byText = (host: HTMLElement, re: RegExp) => buttons(host).find((b) => re.test(said(b)))!
/** Every button that starts or runs a money action. */
const money = (host: HTMLElement) =>
  buttons(host).filter((b) => /Switch to|Cancel subscription|Cancelling|different card|Keep my workspace|Working/.test(said(b)))
const live = (host: HTMLElement) => money(host).filter((b) => !b.disabled).map(said)

/** Presses Use a different card on the nth subscription and lets the new-card request start. */
async function newCard(host: HTMLElement, nth = 0) {
  await press(buttons(host).filter((b) => /Use a different card/.test(said(b)))[nth]!)
}
/** The server answers the oldest new-card request: the payment window opens. */
async function cardAnswered() {
  await act(async () => {
    api.replacement.shift()!({ subscription_id: "sub_y", razorpay_key_id: "k", name: "", email: "" })
    await new Promise((r) => setTimeout(r, 0))
  })
}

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
    expect(said(cancel)).toBe("Cancel subscription")
    expect(cancel.disabled).toBe(true)
    // The card waits too: a new card is a money action of its own.
    const card = byText(host, /Use a different card/)
    expect(said(card)).toBe("Use a different card")
    expect(card.disabled).toBe(true)
    expect(buttons(host).filter((b) => /Working|Cancelling/.test(said(b))).map(said)).toEqual(["Working…"])
    expect(live(host)).toEqual([])
    // Closing the window puts every button back.
    await act(async () => checkout.on!.closed())
    expect(live(host)).toHaveLength(3)
    expect(money(host).filter((b) => b.disabled)).toHaveLength(0)
    await act(async () => root!.unmount())

    // Another number of people at a live price: the same one action at a time,
    // and nothing is changed at a price the customer has not seen.
    const read_at = new Date().toISOString()
    api.pricing = { ...defaultPricing, cloud_live: { on: true, read_at, stale: false, from_paise: 2200000, sizes: [{ code: "s30", people_to: 30, price_paise: 2200000, region_name: "Canada" }] } }
    const priced = (people: number, paise: number) => ({
      live: true, people, period: "month", size: { code: "s100", people_to: 100 }, region: { code: "any", name: "Any country" }, server_region: { code: "ca", name: "Canada" }, regions: [],
      price_paise: paise, price_with_gst_paise: Math.round(paise * 1.18), months: 1, per_person_paise: Math.round(paise / people), read_at, stale: false, reason: "",
      quote_id: `q-${paise}`, held_until: new Date(Date.now() + 1800000).toISOString(),
    })
    let none = {}
    vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
      const people = Number(new URL(url, "http://x").searchParams.get("people")) || (JSON.parse(String(init?.body ?? "{}")) as { people?: number }).people || 30
      return new Response(JSON.stringify({ ...priced(people, 2550000), ...none }), { status: 200 })
    }))
    const sent: unknown[] = []
    const sized = { ...sub("s9"), plan_code: "onecamp_cloud_team", switch_options: undefined, can_change_size: true, price_paise: 2200000 }
    const note = "We're checking with the payment company whether your change to 35 people went through."
    api.change = async (to) => {
      sent.push(to)
      if (sent.length === 1) throw new QuoteExpired(priced(35, 2600000) as unknown as CloudQuote)
      api.subs = [{ ...sized, can_change_size: false, pending_label: "Another size", pending_note: note }]
      return { detail: "Changing to 35 people.", at_cycle_end: false }
    }
    const page = await mount([sized])
    expect(page.textContent).toContain("You pay ₹25,960 a month with GST. Next payment on")
    // The page redraws when an act ends, so it is looked at between short ones.
    const until = (look: () => void) => vi.waitFor(async () => {
      await act(async () => { await new Promise((r) => setTimeout(r, 20)) })
      look()
    }, 2000)
    const ready = async (words: RegExp, on = page) => {
      await until(() => expect(byText(on, words)?.disabled).toBe(false))
      await press(byText(on, words))
    }
    await ready(/Change the number of people/)
    expect(page.textContent).toContain("You have this size already, at the price you bought it for.")
    expect(byText(page, /^Change to/)).toBeUndefined()
    await press(page.querySelector<HTMLButtonElement>('button[aria-label="More people"]')!)
    await ready(/^Change to 35 people$/)
    await until(() => expect(document.querySelector('[role="alertdialog"]')?.textContent).toContain("₹30,090 a month with GST"))
    await confirmYes(/Go ahead/)
    // Refused, and the new price is another one: nothing went through, and it waits to be accepted.
    await until(() => expect(page.textContent).toContain("The price is now"))
    expect(sent).toEqual([{ quote_id: "q-2550000" }])
    // The sum above the question is the new one already.
    expect(page.textContent).toMatch(/₹30,680.*The price is now ₹30,680 a month with GST\. It was ₹30,090/)
    expect(byText(page, /^Change to 35/).disabled).toBe(true)
    expect(byText(page, /Cancel/).disabled).toBe(false)
    await ready(/^Accept/)
    await ready(/^Change to 35 people$/)
    await until(() => expect(document.querySelector('[role="alertdialog"]')?.textContent).toContain("₹30,680 a month with GST"))
    await confirmYes(/Go ahead/)
    await until(() => expect(page.textContent).toContain("Changing to 35 people."))
    expect(sent).toEqual([{ quote_id: "q-2550000" }, { quote_id: "q-2600000" }])
    // The store's note is a sentence of its own, never put inside another.
    expect(page.textContent).toContain(note)
    expect(page.textContent).not.toContain("Switches to")
    expect(byText(page, /Change the number|^Change to/)).toBeUndefined()
    // A change that started now has no later date, whatever the store says of a plan to come; one that waits says its date once.
    for (const [at_cycle_end, detail] of [[false, "Changing to 35 people."], [true, "You move to 35 people on 23 Jan 2027."]] as const) {
      api.change = async () => {
        api.subs = [{ ...sized, pending_label: "35 people" }]
        return { detail, at_cycle_end }
      }
      const again = await mount([sized])
      await ready(/Change the number of people/, again)
      await press(again.querySelector<HTMLButtonElement>('button[aria-label="More people"]')!)
      await ready(/^Change to 35 people$/, again)
      await confirmYes(/Go ahead/)
      await until(() => expect(again.textContent).toContain(detail))
      expect(again.textContent).not.toContain("Switches to")
    }
    // No server of the size: the countries that have one, and the wait list starts from the customer's own address.
    none = { region: { code: "ca", name: "Canada" }, server_region: null, regions: [{ code: "fr", name: "France", price_paise: 2550000 }], price_paise: null, price_with_gst_paise: null, reason: "out_of_stock" }
    const out = await mount([{ ...sized, server_region: { code: "ca", name: "Canada" } }])
    await ready(/Change the number of people/, out)
    await until(() => expect(out.textContent).toContain("No server of this size is available in Canada right now.Your plan stays as it is until one is.Available now in:France"))
    expect(out.querySelector<HTMLInputElement>("input[type=email]")?.value).toBe("meera@example.com")
    // Read again later, the card says it; a price of the plan's own is said in words.
    const later = await mount([{ ...sized, pending_label: "35 people", price_paise: null, server_region: { code: "ca", name: "Canada" } }])
    await until(() => expect(later.textContent).toContain("You keep the price you bought at. Next payment on"))
    expect(later.textContent).toContain("Switches to 35 people on")
    expect(later.textContent).toContain("people, in Canada")
  })

  it("a failed payment for a switch puts every button back and says why", async () => {
    const host = await mount()
    await press(byText(host, /Switch to/))
    await confirmYes(/Go ahead|Schedule it/)
    expect(live(host)).toEqual([])
    await act(async () => checkout.on!.failed("The bank declined the mandate."))
    expect(money(host).filter((b) => b.disabled)).toHaveLength(0)
    expect(host.textContent).toContain("The bank declined the mandate.")
  })

  it("a new card: closing the payment window puts every button back", async () => {
    const host = await mount()
    await newCard(host)
    expect(live(host)).toEqual([])
    await cardAnswered()
    expect(live(host)).toEqual([])
    await act(async () => checkout.on!.closed())
    expect(money(host).filter((b) => b.disabled)).toHaveLength(0)
  })

  it("a new card: a failed payment window puts every button back", async () => {
    const host = await mount()
    await newCard(host)
    await cardAnswered()
    await act(async () => checkout.on!.failed("declined"))
    expect(money(host).filter((b) => b.disabled)).toHaveLength(0)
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

describe("two subscriptions: one money action at a time", () => {
  it("while the first one's new card is asked for, no money button on the page is live", async () => {
    const host = await mount([sub("s1"), sub("s2")])
    await newCard(host, 0)
    expect(live(host)).toEqual([])
  })

  it("a press on the second one never starts a second money action", async () => {
    const host = await mount([sub("s1"), sub("s2")])
    const second = buttons(host).filter((b) => /Use a different card/.test(said(b)))[1]!
    await newCard(host, 0)
    await act(async () => second.click())
    expect(api.replacement).toHaveLength(1)
    expect(buttons(host).filter((b) => /Working/.test(said(b)))).toHaveLength(1)
  })

  it("the first one's window closing puts both subscriptions' buttons back", async () => {
    const up = { plan_code: "onecamp_cloud_team", switch_options: ["business", "yearly"] }
    const host = await mount([{ ...sub("s1"), ...up }, { ...sub("s2"), ...up }])
    await newCard(host, 0)
    await cardAnswered()
    await act(async () => checkout.on!.closed())
    expect(money(host).filter((b) => b.disabled)).toHaveLength(0)
    expect(money(host)).toHaveLength(6)

    // Refused for want of a server: no window opens, the store's words stand once, on the subscription they are about, and the move up is shut on both.
    checkout.on = null
    const words = "No server of this size is available right now. This payment is for the bigger plan you asked for earlier."
    await newCard(host, 0)
    await act(async () => {
      api.replacement.shift()!(Promise.reject(new NoServerError(words, { state: "none", can_buy: false })))
      await new Promise((r) => setTimeout(r, 0))
    })
    expect(checkout.on).toBeNull()
    expect(money(host).filter((b) => b.disabled)).toHaveLength(0)
    const moves = buttons(host).filter((b) => /Upgrade to Business/.test(said(b)))
    expect(moves.map((b) => b.disabled)).toEqual([true, true])
    expect(moves.map((b) => document.getElementById(b.getAttribute("aria-describedby")!)!.textContent)).toEqual([words, expect.stringMatching(/^No server for \d+ people is available right now/)])
    expect(host.textContent!.split("No server")).toHaveLength(3)
  })
})

describe("the running button", () => {
  it("keeps its full strength and its width, and says it is busy", async () => {
    const host = await mount()
    await press(byText(host, /Switch to/))
    await confirmYes(/Go ahead|Schedule it/)
    const runningNow = byText(host, /Working…/)
    expect(runningNow.getAttribute("aria-busy")).toBe("true")
    expect(runningNow.className).toContain("disabled:opacity-100")
    // Its own words stay under the busy word, invisible, so its width holds.
    const holder = runningNow.querySelector('[aria-hidden="true"]') as HTMLElement
    expect(holder.className).toContain("invisible")
    expect(holder.textContent).toMatch(/^Switch to /)
    // The waiting neighbours fade as disabled buttons do, and are not busy.
    for (const b of money(host).filter((x) => x !== runningNow)) {
      expect(b.getAttribute("aria-busy")).toBeNull()
      expect(b.className).not.toContain("disabled:opacity-100")
    }
  })
})
