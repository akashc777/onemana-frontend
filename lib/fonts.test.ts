import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// next/font is compiled by Next, so the loaders cannot run here; the source is
// what can be checked. next/font's own fallback is a copy of Arial, missing on
// Android and most Linux machines, and its class sets nothing after it: text
// set by the class alone falls to the browser's default serif while the font
// loads, then jumps when it lands.
const fonts = readFileSync(join(__dirname, "fonts.ts"), "utf8");

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.tsx?$/.test(name) && !/\.test\./.test(name) ? [path] : [];
  });
}

function loader(name: string): string {
  const start = fonts.indexOf(`export const ${name} =`);
  expect(start).toBeGreaterThan(-1);
  return fonts.slice(start, fonts.indexOf("});", start));
}

describe("fonts", () => {
  it("ends Inter's class in a generic family, since the body is set with it", () => {
    expect(loader("fontSans")).toMatch(/fallback: \[[^\]]*"sans-serif"\]/);
  });

  // Unsized, Roboto (Android) and Liberation Sans (Linux) set text about 7%
  // narrower than Inter, so lines rewrapped when Inter landed: CLS 0.0575 on
  // /pricing in a phone Lighthouse run. Each stand-in is sized by next/font's
  // own formula on Next's metrics table, recomputed here so the CSS can't drift.
  it("puts Inter's sized stand-ins for Android and Linux before the generic families", () => {
    expect(loader("fontSans")).toMatch(/fallback: \["Inter Fallback Roboto", "Inter Fallback Liberation", "ui-sans-serif"/);
    const css = readFileSync(join(__dirname, "../app/globals.css"), "utf8");
    const m = JSON.parse(readFileSync(join(__dirname, "../node_modules/next/dist/server/capsize-font-metrics.json"), "utf8"));
    const pct = (v: number) => `${(v * 100).toFixed(2)}%`;
    for (const [family, metrics] of [["Inter Fallback Roboto", m.roboto], ["Inter Fallback Liberation", m.arial]] as const) {
      const face = new RegExp(`@font-face \\{\\s*font-family: "${family}";([^}]*)\\}`).exec(css)?.[1] ?? "";
      expect(face, family).toContain("src: local(");
      const s = (m.inter.xWidthAvg / m.inter.unitsPerEm) / (metrics.xWidthAvg / metrics.unitsPerEm);
      expect(face, family).toContain(`size-adjust: ${pct(s)};`);
      expect(face, family).toContain(`ascent-override: ${pct(m.inter.ascent / (m.inter.unitsPerEm * s))};`);
      expect(face, family).toContain(`descent-override: ${pct(Math.abs(m.inter.descent) / (m.inter.unitsPerEm * s))};`);
    }
  });

  // JetBrains Mono's stand-ins: monospace faces sized the same way. DejaVu Sans
  // Mono is not in Next's table; its advance (1233 of 2048) was read from the
  // font file.
  it("gives JetBrains Mono sized monospace stand-ins instead of a scaled Arial", () => {
    expect(loader("fontMono")).toContain("adjustFontFallback: false");
    expect(loader("fontMono")).toMatch(/fallback: \["JetBrains Mono Fallback", "JetBrains Mono Fallback DejaVu", "ui-monospace", "monospace"\]/);
    const css = readFileSync(join(__dirname, "../app/globals.css"), "utf8");
    const m = JSON.parse(readFileSync(join(__dirname, "../node_modules/next/dist/server/capsize-font-metrics.json"), "utf8"));
    const jb = m.jetBrainsMono;
    const pct = (v: number) => `${(v * 100).toFixed(2)}%`;
    for (const [family, width] of [["JetBrains Mono Fallback", m.courierNew.xWidthAvg / m.courierNew.unitsPerEm], ["JetBrains Mono Fallback DejaVu", 1233 / 2048]] as const) {
      const face = new RegExp(`@font-face \\{\\s*font-family: "${family}";([^}]*)\\}`).exec(css)?.[1] ?? "";
      expect(face, family).toContain("src: local(");
      const s = jb.xWidthAvg / jb.unitsPerEm / width;
      expect(face, family).toContain(`size-adjust: ${pct(s)};`);
      expect(face, family).toContain(`ascent-override: ${pct(jb.ascent / (jb.unitsPerEm * s))};`);
      expect(face, family).toContain(`descent-override: ${pct(Math.abs(jb.descent) / (jb.unitsPerEm * s))};`);
    }
  });

  // Display (the December refresh): Figtree for every H1 to H3, the prices and the
  // wordmark; body text stays Inter. The file is in the repo and next/font/local
  // serves it from the site, so no font host is asked at runtime and the build
  // fetches nothing for it.
  it("loads Figtree from the repo for display, weights 400 to 800, with its licence beside it", () => {
    const face = loader("fontFigtree")
    expect(fonts).not.toMatch(/Figtree[^\n]*from "next\/font\/google"/)
    expect(face).toMatch(/^export const fontFigtree = localFont\(\{/)
    expect(face).toContain('src: "./font-files/figtree-latin.woff2"')
    expect(face).toContain('variable: "--font-figtree"')
    expect(face).toContain('weight: "400 800"')
    expect(face).toContain('display: "swap"')
    expect(face).toContain("adjustFontFallback: false")
    const file = readFileSync(join(__dirname, "font-files/figtree-latin.woff2"))
    expect(file.subarray(0, 4).toString("latin1")).toBe("wOF2")
    expect(file.length).toBe(20156)
    const licence = readFileSync(join(__dirname, "font-files/OFL-Figtree.txt"), "utf8")
    expect(licence).toContain("Copyright 2022 The Figtree Project Authors (https://github.com/erikdkennedy/figtree)")
    expect(licence).toContain("SIL OPEN FONT LICENSE Version 1.1")
    expect(licence).toContain("5) The Font Software, modified or unmodified, in part or in whole,")
    const layout = readFileSync(join(__dirname, "../app/layout.tsx"), "utf8")
    expect(layout).toContain("${fontFigtree.variable}")
  })

  // While Figtree loads, a heading is set in a stand-in sized to it, so its
  // lines break where Figtree's will and nothing below moves when it lands.
  // Inter first, where it is installed, sized by Inter 4's metrics (the cut
  // Google Fonts serves; Next's table here still has Inter 3's 2816-unit
  // ones); then Arial (Windows, Apple), Roboto (Android) and Liberation Sans
  // (Linux), from Next's table. Figtree's own metrics are Next's too.
  it("puts Figtree's sized stand-ins, Inter first, before the generic families", () => {
    expect(loader("fontFigtree")).toMatch(/fallback: \["Figtree Fallback Inter", "Figtree Fallback Arial", "Figtree Fallback Roboto", "Figtree Fallback Liberation", "ui-sans-serif", "system-ui", "sans-serif"\]/)
    const css = readFileSync(join(__dirname, "../app/globals.css"), "utf8")
    const m = JSON.parse(readFileSync(join(__dirname, "../node_modules/next/dist/server/capsize-font-metrics.json"), "utf8"))
    const fig = m.figtree
    expect([fig.ascent, fig.descent, fig.lineGap, fig.unitsPerEm, fig.xWidthAvg]).toEqual([950, -250, 0, 1000, 449])
    const inter4 = { ascent: 1984, descent: -494, unitsPerEm: 2048, xWidthAvg: 978 }
    const pct = (v: number) => `${(v * 100).toFixed(2)}%`
    const faceOf = (family: string) => new RegExp(`@font-face \\{\\s*font-family: "${family}";([^}]*)\\}`).exec(css)?.[1] ?? ""
    for (const [family, metrics] of [["Figtree Fallback Inter", inter4], ["Figtree Fallback Arial", m.arial], ["Figtree Fallback Roboto", m.roboto], ["Figtree Fallback Liberation", m.arial]] as const) {
      const face = faceOf(family)
      expect(face, family).toContain("src: local(")
      const s = fig.xWidthAvg / fig.unitsPerEm / (metrics.xWidthAvg / metrics.unitsPerEm)
      expect(face, family).toContain(`size-adjust: ${pct(s)};`)
      expect(face, family).toContain(`ascent-override: ${pct(fig.ascent / (fig.unitsPerEm * s))};`)
      expect(face, family).toContain(`descent-override: ${pct(Math.abs(fig.descent) / (fig.unitsPerEm * s))};`)
      expect(face, family).toContain("line-gap-override: 0%;")
    }
    const inter = faceOf("Figtree Fallback Inter")
    expect(inter).toContain('local("Inter")')
    for (const v of ["size-adjust: 94.02%;", "ascent-override: 101.04%;", "descent-override: 26.59%;"]) expect(inter).toContain(v)
  })

  it("gives every font whose class is used on an element a generic fallback", () => {
    const root = join(__dirname, "..");
    const used = new Set<string>();
    for (const file of [...sources(join(root, "app")), ...sources(join(root, "components"))]) {
      for (const m of readFileSync(file, "utf8").matchAll(/\b(font[A-Z]\w*)\.className\b/g)) used.add(m[1]);
    }
    for (const name of used) expect(loader(name)).toMatch(/fallback: \[[^\]]*"(sans-serif|serif|monospace)"\]/);
  });
});
