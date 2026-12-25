// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, describe, expect, it, vi } from "vitest"
import { CostCalculator, teamFromText } from "@/components/site/CostCalculator"
import { defaultPricing } from "@/lib/pricing"

/**
 * THE TEAM IS WHAT YOU TYPED. Emptying the team field put a 1 back in it, so
 * a visitor who deleted "40" and typed "120" got "1120", and the totals were
 * worked out for 1,000 people (the most the calculator takes). Typing,
 * deleting, pasting and a phone's number pad all leave exactly what was typed
 * in the field, and the totals follow it. Above 1,000 the field shows 1000 at
 * once (the calculator's most), so it never shows a team the totals are not
 * priced for.
 */

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | undefined

afterEach(async () => {
  if (root) await act(async () => root?.unmount())
  root = undefined
  document.body.innerHTML = ""
  vi.unstubAllGlobals()
})

async function mount(pricing = defaultPricing) {
  const host = document.createElement("div")
  document.body.appendChild(host)
  root = createRoot(host)
  await act(async () => root!.render(<CostCalculator lifetimeUsd={pricing.lifetime_usd} pricing={pricing} />))
  const field = host.querySelector("#team-size") as HTMLInputElement
  return { host, field }
}

/** What the browser does when the field's text becomes `text`, as React hears it. */
async function becomes(field: HTMLInputElement, text: string) {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
  await act(async () => {
    set.call(field, text)
    field.dispatchEvent(new Event("input", { bubbles: true }))
  })
}

/** One key at a time: a character added at the end, or Backspace taking the last one. */
async function key(field: HTMLInputElement, k: string) {
  await becomes(field, k === "Backspace" ? field.value.slice(0, -1) : field.value + k)
}

const sentence = (host: HTMLElement) => host.textContent ?? ""

describe("the cost calculator's team field", () => {
  it("deleting 40 and typing 120 leaves 120, priced for 120 people", async () => {
    const { host, field } = await mount()
    expect(field.value).toBe("40")
    await key(field, "Backspace")
    await key(field, "Backspace")
    expect(field.value).toBe("")
    for (const k of "120") await key(field, k)
    expect(field.value).toBe("120")
    expect(sentence(host)).toContain("for 120 people")
    expect(sentence(host)).not.toContain("for 1000 people")

    // At a live price Cloud's year is twelve months of the size that carries
    // the number typed, not of a fixed plan.
    await act(async () => root?.unmount())
    document.body.innerHTML = ""
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => {})))
    const sizes = [[100, 2550000], [250, 5750000]].map(([people_to, price_paise]) => ({ code: `s${people_to}`, people_to, price_paise, region_name: "Canada" }))
    const live = await mount({ ...defaultPricing, cloud_configured: true, cloud_live: { on: true, read_at: "2026-12-25T06:00:00Z", stale: false, from_paise: 2550000, sizes } })
    await becomes(live.field, "120")
    expect(sentence(live.host)).toMatch(/OneCamp Cloud for 120 people is .*₹6,?90,000/)
  })

  it("a pasted number replaces the field whole", async () => {
    const { host, field } = await mount()
    await becomes(field, "250")
    expect(field.value).toBe("250")
    expect(sentence(host)).toContain("for 250 people")
  })

  it("a phone's number pad, typing over a selected 40, leaves its digits", async () => {
    const { host, field } = await mount()
    // Select-all then "7", "5": the field reads "7", then "75".
    await becomes(field, "7")
    await key(field, "5")
    expect(field.value).toBe("75")
    expect(sentence(host)).toContain("for 75 people")
  })

  it("reads a pasted team with group separators, and no team from text that holds none", () => {
    expect(teamFromText("120")).toBe(120)
    expect(teamFromText(" 85 ")).toBe(85)
    expect(teamFromText("1,200")).toBe(1000)
    expect(teamFromText("1 200")).toBe(1000)
    expect(teamFromText("")).toBeNull()
    expect(teamFromText("0")).toBeNull()
    expect(teamFromText("12.5")).toBeNull()
    expect(teamFromText("ten")).toBeNull()
  })

  it("asks for a number pad on phones", async () => {
    const { field } = await mount()
    expect(field.inputMode).toBe("numeric")
  })

  it("an empty field stays empty while typing, and comes back with the team on leaving it", async () => {
    const { host, field } = await mount()
    await becomes(field, "")
    expect(field.value).toBe("")
    await act(async () => {
      field.dispatchEvent(new FocusEvent("focusout", { bubbles: true }))
    })
    expect(field.value).toBe("40")
    expect(sentence(host)).toContain("for 40 people")
  })

  it("over a thousand, the field shows the thousand the calculator takes at once, as the totals are priced", async () => {
    const { host, field } = await mount()
    await becomes(field, "1500")
    // Never 1500 in the field beside a price for 1000.
    expect(field.value).toBe("1000")
    expect(sentence(host)).toContain("for 1000 people")
    await act(async () => {
      field.dispatchEvent(new FocusEvent("focusout", { bubbles: true }))
    })
    expect(field.value).toBe("1000")
  })

  it("a pasted 1,200 shows 1000 at once; a thousand typed as it is stays as typed", async () => {
    const { field } = await mount()
    await becomes(field, "1,200")
    expect(field.value).toBe("1000")
    await becomes(field, "100")
    expect(field.value).toBe("100")
    await becomes(field, "1000")
    expect(field.value).toBe("1000")
  })
})
