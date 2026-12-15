/**
 * THE ONE TABLE. OneCamp (the workspace, onecamp-fe) is the source of truth
 * for the design system, and this site is the same product before a visitor
 * pays, so its building blocks are the app's. Every core value the site draws
 * with is here, copied from the app with the file each comes from:
 *
 *   - SHARED, ALPHA, CAMP and AVATAR: the colours, light and dark, the alpha
 *     lines and overlays, the camp hues and the avatar cut;
 *   - ELEVATION and GLOW: the shadow ladder and the house theme's light;
 *   - APP: radii, the type scales, headings, buttons, fields, chips, cards,
 *     motion, icons and the logo.
 *
 * Design v3 (11 Oct 2026) changed every row of it, in step with the app, and
 * the December refresh (14 Dec 2026) moved the neutrals, lines, elevation, radii,
 * motion and the display face, again in step with the app.
 *
 * Nothing else writes these numbers. lib/tailwindAppSystem.ts builds the
 * site from this table: the colour custom properties for :root and .dark, the
 * Tailwind theme (radii, text sizes, shadows, timing) and the component
 * shapes (ui-btn-*, ui-field, ui-chip, ui-card). app/appSystem.test.ts and
 * app/sharedTokens.test.ts check that the site is built from it and that no
 * value is written around it. onecamp-fe's app/sharedTokens.test.ts pins the
 * same colours on the app's side.
 *
 * To change the design: change the app, then this table. Both halves then
 * move together.
 */

/**
 * The palette, as sRGB triples: the December refresh of 14 Dec 2026 on design v3
 * (onecamp-fe app/globals.css :root and .dark). Named as this site names them;
 * the app's name is beside each. Frame, surfaces, ink and lines carry no hue.
 * The page is the paper (#FAFAF8, PAPER below) in light, with white cards a
 * step above it, and the frame (#0F0F11) in dark. The brand, agent, status
 * and camp colours are unchanged.
 */
export const SHARED: Record<"light" | "dark", Record<string, [number, number, number]>> = {
  light: {
    brand: [204, 74, 11], // #CC4A0B
    "brand-foreground": [255, 255, 255],
    "brand-ink": [194, 65, 12], // --brand-text #C2410C
    "brand-soft": [252, 239, 230], // --brand-muted #FCEFE6
    background: [250, 250, 248], // the paper, #FAFAF8 (PAPER)
    // The app's own sheet, for the product scenes (components/site/showcase):
    // white, a step above the page in either theme.
    sheet: [255, 255, 255], // --sheet #FFFFFF
    foreground: [22, 23, 27], // --ink #16171B
    card: [255, 255, 255], // --raised
    pop: [255, 255, 255], // --pop
    muted: [250, 250, 248], // --sunken #FAFAF8
    // Segmented tracks, chips, keys and stages.
    tray: [240, 240, 237], // --tray #F0F0ED
    "muted-foreground": [91, 93, 101], // --ink-2 #5B5D65
    // Text: hints, small print, dates. AA on every ground (app/inkContrast.test.ts).
    faint: [103, 105, 111], // --ink-3 #67696F
    "ink-4": [185, 187, 192], // --ink-4 #B9BBC0
    accent: [250, 250, 248],
    "accent-foreground": [22, 23, 27],
    // The hover and press steps are alphas in the app (ALPHA below); an
    // opaque press for a solid ground: press over the sheet.
    highlight: [238, 238, 239],
    canvas: [246, 246, 244], // --frame #F6F6F4
    agent: [91, 99, 214], // #5B63D6
    "agent-foreground": [255, 255, 255],
    "agent-muted": [238, 239, 252], // --agent-t #EEEFFC
    "agent-ink": [59, 63, 166], // --agent-i #3B3FA6
    success: [31, 138, 76],
    warning: [178, 107, 0],
    danger: [209, 41, 61],
    // Words on a danger fill (a destructive button), as brand-foreground is
    // on the brand: white here (5.1:1), the app's near-black ink in dark,
    // where white on the lighter red was 3.4:1. The app's
    // destructive-foreground in both themes.
    "danger-foreground": [255, 255, 255],
    info: [47, 111, 219],
    "success-ink": [23, 107, 58],
    "warning-ink": [138, 83, 0],
    "info-ink": [34, 87, 181],
    "danger-ink": [174, 31, 51],
  },
  dark: {
    brand: [255, 122, 51], // #FF7A33
    "brand-foreground": [11, 12, 14], // #0B0C0E
    "brand-ink": [255, 138, 76], // #FF8A4C
    "brand-soft": [42, 26, 16], // #2A1A10
    background: [15, 15, 17], // the storefront page, the frame #0F0F11
    sheet: [21, 21, 23], // --sheet #151517
    foreground: [238, 238, 240], // #EEEEF0
    card: [29, 29, 32], // --raised #1D1D20
    pop: [35, 35, 39], // --pop #232327
    muted: [18, 18, 20], // --sunken #121214
    tray: [26, 26, 29], // --tray #1A1A1D
    "muted-foreground": [168, 171, 177], // #A8ABB1
    // Lifted from #95979E so it reads 4.5:1 on a pressed row of a menu.
    faint: [152, 154, 160], // --ink-3 #989AA0
    "ink-4": [74, 76, 82], // #4A4C52
    accent: [18, 18, 20],
    "accent-foreground": [238, 238, 240],
    highlight: [29, 30, 32],
    canvas: [15, 15, 17], // --frame #0F0F11
    agent: [154, 162, 246], // #9AA2F6
    "agent-foreground": [11, 12, 14],
    "agent-muted": [30, 32, 64], // #1E2040
    "agent-ink": [201, 205, 251], // #C9CDFB
    success: [76, 195, 138],
    warning: [240, 180, 76],
    danger: [242, 85, 90],
    "danger-foreground": [14, 15, 17], // #0E0F11, 5.7:1 on danger
    info: [110, 164, 245],
    "success-ink": [76, 195, 138],
    "warning-ink": [240, 180, 76],
    "info-ink": [110, 164, 245],
    "danger-ink": [255, 128, 134],
  },
}

/**
 * ALPHA OVER HEX FOR STRUCTURE (§3.1, §3.3): hairlines, hover, press and
 * selection are ink at a low alpha, so one token reads on the page, a card
 * and a menu. Each is an RGB triple and its alpha; Tailwind multiplies the
 * alpha by any opacity a class asks for (border-line/50).
 */
export const ALPHA: Record<"light" | "dark", Record<string, [[number, number, number], number]>> = {
  light: {
    line: [[20, 22, 30], 0.06],
    "line-2": [[20, 22, 30], 0.09],
    "line-3": [[20, 22, 30], 0.15],
    hover: [[20, 22, 30], 0.04],
    press: [[20, 22, 30], 0.07],
    sel: [[20, 22, 30], 0.055],
  },
  dark: {
    line: [[255, 255, 255], 0.06],
    "line-2": [[255, 255, 255], 0.09],
    "line-3": [[255, 255, 255], 0.15],
    hover: [[255, 255, 255], 0.04],
    press: [[255, 255, 255], 0.07],
    sel: [[255, 255, 255], 0.06],
  },
}

/**
 * NIGHT (site.md S6): the storefront's night surfaces (home's Safe AI, /free's
 * terminal, the compliance record, the 404's record), dark in both themes,
 * with ink inverted. The camp hues take their dark cuts.
 *
 * In light the ground is the dark page, the frame (#0F0F11). In dark it is
 * drawn one step ABOVE the page, on the app's sheet (#151517), with its
 * raised cards a step above that (the dark ladder's raised and pop): it
 * stepped down below the page once, and in the theme a technical buyer most
 * likely runs, the page's anchor nearly vanished (storefront audit §7 row 2).
 * Its inks are the dark ones, faint included.
 */
export const NIGHT = {
  ground: { light: [15, 15, 17], dark: [21, 21, 23] } as Record<"light" | "dark", [number, number, number]>,
  tokens: {
    foreground: [238, 238, 240],
    "muted-foreground": [168, 171, 177],
    faint: [152, 154, 160],
    muted: [18, 18, 20],
    "brand-ink": [255, 138, 76],
    agent: [154, 162, 246],
    "agent-ink": [201, 205, 251],
    "agent-muted": [30, 32, 64],
  } as Record<string, [number, number, number]>,
  /** The surfaces raised on the ground, a step above it in either theme. */
  raised: {
    light: { card: [21, 21, 23], pop: [29, 29, 32] },
    dark: { card: [29, 29, 32], pop: [35, 35, 39] },
  } as Record<"light" | "dark", Record<"card" | "pop", [number, number, number]>>,
  line: 0.08,
}

/** The avatar cut (§3.5): two gradient stops per hue, the same in both modes. */
export const AVATAR: Record<string, string> = {
  "camp-sun-a1": "#AD7300", "camp-sun-a2": "#855500",
  "camp-moss-a1": "#3F945B", "camp-moss-a2": "#0E7344",
  "camp-lake-a1": "#0F919C", "camp-lake-a2": "#006E7D",
  "camp-sky-a1": "#427FD8", "camp-sky-a2": "#315CB0",
  "camp-dusk-a1": "#816BD8", "camp-dusk-a2": "#6749AC",
  "camp-berry-a1": "#CA4B85", "camp-berry-a2": "#A32B5E",
  "agent-a1": "#6572E4", "agent-a2": "#5050B9",
}

/**
 * The rings a filled mark wears (§3.9): a person's gradient avatar, an
 * agent's square and a project tile, the same in both modes. A white
 * hairline and a top highlight inside, a whisper of ink outside.
 */
export const MARK_RING = "inset 0 0 0 1px rgb(255 255 255 / 0.14), inset 0 1px 0 rgb(255 255 255 / 0.22), 0 0 0 1px rgb(16 18 26 / 0.06)"

/**
 * The paper, as sRGB triples: the page's ground in light (the December refresh,
 * #FAFAF8, the app's sunken), under the hero and the page art too. In dark
 * it is the sunken step, #121214, a hair above the frame.
 */
export const PAPER: Record<"light" | "dark", [number, number, number]> = { light: [250, 250, 248], dark: [18, 18, 20] }

/** The house theme's campfire glow (§3.4), as RGB triples. */
export const GLOW = { glow: [255, 110, 30], glow2: [255, 61, 0] } as const

/**
 * THE ELEVATION LADDER (§3.8), light and dark: every step a ring plus drops,
 * and in dark a top highlight. onecamp-fe app/globals.css --e1 to --e-sheet.
 * The December refresh made e2 to e4 wider and softer: e2 is a card's hover lift,
 * e3 a menu or popover, e4 a dialog or sheet.
 */
export const ELEVATION: Record<"light" | "dark", Record<"e1" | "sel" | "e2" | "e3" | "e4" | "sheet", string>> = {
  light: {
    e1: "0 0 0 1px rgb(16 18 26 / 0.06), 0 1px 2px rgb(16 18 26 / 0.04)",
    sel: "0 0 0 1px rgb(16 18 26 / 0.07), 0 1px 2px rgb(16 18 26 / 0.06), 0 2px 6px -2px rgb(16 18 26 / 0.06)",
    e2: "0 0 0 1px rgb(16 18 26 / 0.05), 0 1px 2px rgb(16 18 26 / 0.05), 0 10px 28px -14px rgb(16 18 26 / 0.16)",
    e3: "0 0 0 1px rgb(16 18 26 / 0.06), 0 2px 4px rgb(16 18 26 / 0.06), 0 24px 56px -18px rgb(16 18 26 / 0.28)",
    e4: "0 0 0 1px rgb(16 18 26 / 0.06), 0 2px 6px rgb(16 18 26 / 0.06), 0 32px 72px -20px rgb(16 18 26 / 0.34)",
    sheet: "0 0 0 1px rgb(16 18 26 / 0.06), 0 1px 3px rgb(16 18 26 / 0.04), 0 12px 32px -16px rgb(16 18 26 / 0.10)",
  },
  dark: {
    e1: "inset 0 1px 0 rgb(255 255 255 / 0.04), 0 0 0 1px rgb(255 255 255 / 0.08), 0 1px 2px rgb(0 0 0 / 0.4)",
    sel: "inset 0 1px 0 rgb(255 255 255 / 0.05), 0 0 0 1px rgb(255 255 255 / 0.06), 0 1px 2px rgb(0 0 0 / 0.4)",
    e2: "inset 0 1px 0 rgb(255 255 255 / 0.05), 0 0 0 1px rgb(255 255 255 / 0.07), 0 1px 2px rgb(0 0 0 / 0.3), 0 12px 28px -14px rgb(0 0 0 / 0.6)",
    e3: "inset 0 1px 0 rgb(255 255 255 / 0.06), 0 0 0 1px rgb(255 255 255 / 0.08), 0 2px 4px rgb(0 0 0 / 0.3), 0 24px 56px -18px rgb(0 0 0 / 0.75)",
    e4: "inset 0 1px 0 rgb(255 255 255 / 0.06), 0 0 0 1px rgb(255 255 255 / 0.09), 0 2px 6px rgb(0 0 0 / 0.3), 0 32px 72px -20px rgb(0 0 0 / 0.8)",
    sheet: "inset 0 1px 0 rgb(255 255 255 / 0.035), 0 0 0 1px rgb(255 255 255 / 0.06), 0 12px 32px -16px rgb(0 0 0 / 0.8)",
  },
}

/** Inter's tracking for a size (§3.6): -0.0223 + 0.185 * e^(-0.1745 * px), in em, to 3 places. */
export function tracking(px: number): number {
  return Math.round((-0.0223 + 0.185 * Math.exp(-0.1745 * px)) * 1000) / 1000
}

/**
 * The camp palette (the playful layer of 10 Oct 2026): six identity hues in
 * three cuts, the design direction's table verbatim. Strong: marks, icons and
 * dots. -tint: soft grounds. -ink: text on its own tint. The workspace writes
 * the same table as hex and pins it in its app/sharedTokens.test.ts, exactly:
 * a person's colour on this site is the colour they get in the app.
 */
export const CAMP: Record<"light" | "dark", Record<string, string>> = {
  light: {
    "camp-sun": "#B98200", "camp-sun-tint": "#FFF6D6", "camp-sun-ink": "#7A5200",
    "camp-moss": "#2F9E5B", "camp-moss-tint": "#E6F6EC", "camp-moss-ink": "#1D6A3C",
    "camp-lake": "#0E97A6", "camp-lake-tint": "#E1F5F6", "camp-lake-ink": "#0B5C65",
    "camp-sky": "#3B7DDD", "camp-sky-tint": "#E7EFFC", "camp-sky-ink": "#1E4E9A",
    "camp-dusk": "#7B61D9", "camp-dusk-tint": "#EFEBFC", "camp-dusk-ink": "#4B3699",
    "camp-berry": "#D9467C", "camp-berry-tint": "#FCE8EF", "camp-berry-ink": "#962556",
  },
  dark: {
    "camp-sun": "#F5C542", "camp-sun-tint": "#2E2712", "camp-sun-ink": "#FBE29C",
    "camp-moss": "#4CC38A", "camp-moss-tint": "#14291F", "camp-moss-ink": "#A6E7C4",
    "camp-lake": "#3CC6D2", "camp-lake-tint": "#10292F", "camp-lake-ink": "#A3E6EC",
    "camp-sky": "#6EA4F5", "camp-sky-tint": "#152238", "camp-sky-ink": "#B9D3FB",
    "camp-dusk": "#A795F5", "camp-dusk-tint": "#211B38", "camp-dusk-ink": "#D4CBFB",
    "camp-berry": "#F07AA6", "camp-berry-tint": "#33161F", "camp-berry-ink": "#F9C2D6",
  },
}

/** An sRGB triple as "#RRGGBB", for the few places that need a literal (a meta tag, an image). */
export function tripleToHex(t: readonly [number, number, number]): string {
  return `#${t.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase()}`
}

/** "#3B7DDD" as an sRGB triple, [59, 125, 221]. */
export function hexToTriple(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/**
 * THE INTERACTION LAYER (INTERACTION_SPEC.md §2, approved as canonical on
 * 14 Oct 2026): how everything answers a pointer, a finger and a key, the
 * same numbers as the app's --ix-* tokens (onecamp-fe app/interaction.css).
 * lib/tailwindAppSystem.ts writes them as --ix-* on :root and .dark and builds
 * the state rules from them (interactionCss); app/sharedTokens.test.ts pins
 * every value, as the app's own sharedTokens test pins its side.
 *
 * - ease: one curve for every enter, lift and slide, (.16, 1, .3, 1) since the
 *   December refresh; easeIn for every exit; easeStd for colour; the spring for a
 *   check, a toggle or a reaction;
 * - ms (the December refresh): colour 150 (hover in and out), press 90, a card's
 *   lift 280 (a slow, soft lift rather than a flash), the settle after a press
 *   200, a popover 180, a panel 280, an entrance 420, an exit 160, and the
 *   400 ms a tip waits for a pointer;
 * - alpha: a tint is the accent (or the object's hue) at a low alpha over
 *   whatever it sits on, light and dark, in percent: hover, the quiet hover of
 *   a large row, press (also the keyboard's highlight in a list), selected, a
 *   selected thing under the pointer, a drop target, and a field's focus halo
 *   (spec D5, which clears 3:1 where the old 12 % halo did not);
 * - scale: a press (.96 for a pointer and a finger, .92 for an icon button,
 *   .99 and .985 for a card) and a dragged thing's lift (1.02);
 * - ring: the focus ring's 2 px and its 2 px offset, and a selected row's 2 px
 *   bar.
 */
export const INTERACTION = {
  ease: "cubic-bezier(0.16, 1, 0.3, 1)",
  easeIn: "cubic-bezier(0.4, 0, 1, 1)",
  easeStd: "cubic-bezier(0.4, 0, 0.2, 1)",
  spring: "cubic-bezier(0.3, 1.35, 0.5, 1)",
  ms: { colour: 150, press: 90, lift: 280, settle: 200, pop: 180, panel: 280, enter: 420, exit: 160, tipDelay: 400 },
  alpha: {
    light: { hover: 6, hoverQuiet: 4, press: 10, sel: 12, selHover: 15, drop: 8, halo: 18 },
    dark: { hover: 7, hoverQuiet: 5, press: 11, sel: 14, selHover: 17, drop: 10, halo: 22 },
  },
  scale: { press: 0.96, pressTouch: 0.96, icon: 0.92, card: 0.99, cardTouch: 0.985, lift: 1.02 },
  ring: { width: 2, offset: 2, bar: 2 },
  disabledOpacity: 0.5,
} as const

export const APP = {
  /**
   * onecamp-fe app/globals.css, @theme (the December refresh): --radius is
   * 0.625rem; xs 6, sm 8, md 10, lg 14, xl 16, 2xl 20, 3xl 24, and a pill.
   * The storefront adds the spec's two marketing radii (site.md G3): ctl 10
   * for an xl button and a segmented track, and 4xl 28 for the hero's canvas.
   */
  radius: { xs: 6, sm: 8, md: 10, ctl: 10, lg: 14, xl: 16, "2xl": 20, "3xl": 24, "4xl": 28, pill: 9999 },

  /**
   * The page's rhythm (the December refresh): every section holds this much
   * above and below its content, 72 px on a phone and 128 from sm, so two
   * sections' content sit 144 and 256 px apart. Calm outside, dense inside.
   * Drawn as the spacing steps `section` and `section-lg` (tailwind.config.ts)
   * and used by components/ui/Section.tsx.
   */
  section: { phone: 72, desktop: 128 },

  /**
   * The home hero's own sizes: its centred column (the claim, the lead, the
   * ways in and the area key) and the height of the brand wash behind its
   * top. Drawn as max-w-hero and h-hero-glow (tailwind.config.ts).
   */
  hero: { column: 1040, glow: 640 },

  /**
   * onecamp-fe app/globals.css, @theme "THE APP SCALE": size and line height
   * in px; the tracking is Inter's for the size (tracking()). The site's
   * names for the app's steps: caption is xs, small is sm, h3 is title-1.
   */
  type: {
    "3xs": [11, 14],
    "2xs": [12, 16],
    xs: [13, 18],
    sm: [14, 20],
    body: [15, 23],
    base: [16, 24],
    lg: [18, 28],
    xl: [20, 28],
    "2xl": [24, 32],
    "3xl": [30, 36],
    "4xl": [36, 40],
  },

  /**
   * The marketing scale (the December refresh, on DESIGN_V3.md §3.6): desktop,
   * tablet and phone size/line height in px, weight and tracking. One
   * confident display step, large and tight, set in Figtree at 650; then
   * almost nothing until the body, which is Inter.
   */
  marketing: {
    hero: { desktop: [68, 68], tablet: [56, 60], phone: [42, 46], weight: 650, tracking: -0.04 },
    /** An inner page's H1 (site.md G2). */
    page: { desktop: [52, 54], tablet: [44, 48], phone: [34, 40], weight: 650, tracking: -0.035 },
    h2: { desktop: [44, 46], tablet: [38, 44], phone: [32, 38], weight: 650, tracking: -0.035 },
    /** The final call to action's claim: the page's H1 size and tracking. */
    close: { desktop: [52, 54], tablet: [48, 52], phone: [36, 40], weight: 650, tracking: -0.035 },
    h3: { desktop: [22, 28], tablet: [22, 28], phone: [20, 26], weight: 650, tracking: -0.02 },
    /** A doc's, a post's and a policy's H1. */
    "title-read": { desktop: [40, 46], tablet: [36, 42], phone: [30, 36], weight: 650, tracking: -0.035 },
    lead: { desktop: [19, 30], tablet: [19, 29], phone: [18, 28], weight: 400, tracking: -0.012 },
    body: { desktop: [16, 26], tablet: [16, 26], phone: [16, 26], weight: 400, tracking: -0.011 },
    small: { desktop: [14, 20], tablet: [14, 20], phone: [14, 20], weight: 400, tracking: -0.006 },
    eyebrow: { desktop: [13, 16], tablet: [13, 16], phone: [13, 16], weight: 510, tracking: 0 },
    price: { desktop: [44, 48], tablet: [44, 48], phone: [36, 40], weight: 650, tracking: -0.035 },
    /** A mini plan card's price (site.md AU5): 28/32 at every width. */
    "price-sm": { desktop: [28, 32], tablet: [28, 32], phone: [28, 32], weight: 650, tracking: -0.021 },
  },

  /**
   * h1 to h3 take the display face, Figtree (lib/fonts.ts), at 650, with
   * the tracking their marketing step carries (the December refresh).
   */
  heading: { weight: 650 },

  /**
   * onecamp-fe app/globals.css @theme, the v3 type ROLES the app sets its
   * screens in: size and line height in px, tracking in em and weight. The
   * product scenes (components/site/showcase) draw the app with exactly
   * these, and showcase.test.ts holds their CSS to this table.
   */
  roles: {
    micro: [11, 14, 0.005, 510],
    meta: [12, 16, 0, 400],
    "ui-sm": [13, 18, -0.003, 400],
    ui: [14, 20, -0.006, 400],
    body: [15, 23, -0.009, 400],
    "body-lg": [16, 26, -0.011, 400],
    heading: [15, 20, -0.012, 590],
    "title-3": [17, 24, -0.013, 590],
    "title-2": [20, 27, -0.017, 590],
    "title-1": [24, 30, -0.019, 590],
    display: [30, 36, -0.021, 600],
    "doc-title": [32, 38, -0.021, 600],
  } as Record<string, readonly [number, number, number, number]>,

  /**
   * onecamp-fe app/globals.css body: Inter's optical sizes, cv11 ss01 ss03,
   * no optimizeLegibility (it ran words together on Linux at 1x), and a word
   * gap that gives back what the tracking takes.
   */
  text: { featureSettings: '"cv11", "ss01", "ss03"', wordSpacing: "0.01em" },

  /**
   * onecamp-fe components/ui/button.tsx, buttonVariants (design v3): height,
   * horizontal padding and text size in px. The site's sm is the app's sm,
   * md the app's default, lg and xl the app's. Below md, md and up reach 44px
   * for a finger, as the app's fields do.
   */
  button: {
    sizes: {
      sm: { height: 28, paddingX: 10, text: "xs", phoneHeight: 28 },
      md: { height: 32, paddingX: 12, text: "xs", phoneHeight: 44 },
      lg: { height: 40, paddingX: 16, text: "sm", phoneHeight: 44 },
      xl: { height: 46, paddingX: 20, text: "body", phoneHeight: 46 },
    },
    weight: 510,
    /** Every button is a pill (the omamo.app-style pass). */
    radius: "pill",
    disabledOpacity: INTERACTION.disabledOpacity,
    /** Primary hover: the accent mixed 92% with black. */
    hoverMix: 92,
    /**
     * Primary press: the accent mixed 86% with black (INTERACTION_SPEC.md §4).
     * Every button also scales on a press, .98 for a pointer and .96 for a
     * finger, from INTERACTION.scale: the half-pixel drop it replaces was the
     * site's only answer to a press, and hardly one (storefront audit G20).
     */
    pressMix: 86,
    /** Every button: a 2px accent ring 2px off (§3.11). */
    focus: { width: 2, offset: 2 },
    /** The primary's inner highlight and tinted drop, light and dark (§3.8). */
    primaryShadow: {
      light: "inset 0 1px 0 rgb(255 255 255 / 0.2), inset 0 -1px 0 rgb(0 0 0 / 0.08), 0 0 0 1px color-mix(in oklab, rgb(var(--brand)) 82%, black), 0 1px 2px rgb(16 18 26 / 0.18), 0 2px 6px -2px color-mix(in oklab, rgb(var(--brand)) 45%, transparent)",
      dark: "inset 0 1px 0 rgb(255 255 255 / 0.3), inset 0 -1px 0 rgb(0 0 0 / 0.12), 0 0 0 1px color-mix(in oklab, rgb(var(--brand)) 70%, black), 0 2px 8px -2px color-mix(in oklab, rgb(var(--brand)) 35%, transparent)",
    },
  },

  /**
   * onecamp-fe components/ui/input.tsx (field-surface in globals.css): 44px
   * and 16px text on a phone, 32px and 14px from md; the raised surface at
   * e1 with no border. On focus (and while a select is open) the spec's D5:
   * a full-strength 1px accent ring and a 4px halo at --ix-halo-a (18%, 22%
   * in dark). The 50% ring it replaces measured 2.1:1 light and 2.6:1 dark,
   * under the 3:1 an indicator needs (storefront audit G18).
   */
  // The storefront draws its forms (/buy, /account) at 40px from md (site.md S10).
  field: { height: 40, phoneHeight: 44, paddingX: 10, text: "sm", phoneText: "base", radius: "md", halo: 4, disabledOpacity: 0.7 },

  /** onecamp-fe app/globals.css @utility chip: 22px, r6, 12/510, the hover overlay in a hairline. */
  chip: { height: 22, paddingX: 8, text: "2xs", weight: 510, radius: "sm" },

  /** onecamp-fe cards (design v3): r12 at e1, no border. */
  card: { radius: "lg", elevation: "e1" },

  /** DESIGN_V3 §3.10 Kbd: 18px, r4, 11/510, on the sheet with a line-2 ring and a 1px bottom inset. */
  kbd: { height: 18, paddingX: 5, text: "3xs", weight: 510, radius: "xs" },

  /** DESIGN_V3 §3.10 Checkbox: 16px r5 with an inset 1.5px line-3 ring; moss with a white tick when checked. */
  check: { size: 16, radius: 5, ring: 1.5 },

  /**
   * onecamp-fe app/globals.css @theme MOTION (the December refresh): press 90, pop
   * 180, a lift 280, a panel 280, spring 220, an entrance 420 ("page", its
   * old name, stays as its alias) and an exit 160. A colour change ("hover")
   * and the curves are the interaction layer's, read from INTERACTION, never
   * retyped.
   */
  motion: {
    duration: INTERACTION.ms.colour,
    ease: INTERACTION.ease,
    easeIn: INTERACTION.easeIn,
    easeStd: INTERACTION.easeStd,
    easeInOut: "cubic-bezier(0.65, 0, 0.35, 1)",
    spring: INTERACTION.spring,
    durations: {
      press: INTERACTION.ms.press,
      hover: INTERACTION.ms.colour,
      pop: INTERACTION.ms.pop,
      lift: INTERACTION.ms.lift,
      panel: INTERACTION.ms.panel,
      spring: 220,
      enter: INTERACTION.ms.enter,
      page: INTERACTION.ms.enter,
      exit: INTERACTION.ms.exit,
    },
  },

  /** How everything answers a pointer, a finger and a key (INTERACTION, above APP). */
  interaction: INTERACTION,

  /** onecamp-fe public/logo.svg: a bare ring, no tile, one literal colour in both themes. */
  logo: { viewBox: 512, r: 176, stroke: 56, colour: "#c84f00" },

  /** onecamp-fe components/navigationBar/desktop/desktopNavigationTopBar.tsx: h-12 on the frame. */
  topBar: { height: 48 },

  /** onecamp-fe app/globals.css: one rendered 1.25px stroke whatever the size (stroke-width = 30 / size). */
  icon: { renderedStroke: 1.25 },

  /** The storefront's gradient ring (site.md S1 and the mocks): the logo in the campfire, sun-orange to ember. */
  logoGradient: ["#FF8A00", "#FF3D00"],
} as const

export type TypeStep = keyof typeof APP.type
