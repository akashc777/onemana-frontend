import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import { resolve } from "node:path"

import { ALPHA, APP, CAMP, ELEVATION, INTERACTION, NIGHT, PAPER, SHARED, hexToTriple } from "@/lib/appSystem"
import { appTheme, colourTokens, interactionCss, interactionTokens, motionCss, nightTokens } from "@/lib/tailwindAppSystem"

/**
 * The site's colours are the app's. They are written once, in the shared
 * table (lib/appSystem.ts, SHARED and CAMP), which onecamp-fe's own
 * app/sharedTokens.test.ts pins against the app's OKLCH; this site's :root
 * and .dark are built from that table (lib/tailwindAppSystem.ts). So the
 * guard here is that the build writes every entry, exactly, and that nothing
 * writes a colour token around it.
 */
describe("shared tokens", () => {
  for (const theme of ["light", "dark"] as const) {
    it(`${theme} writes the shared table`, () => {
      const got = colourTokens(theme)
      for (const [name, rgb] of Object.entries(SHARED[theme])) {
        expect(got[`--${name}`], `--${name}`).toBe(rgb.join(" "))
      }
      expect(got["--ring"], "the ring is the accent").toBe(SHARED[theme].brand.join(" "))
    })

    it(`${theme} camp palette is the workspace's, exactly`, () => {
      const got = colourTokens(theme)
      expect(Object.keys(CAMP[theme])).toHaveLength(18)
      for (const [name, hex] of Object.entries(CAMP[theme])) {
        expect(got[`--${name}`], `--${name} (${hex})`).toBe(hexToTriple(hex).join(" "))
      }
    })
  }

  // The December refresh (14 Dec 2026): the values onecamp-fe's
  // app/sharedTokens.test.ts pins on the app's side, under this site's names
  // (frame is canvas, sunken is muted, raised is card, ink-2 is
  // muted-foreground, ink-3 is faint). Exactly, no rounding.
  it("is the December refresh's table", () => {
    const hex = (t: [number, number, number]) => "#" + t.map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase()
    const want = {
      light: { "danger-foreground": "#FFFFFF", canvas: "#F6F6F4", sheet: "#FFFFFF", muted: "#FAFAF8", card: "#FFFFFF", pop: "#FFFFFF", tray: "#F0F0ED", foreground: "#16171B", "muted-foreground": "#5B5D65", faint: "#67696F", "ink-4": "#B9BBC0", brand: "#CC4A0B", "brand-ink": "#C2410C", "brand-soft": "#FCEFE6", agent: "#5B63D6", "agent-muted": "#EEEFFC", "agent-ink": "#3B3FA6" },
      dark: { "danger-foreground": "#0E0F11", canvas: "#0F0F11", sheet: "#151517", muted: "#121214", card: "#1D1D20", pop: "#232327", tray: "#1A1A1D", foreground: "#EEEEF0", "muted-foreground": "#A8ABB1", faint: "#989AA0", "ink-4": "#4A4C52", brand: "#FF7A33", "brand-ink": "#FF8A4C", "brand-soft": "#2A1A10", "brand-foreground": "#0B0C0E", agent: "#9AA2F6", "agent-muted": "#1E2040", "agent-ink": "#C9CDFB" },
    } as const
    for (const mode of ["light", "dark"] as const) {
      for (const [name, value] of Object.entries(want[mode])) expect(hex(SHARED[mode][name]), `${mode} --${name}`).toBe(value)
    }
  })

  // The page ground: paper in light, a hair warm and a step under the white
  // cards; the frame in dark. PAPER is the same paper.
  it("the page is the paper in light and the frame in dark", () => {
    expect(PAPER.light).toEqual([250, 250, 248])
    expect(SHARED.light.background).toEqual(PAPER.light)
    expect(SHARED.dark.background).toEqual(SHARED.dark.canvas)
    expect(colourTokens("light")["--paper"]).toBe("250 250 248")
  })

  it("the hairlines, hover, press and selection keep their structure at the wave's alphas", () => {
    expect(ALPHA.light).toEqual({
      line: [[20, 22, 30], 0.06], "line-2": [[20, 22, 30], 0.09], "line-3": [[20, 22, 30], 0.15],
      hover: [[20, 22, 30], 0.04], press: [[20, 22, 30], 0.07], sel: [[20, 22, 30], 0.055],
    })
    expect(ALPHA.dark).toEqual({
      line: [[255, 255, 255], 0.06], "line-2": [[255, 255, 255], 0.09], "line-3": [[255, 255, 255], 0.15],
      hover: [[255, 255, 255], 0.04], press: [[255, 255, 255], 0.07], sel: [[255, 255, 255], 0.06],
    })
  })

  // Wider, softer drops; a ring is 0 0 0 1px.
  it("the elevation ladder is the wave's", () => {
    const L = (a: number) => `rgb(16 18 26 / ${a})`
    const W = (a: number) => `rgb(255 255 255 / ${a})`
    const B = (a: number) => `rgb(0 0 0 / ${a})`
    expect(ELEVATION.light.e1).toBe(`0 0 0 1px ${L(0.06)}, 0 1px 2px ${L(0.04)}`)
    expect(ELEVATION.light.e2).toBe(`0 0 0 1px ${L(0.05)}, 0 1px 2px ${L(0.05)}, 0 10px 28px -14px ${L(0.16)}`)
    expect(ELEVATION.light.e3).toBe(`0 0 0 1px ${L(0.06)}, 0 2px 4px ${L(0.06)}, 0 24px 56px -18px ${L(0.28)}`)
    expect(ELEVATION.light.e4).toBe(`0 0 0 1px ${L(0.06)}, 0 2px 6px ${L(0.06)}, 0 32px 72px -20px ${L(0.34)}`)
    expect(ELEVATION.dark.e1).toBe(`inset 0 1px 0 ${W(0.04)}, 0 0 0 1px ${W(0.08)}, 0 1px 2px ${B(0.4)}`)
    expect(ELEVATION.dark.e2).toBe(`inset 0 1px 0 ${W(0.05)}, 0 0 0 1px ${W(0.07)}, 0 1px 2px ${B(0.3)}, 0 12px 28px -14px ${B(0.6)}`)
    expect(ELEVATION.dark.e3).toBe(`inset 0 1px 0 ${W(0.06)}, 0 0 0 1px ${W(0.08)}, 0 2px 4px ${B(0.3)}, 0 24px 56px -18px ${B(0.75)}`)
    expect(ELEVATION.dark.e4).toBe(`inset 0 1px 0 ${W(0.06)}, 0 0 0 1px ${W(0.09)}, 0 2px 6px ${B(0.3)}, 0 32px 72px -20px ${B(0.8)}`)
  })

  it("the radii are the wave's, a pill included", () => {
    expect(APP.radius).toEqual({ xs: 6, sm: 8, md: 10, ctl: 10, lg: 14, xl: 16, "2xl": 20, "3xl": 24, "4xl": 28, pill: 9999 })
  })

  it("light and dark carry the same names", () => {
    expect(Object.keys(SHARED.dark).sort()).toEqual(Object.keys(SHARED.light).sort())
  })

  it("globals.css writes no colour token of its own", () => {
    const css = readFileSync(resolve(__dirname, "globals.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "")
    const names = [...Object.keys(SHARED.light), ...Object.keys(CAMP.light), "ring"]
    for (const name of names) {
      expect(css, `--${name} is set in globals.css; it belongs in lib/appSystem.ts`).not.toMatch(new RegExp(`--${name}:`))
    }
  })
})

/**
 * The interaction layer is the app's too (INTERACTION_SPEC.md §2, approved as
 * canonical on 14 Oct 2026): the same --ix-* names and numbers, written once
 * in lib/appSystem.ts (INTERACTION) and pinned here literally, as the colours
 * are above. The app's interaction.css carries the same values; change both
 * or neither.
 */
describe("shared interaction tokens", () => {
  it("are the spec's §2, exactly", () => {
    expect(INTERACTION.ease).toBe("cubic-bezier(0.16, 1, 0.3, 1)")
    expect(INTERACTION.easeIn).toBe("cubic-bezier(0.4, 0, 1, 1)")
    expect(INTERACTION.easeStd).toBe("cubic-bezier(0.4, 0, 0.2, 1)")
    expect(INTERACTION.spring).toBe("cubic-bezier(0.3, 1.35, 0.5, 1)")
    expect(INTERACTION.ms).toEqual({ colour: 150, press: 90, lift: 280, settle: 200, pop: 180, panel: 280, enter: 420, exit: 160, tipDelay: 400 })
    expect(INTERACTION.alpha.light).toEqual({ hover: 6, hoverQuiet: 4, press: 10, sel: 12, selHover: 15, drop: 8, halo: 18 })
    expect(INTERACTION.alpha.dark).toEqual({ hover: 7, hoverQuiet: 5, press: 11, sel: 14, selHover: 17, drop: 10, halo: 22 })
    expect(INTERACTION.scale).toEqual({ press: 0.96, pressTouch: 0.96, icon: 0.92, card: 0.99, cardTouch: 0.985, lift: 1.02 })
    expect(INTERACTION.ring).toEqual({ width: 2, offset: 2, bar: 2 })
    expect(INTERACTION.disabledOpacity).toBe(0.5)
  })

  it(":root carries every token under the app's names; .dark only its tints", () => {
    const root = interactionTokens("light")
    expect(root).toMatchObject({
      "--ix-ease": "cubic-bezier(0.16, 1, 0.3, 1)",
      "--ix-ease-in": "cubic-bezier(0.4, 0, 1, 1)",
      "--ix-ease-std": "cubic-bezier(0.4, 0, 0.2, 1)",
      "--ix-spring": "cubic-bezier(0.3, 1.35, 0.5, 1)",
      "--ix-colour": "150ms",
      "--ix-press": "90ms",
      "--ix-lift": "280ms",
      "--ix-settle": "200ms",
      "--ix-pop": "180ms",
      "--ix-panel": "280ms",
      "--ix-enter": "420ms",
      "--ix-exit": "160ms",
      "--ix-tip-delay": "400ms",
      "--ix-hover-a": "6%",
      "--ix-hover-quiet-a": "4%",
      "--ix-press-a": "10%",
      "--ix-sel-a": "12%",
      "--ix-sel-hover-a": "15%",
      "--ix-drop-a": "8%",
      "--ix-halo-a": "18%",
      "--ix-press-scale": "0.96",
      "--ix-press-scale-touch": "0.96",
      "--ix-press-scale-icon": "0.92",
      "--ix-press-scale-card": "0.99",
      "--ix-press-scale-card-touch": "0.985",
      "--ix-lift-scale": "1.02",
      "--ix-ring": "2px",
      "--ix-ring-offset": "2px",
      "--ix-bar": "2px",
      "--ix-disabled": "0.5",
    })
    expect(interactionTokens("dark")).toEqual({
      "--ix-hover-a": "7%",
      "--ix-hover-quiet-a": "5%",
      "--ix-press-a": "11%",
      "--ix-sel-a": "14%",
      "--ix-sel-hover-a": "17%",
      "--ix-drop-a": "10%",
      "--ix-halo-a": "22%",
    })
  })

  it("the night ground, dark in either theme, takes the dark tints", () => {
    for (const theme of ["light", "dark"] as const) expect(nightTokens(theme)).toMatchObject(interactionTokens("dark"))
  })

  it("the colour step and the curve are the layer's, never typed twice", () => {
    expect(APP.motion.duration).toBe(INTERACTION.ms.colour)
    expect(APP.motion.durations.hover).toBe(INTERACTION.ms.colour)
    expect(APP.motion.durations.press).toBe(INTERACTION.ms.press)
    expect(APP.motion.ease).toBe(INTERACTION.ease)
    expect(APP.motion.spring).toBe(INTERACTION.spring)
  })

  it("globals.css writes no --ix- token of its own", () => {
    const css = readFileSync(resolve(__dirname, "globals.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "")
    expect(css).not.toMatch(/--ix-[\w-]+\s*:/)
  })
})

/**
 * MOTION IS A MULTIPLIER (the December refresh): every distance the site's own CSS
 * moves something by is written against --motion, which is 1, and 0 under
 * prefers-reduced-motion. Movement goes away; fades stay.
 */
describe("motion is a multiplier", () => {
  const motion = motionCss() as Record<string, Record<string, unknown>>
  const REDUCED = "@media (prefers-reduced-motion: reduce)"

  it("--motion is 1, and 0 under reduced motion", () => {
    expect(motion[":root"]!["--motion"]).toBe("1")
    expect((motion[REDUCED] as Record<string, unknown>)[":root"]).toEqual({ "--motion": "0" })
  })

  it("the curves are published under the app's names, and as Tailwind's ease-*", () => {
    expect(motion[":root"]).toMatchObject({ "--ease": INTERACTION.ease, "--ease-in": INTERACTION.easeIn, "--ease-std": INTERACTION.easeStd, "--ease-spring": INTERACTION.spring })
    expect(appTheme.transitionTimingFunction).toMatchObject({ DEFAULT: INTERACTION.ease, out: INTERACTION.ease, in: INTERACTION.easeIn, std: INTERACTION.easeStd, spring: INTERACTION.spring })
  })

  // Every transform, translate and distance property that names pixels.
  function moves(node: unknown, at = "", out: Array<[string, string]> = []): Array<[string, string]> {
    if (Array.isArray(node)) node.forEach((n, i) => moves(n, `${at}[${i}]`, out))
    else if (node && typeof node === "object") for (const [k, v] of Object.entries(node)) moves(v, `${at} ${k}`, out)
    else if (typeof node === "string" && /(transform|translate|--lift-y)$/.test(at) && /\dpx/.test(node)) out.push([at.trim(), node])
    return out
  }

  it("every distance in the built motion and interaction CSS multiplies --motion", () => {
    const found = moves([motionCss(), interactionCss()])
    expect(found.length).toBeGreaterThan(8)
    for (const [where, value] of found) expect(value, where).toContain("var(--motion)")
  })

  it("so does every distance in tailwind.config.ts's keyframes and in globals.css", () => {
    const config = readFileSync(resolve(__dirname, "../tailwind.config.ts"), "utf8")
    const frames = config.slice(config.indexOf("keyframes: {"), config.indexOf("animation: {"))
    const css = readFileSync(resolve(__dirname, "globals.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "")
    const hits = [...frames.matchAll(/transform: "([^"]*)"/g), ...css.matchAll(/(?:transform|translate):\s*([^;]*);/g)].map((m) => m[1]!)
    const moving = hits.filter((v) => /\dpx/.test(v))
    expect(moving.length).toBeGreaterThan(5)
    for (const v of moving) expect(v).toContain("var(--motion)")
  })
})

/**
 * The night surfaces (home's Safe AI, /free's terminal, the compliance
 * record, the 404's record) in dark: #060708 on the #0B0C0E page, the page's
 * anchor nearly vanished (storefront audit §7 row 2). In dark the ground sits
 * a step above the page, and its raised cards a step above the ground.
 */
describe("the night surfaces", () => {
  const lum = ([r, g, b]: readonly number[]) => {
    const lin = (c: number) => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4)
    return 0.2126 * lin(r!) + 0.7152 * lin(g!) + 0.0722 * lin(b!)
  }
  const contrast = (a: readonly number[], b: readonly number[]) => {
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
    return (hi! + 0.05) / (lo! + 0.05)
  }

  it("in dark, the ground is drawn above the page, not below it", () => {
    expect(lum(NIGHT.ground.dark)).toBeGreaterThan(lum(SHARED.dark.background))
    // The app's own step, its sheet on its frame (#151517 on #0F0F11, 1.05:1
    // to two places): the old ground sat a step below the page.
    expect(NIGHT.ground.dark).toEqual(SHARED.dark.sheet)
    expect(contrast(NIGHT.ground.dark, SHARED.dark.background)).toBeGreaterThan(1.045)
    expect(nightTokens("dark")["--background"]).toBe(NIGHT.ground.dark.join(" "))
  })

  it("its raised cards sit a step above the ground in either theme, and its ink reads on them", () => {
    for (const theme of ["light", "dark"] as const) {
      const card = NIGHT.raised[theme].card
      expect(lum(card), theme).toBeGreaterThan(lum(NIGHT.ground[theme]))
      expect(nightTokens(theme)["--card"]).toBe(card.join(" "))
      expect(contrast(NIGHT.tokens.foreground, card), theme).toBeGreaterThan(7)
      expect(contrast(NIGHT.tokens["muted-foreground"], card), theme).toBeGreaterThanOrEqual(4.5)
    }
  })
})
