import { Inter, JetBrains_Mono } from "next/font/google";
import localFont from "next/font/local";

/**
 * Inter for text (design v3): a variable font with its optical-size axis, so
 * every size takes its own cut. Headings, prices and the wordmark are Figtree
 * (fontFigtree, below).
 */
export const fontSans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
  axes: ["opsz"],
  // next/font's own fallback is a copy of Arial sized to match, which Android
  // and most Linux machines cannot load. With nothing after it, text set by
  // this class (the <body>) fell to the browser's serif until Inter arrived,
  // then jumped. Roboto (Android) and Liberation Sans (Linux) come next, sized
  // to Inter the same way (@font-face in app/globals.css), so text set in them
  // keeps its line breaks when Inter lands. Written out, as next/font reads
  // only literals. JetBrains Mono is used only through its variable, which
  // every stack follows with these same families.
  fallback: ["Inter Fallback Roboto", "Inter Fallback Liberation", "ui-sans-serif", "system-ui", "sans-serif"],
});

/** Code, keys, identifiers and timestamps. Never eyebrows. */
export const fontMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
  weight: ["400", "500"],
  // Not preloaded: mono sets the record's data and code, never above the
  // fold, and its 31 kB preload competed with the hero image, the phone's
  // LCP (site.md §19).
  preload: false,
  // Its stand-ins are monospace faces sized to it (@font-face in
  // app/globals.css), not next/font's Arial scaled up, which breaks columns.
  adjustFontFallback: false,
  fallback: ["JetBrains Mono Fallback", "JetBrains Mono Fallback DejaVu", "ui-monospace", "monospace"],
});

/**
 * THE RUPEE SIGN, ON ITS OWN. Inter draws ₹, but Google Fonts files it in its
 * latin-ext subset (85 kB), so every page with a price downloaded it just to
 * draw one character, at the highest priority, before a phone could finish
 * the hero. This file holds that one glyph (about 1 kB, cut from the same
 * font, wght axis kept), and it comes first in the stacks (tailwind.config.ts, globals.css)
 * with a unicode-range of U+20B9 alone: the browser asks it for ₹ and
 * nothing else, so it never needs latin-ext.
 *
 * Preloaded, because it is tiny and must be there before the first ₹ is
 * drawn: a face still loading lets the browser fall through to the next one
 * in the stack, which is latin-ext again. No fallback face either, which
 * next/font would otherwise add without a unicode-range and so put Arial in
 * front of Inter for every character.
 */
export const fontRupee = localFont({
  src: "./font-files/inter-rupee.woff2",
  variable: "--font-rupee",
  weight: "100 900",
  display: "swap",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+20B9" }],
});

/**
 * THE DISPLAY FACE: Figtree, for every H1 to H3, the prices and the wordmark
 * (globals.css, tailwind.config.ts font-display). Body text stays Inter. A
 * variable font, weights 400 to 800, latin only (about 20 kB), in the repo
 * with its licence (font-files/OFL-Figtree.txt): next/font/local serves it
 * from the site, so no font host is asked at runtime, and the build fetches
 * nothing for it. Headings set it at 650.
 *
 * Its stand-ins while it loads are sized to it (@font-face in globals.css),
 * so a heading breaks its lines where Figtree will and nothing below it moves
 * when it lands: Inter where it is installed, then Arial (Windows, Apple),
 * Roboto (Android) and Liberation Sans (Linux). next/font's own fallback
 * would be Arial alone, ahead of them all.
 */
export const fontFigtree = localFont({
  src: "./font-files/figtree-latin.woff2",
  variable: "--font-figtree",
  weight: "400 800",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Figtree Fallback Inter", "Figtree Fallback Arial", "Figtree Fallback Roboto", "Figtree Fallback Liberation", "ui-sans-serif", "system-ui", "sans-serif"],
});
