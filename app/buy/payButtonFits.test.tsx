import { renderToString } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, prefetch: () => {} }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "",
}))

import { BuyCheckout } from "@/app/buy/BuyCheckout"
import { defaultPricing } from "@/lib/pricing"

/**
 * THE PAY BUTTON FITS A PHONE. Every button keeps its words on one line
 * (ui-btn, white-space: nowrap), and the pay button's are the longest on the
 * site: "Pay ₹24,999 (≈ $258) and get your key", "Subscribe for ₹… (≈ …)". At
 * 390 px they ran past the button's right edge and out of the form. The pay
 * button may wrap to a second line, balanced, and never grows wider than the
 * form; measured in a browser at 390 px with touch, light and dark.
 */
function payButton(html: string): string {
  const at = html.indexOf('type="submit"')
  const open = html.lastIndexOf("<button", at)
  return html.slice(open, html.indexOf(">", at) + 1)
}

describe("the pay button on a phone", () => {
  for (const [plan, country] of [["lifetime", "US"], ["lifetime", "GB"], ["cloud", "US"], ["cloud", "IN"]] as const) {
    it(`wraps its words rather than overflow (${plan}, ${country})`, () => {
      const html = renderToString(<BuyCheckout initialPlan={plan} initialBilling="monthly" initialPricing={defaultPricing} initialCountry={country} />)
      const button = payButton(html)
      expect(button).toMatch(/class="[^"]*\bwhitespace-normal\b/)
      expect(button).toMatch(/class="[^"]*\btext-balance\b/)
      expect(button).toMatch(/class="[^"]*\bw-full\b/)
      expect(button).toMatch(/class="[^"]*\bmin-w-0\b/)
    })
  }
})
