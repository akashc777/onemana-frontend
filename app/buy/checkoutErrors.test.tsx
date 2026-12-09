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
 *
 * ONE ERROR LOOK, SAID ONCE. While a field has an error, the error takes the
 * hint's place, right under the field, in the danger ink with the alert mark,
 * the same for the address as for the email (its words carry the hint's
 * reason). None sits in a live region: focus moves to the field, which reads
 * its error as its description, once. An address the live check refused
 * stops the payment there; a refused submit clears an earlier attempt's box.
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

async function wait(ms: number) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms))
  })
}

/** The element a field's error is drawn in. */
function errorOf(field: HTMLElement): HTMLElement {
  const id = (field.getAttribute("aria-describedby") ?? "").split(/\s+/).find((x) => /error/.test(x))
  return document.getElementById(id ?? "")!
}

const EMAIL = 'input[type="email"]'

describe("what a refused submit says, and where", () => {
  it("an address the live check refused stops the payment: its words go under it, and focus goes there", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        /slug-available/.test(String(url))
          ? new Response(JSON.stringify({ data: { slug: "acme", available: false, checked: true, reason: "acme is already in use" } }), { status: 200 })
          : new Response("{}", { status: 503 }),
      ),
    )
    const host = await mount("cloud", "US")
    const address = host.querySelector("#workspace-address") as HTMLInputElement
    await type(address, "acme")
    await wait(450)
    await type(host.querySelector(EMAIL) as HTMLInputElement, "buyer@example.com")
    await submit(host)
    expect(document.activeElement).toBe(address)
    expect(errorOf(address).textContent).toContain("already in use")
    expect(host.textContent).not.toContain("Payment library is still loading")
  })

  it("Cloud's empty email says what is true for Cloud: you sign in with it", async () => {
    const host = await mount("cloud", "US")
    await submit(host)
    const email = host.querySelector(EMAIL) as HTMLInputElement
    expect(errorOf(email).textContent).toBe("Please enter your email: you sign in to your workspace with it.")
  })

  it("the licence's empty email says the key is sent there", async () => {
    const host = await mount("lifetime", "US")
    await submit(host)
    const email = host.querySelector(EMAIL) as HTMLInputElement
    expect(errorOf(email).textContent).toBe("Please enter your email: your licence key is sent there.")
  })

  it("a refused submit clears an earlier attempt's box above the pay button", async () => {
    const host = await mount("lifetime", "US")
    const email = host.querySelector(EMAIL) as HTMLInputElement
    await type(email, "buyer@example.com")
    await submit(host)
    // The form was fine; the payment window could not open yet.
    expect(host.querySelector('[role="alert"]')?.textContent ?? "").toContain("still loading")
    await type(email, "")
    await submit(host)
    expect(host.querySelector('[role="alert"]')).toBeNull()
    expect(errorOf(email).textContent).toContain("Please enter your email")
  })
})

describe("one error look, in the hint's place, said once", () => {
  it("the email's error takes its hint's place, right under the field; the hint comes back once it is fixed", async () => {
    const host = await mount("lifetime", "US")
    await submit(host)
    const email = host.querySelector(EMAIL) as HTMLInputElement
    expect(host.textContent).not.toContain("Your licence key and invoice are sent here.")
    // Nothing between the field and its error.
    expect(email.nextElementSibling).toBeNull()
    expect(email.closest("label")!.nextElementSibling).toBe(errorOf(email))
    await type(email, "buyer@example.com")
    expect(host.textContent).toContain("Your licence key and invoice are sent here.")
  })

  it("the address's error looks like the email's, alert mark and all, and takes its line's place", async () => {
    const host = await mount("cloud", "US")
    await submit(host)
    const address = host.querySelector("#workspace-address") as HTMLInputElement
    const email = host.querySelector(EMAIL) as HTMLInputElement
    const a = errorOf(address)
    expect(a.textContent).toContain("Choose an address for your workspace")
    expect(a.className).toBe(errorOf(email).className)
    expect(a.querySelector("svg")).not.toBeNull()
    // Its own line (the check's words) steps aside while the error is shown.
    expect(host.textContent).not.toContain("This is where your team signs in.")
    expect(address.closest("label")!.nextElementSibling).toBe(a)
  })

  it("each error is said once: as the field's description, never also from a live region", async () => {
    const host = await mount("cloud", "US")
    await submit(host)
    for (const field of [host.querySelector("#workspace-address"), host.querySelector(EMAIL)] as HTMLElement[]) {
      expect(errorOf(field).closest('[role="status"], [role="alert"], [aria-live]')).toBeNull()
      // The error is outside the field's label, so it is not part of its name either.
      expect(field.closest("label")!.contains(errorOf(field))).toBe(false)
      const live = Array.from(document.querySelectorAll('[role="status"], [aria-live]')).map((n) => n.textContent ?? "")
      expect(live.some((t) => t.includes(errorOf(field).textContent ?? "~"))).toBe(false)
    }
  })
})
