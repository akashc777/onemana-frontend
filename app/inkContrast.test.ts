import { describe, expect, it } from "vitest"

import { ALPHA, NIGHT, PAPER, SHARED } from "@/lib/appSystem"

/**
 * Every ink is text, so every ink clears AA (4.5:1) on every ground the site
 * draws, in both themes. That includes `faint`, the app's ink-3: hints under
 * a field, the footer's small print, a doc's date. It was 3.36:1 in light and
 * 3.95:1 in dark, under AA on eight surfaces.
 *
 * The grounds are the frame (canvas), the sheet, sunken (muted), raised
 * (card), pop, tray, the paper and the page itself. The ones a row is pressed
 * on (the page, a sheet, a card, a menu, a sunken band) are also checked
 * under the press overlay, the strongest of the hover, press and selection
 * alphas, so a hint in a pressed menu row still reads. The frame and the tray
 * are grounds things sit on, never rows that are pressed.
 */

type RGB = [number, number, number]

function luminance([r, g, b]: RGB): number {
  const lin = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

function contrast(a: RGB, b: RGB): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi! + 0.05) / (lo! + 0.05)
}

const INKS = ["foreground", "muted-foreground", "faint"] as const
const GROUNDS = ["canvas", "sheet", "muted", "card", "pop", "tray", "background"] as const
const PRESSED = new Set(["sheet", "muted", "card", "pop", "background", "paper"])

/** A colour at `alpha` over a ground, unrounded. */
function over(fg: RGB, bg: RGB, alpha: number): RGB {
  return fg.map((c, i) => c * alpha + bg[i]! * (1 - alpha)) as RGB
}

function grounds(theme: "light" | "dark"): Array<[string, RGB]> {
  const [press, a] = ALPHA[theme].press
  const plain: Array<[string, RGB]> = [...GROUNDS.map((g) => [g, SHARED[theme][g]] as [string, RGB]), ["paper", PAPER[theme]]]
  const pressed = plain.filter(([name]) => PRESSED.has(name))
  return [...plain, ...pressed.map(([name, rgb]) => [`${name} under press`, over(press, rgb, a)] as [string, RGB])]
}

describe("ink contrast", () => {
  for (const theme of ["light", "dark"] as const) {
    for (const ink of INKS) {
      it(`${theme}: ${ink} is at least 4.5:1 on every ground, and on a pressed row`, () => {
        for (const [ground, rgb] of grounds(theme)) {
          const ratio = contrast(SHARED[theme][ink], rgb)
          expect(ratio, `${ink} on ${ground} is ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5)
        }
      })
    }

    // The night sections are dark in either theme, with the dark inks.
    it(`${theme}: the night section's inks are at least 4.5:1 on its ground and its raised cards`, () => {
      for (const ink of INKS) {
        for (const [ground, rgb] of [["ground", NIGHT.ground[theme]], ["card", NIGHT.raised[theme].card], ["pop", NIGHT.raised[theme].pop]] as const) {
          const ratio = contrast(NIGHT.tokens[ink]!, rgb)
          expect(ratio, `night ${ink} on ${ground} is ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5)
        }
      }
    })
  }

  // ink-3 is faint on this site, the app's value exactly, in both themes.
  it("faint is the app's ink-3, and the night's faint is the dark one", () => {
    expect(SHARED.light.faint).toEqual([103, 105, 111])
    expect(SHARED.dark.faint).toEqual([152, 154, 160])
    expect(NIGHT.tokens.faint).toEqual(SHARED.dark.faint)
  })
})
