// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, prefetch: () => {} }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "",
}))
// The payment library is a third-party script; the form never reaches it here.
vi.mock("next/script", () => ({ default: () => null }))

import { BuyCheckout } from "@/app/buy/BuyCheckout"
import { defaultPricing } from "@/lib/pricing"

/**
 * AN ERROR SITS BESIDE ITS FIELD. A refused submit said what was wrong in one
 * box above the pay button, a long way below the field it was about (on a
 * phone, screens away from the email or the workspace address). Each error now
 * sits under its own field, the field points at it (aria-describedby) and is
 * marked invalid, and focus moves to the first field that needs fixing.
 */

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | undefined

beforeEach(() => {
  // No backend: the live price refresh and the address check both fail quietly.
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 503 })))
})

afterEach(async () => {
  if (root) await act(async () => root?.unmount())
  root = undefined
  document.body.innerHTML = ""
  vi.unstubAllGlobals()
})

async function mount(plan: "lifetime" | "cloud", country: string) {
  const host = document.createElement("div")
  document.body.appendChild(host)
  root = createRoot(host)
  await act(async () =>
    root!.render(<BuyCheckout initialPlan={plan} initialBilling="monthly" initialPricing={defaultPricing} initialCountry={country} />),
  )
  return host
}

async function submit(host: HTMLElement) {
  const form = host.querySelector("form.pay-form") as HTMLFormElement
  await act(async () => {
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
  })
}

async function type(input: HTMLInputElement, text: string) {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
  await act(async () => {
    set.call(input, text)
    input.dispatchEvent(new Event("input", { bubbles: true }))
  })
}

/** The words a field points at with aria-describedby, joined. */
function described(field: HTMLElement): string {
  return (field.getAttribute("aria-describedby") ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent ?? "")
    .join(" ")
}

/** How far apart two elements are in the form: the count of elements between them in document order. */
function distance(a: Element, b: Element): number {
  const all = Array.from(document.querySelectorAll("*"))
  return Math.abs(all.indexOf(a) - all.indexOf(b))
}

describe("a refused checkout says what is wrong beside the field", () => {
  it("an empty email: the error is under the email field, tied to it, and focus goes there", async () => {
    const host = await mount("lifetime", "US")
    await submit(host)
    const email = host.querySelector('input[type="email"]') as HTMLInputElement
    expect(email.getAttribute("aria-invalid")).toBe("true")
    expect(described(email)).toContain("Please enter your email")
    expect(document.activeElement).toBe(email)
    const message = document.getElementById(email.getAttribute("aria-describedby")!.split(/\s+/).find((id) => /error/.test(id))!)!
    // Beside the field, not in the box above the pay button.
    expect(distance(email, message)).toBeLessThan(8)
    const pay = host.querySelector('button[type="submit"]')!
    const alert = host.querySelector('form [role="alert"]')
    expect(alert?.textContent ?? "").not.toContain("Please enter your email")
    expect(distance(pay, message)).toBeGreaterThan(distance(email, message))
  })

  it("a GSTIN that does not look right: the error is under the GSTIN field, and focus goes there", async () => {
    const host = await mount("lifetime", "IN")
    await type(host.querySelector('input[type="email"]') as HTMLInputElement, "buyer@example.com")
    const gstin = host.querySelector('input[placeholder="29ABCDE1234F1Z5"]') as HTMLInputElement
    await type(gstin, "NOTAGSTIN")
    await submit(host)
    expect(gstin.getAttribute("aria-invalid")).toBe("true")
    expect(described(gstin)).toContain("That GSTIN does not look right")
    expect(document.activeElement).toBe(gstin)
  })

  it("every field that needs fixing says so at once, and focus goes to the first", async () => {
    const host = await mount("cloud", "US")
    await submit(host)
    const address = host.querySelector("#workspace-address") as HTMLInputElement
    const email = host.querySelector('input[type="email"]') as HTMLInputElement
    expect(described(address)).toContain("Choose an address for your workspace")
    expect(address.getAttribute("aria-invalid")).toBe("true")
    expect(described(email)).toContain("Please enter your email")
    expect(document.activeElement).toBe(address)
  })

  it("fixing a field takes its error away", async () => {
    const host = await mount("lifetime", "US")
    await submit(host)
    const email = host.querySelector('input[type="email"]') as HTMLInputElement
    await type(email, "buyer@example.com")
    expect(email.getAttribute("aria-invalid")).toBeNull()
    expect(described(email)).not.toContain("Please enter your email")
  })
})
