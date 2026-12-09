// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, describe, expect, it } from "vitest"
import { SHARED } from "@/lib/appSystem"

/**
 * CANCEL SUBSCRIPTION READS IN BOTH THEMES. The confirm's destructive button
 * was white on the danger red: 5.1:1 in light, but the dark theme's lighter
 * red put it at 3.4:1, under AA for its 15 px words. It now draws its words
 * in the danger colour's own foreground, as the brand and agent buttons do
 * (white in light, a dark red ink in dark, as the app's own destructive
 * button), measured here from the classes the button carries.
 */

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | undefined
afterEach(async () => {
  if (root) await act(async () => root?.unmount())
  root = undefined
  document.body.innerHTML = ""
})

/** The confirm a money action opens, asked to cancel; its acting button. */
async function cancelButton(): Promise<HTMLButtonElement> {
  const { useConfirm } = await import("@/components/account/ConfirmSheet")
  let ask: ((a: { title: string; body: string; yes: string; no?: string; danger?: boolean }) => Promise<boolean>) | null = null
  function Harness() {
    const [confirm, sheet] = useConfirm()
    ask = confirm
    return <>{sheet}</>
  }
  const host = document.createElement("div")
  document.body.appendChild(host)
  root = createRoot(host)
  await act(async () => root!.render(<Harness />))
  await act(async () => {
    void ask!({ title: "Cancel this subscription?", body: "It stays active until the period ends.", yes: "Cancel subscription", no: "Keep subscription", danger: true })
  })
  const sheet = document.querySelector('[role="alertdialog"]')!
  return Array.from(sheet.querySelectorAll("button")).find((b) => b.textContent === "Cancel subscription")!
}

type RGB = [number, number, number]
const WHITE: RGB = [255, 255, 255]

/** WCAG's contrast ratio, as app/paletteContrast.test.ts measures the palette. */
function contrast(a: RGB, b: RGB): number {
  const lum = ([r, g, bl]: RGB) => {
    const lin = (c: number) => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4)
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(bl)
  }
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** The colour a class paints, in a theme: a token's triple, or white. */
function paint(cls: string, prefix: "bg" | "text", theme: "light" | "dark"): RGB {
  const token = cls.split(/\s+/).find((c) => c.startsWith(`${prefix}-`) && !/^text-(xs|sm|base|small|caption|body)/.test(c))
  if (!token) throw new Error(`no ${prefix}- class in "${cls}"`)
  const name = token.slice(prefix.length + 1)
  if (name === "white") return WHITE
  const rgb = SHARED[theme][name]
  if (!rgb) throw new Error(`${token} is not a colour token`)
  return rgb as RGB
}

describe("the confirm's Cancel subscription button", () => {
  for (const theme of ["light", "dark"] as const) {
    it(`${theme}: its words clear AA (4.5:1) on its red`, async () => {
      const button = await cancelButton()
      const ratio = contrast(paint(button.className, "text", theme), paint(button.className, "bg", theme))
      expect(ratio, `${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5)
    })
  }
})
