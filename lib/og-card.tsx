import type { ReactNode } from "react";
import { site } from "@/lib/site";
import { ALPHA, APP, AVATAR, CAMP, SHARED, tripleToHex } from "@/lib/appSystem";

export const OG_SIZE = { width: 1200, height: 630 };

/**
 * Bump when the card design changes so social caches refetch: Slack,
 * LinkedIn and X cache a card by its address, so a new design at an
 * unchanged address keeps showing the old one.
 *
 * 8: the site's object world (December 2026): the pale blue floor, a box
 * in its drawer's paint standing on it with a real piece of the page inside,
 * Figtree in ink, the address on the dark plate. No wash, orbit or chips.
 */
export const OG_IMAGE_VERSION = "8";

export const OG_TITLE = `${site.name} · Team chat, docs, tasks and calls on your own server`;
export const OG_DESCRIPTION =
  "Like Slack, Notion and Zoom in one app, running on your own server. AI agents that can only do what you can, with every action logged. Free for up to 25 people.";

/** The home page's card, in words: what it says and what it shows. */
export const HOME_HEADLINE = "Your team's chat, docs and calls, on a server you own.";
export const HOME_LINE = "AI agents that can only do what you can. Free for up to 25 people.";
export const OG_ALT = `${HOME_HEADLINE} A small server with seven painted drawers: chat, calls, docs, projects, calendar, tables and agents.`;

export const defaultOgImages = [
  {
    url: `/opengraph-image?v=${OG_IMAGE_VERSION}`,
    width: 1200,
    height: 630,
    alt: OG_ALT,
    type: "image/png" as const,
  },
];

export const defaultTwitterImages = [`/twitter-image?v=${OG_IMAGE_VERSION}`];

const hex = tripleToHex;
const over = (rgb: readonly [number, number, number], a: number) => hex([0, 1, 2].map((i) => 255 - (255 - rgb[i]!) * a) as [number, number, number]);

/**
 * The palette, as satori needs it (literal colours, no CSS variables): the
 * page's ground and inks from the one table (lib/appSystem.ts), and the hero
 * object's materials as components/site/objects/objects.css paints them in
 * the light theme: the pale blue floor, the warm casing, the dark plate.
 */
export const OG = {
  page: hex(SHARED.light.background!),
  text: hex(SHARED.light.foreground!),
  text2: hex(SHARED.light["muted-foreground"]!),
  line: over(ALPHA.light.line![0], ALPHA.light.line![1]),
  floor: "#cbdcf8",
  floorShade: "#aebfdf",
  casing: "#f0eee8",
  casingEdge: "#d4d0c6",
  lid: "#fdfcfa",
  plate: "#16171b",
  plateEdge: "#000000",
  paper: "#f8f1e0",
  paperLine: "#d9d3c5",
  tick: "#8d877a",
  cable: "#e8590c",
  camp: Object.fromEntries(
    (["sky", "moss", "sun", "dusk", "berry", "lake"] as const).map((h) => [h, { strong: CAMP.light[`camp-${h}`]!, a1: AVATAR[`camp-${h}-a1`]!, a2: AVATAR[`camp-${h}-a2`]! }]),
  ) as Record<"sky" | "moss" | "sun" | "dusk" | "berry" | "lake", { strong: string; a1: string; a2: string }>,
} as const;

/**
 * The drawers' paint (components/site/objects/parts.tsx PAINT and the
 * [data-paint] rules of objects.css): the face, the shade under it, and the
 * words on it, white everywhere but on the calendar's yellow.
 */
export const PAINT = {
  chat: { face: "#2d6dcc", shade: "#2053a2", on: "#ffffff" },
  calls: { face: "#cb376b", shade: "#a22852", on: "#ffffff" },
  docs: { face: "#7358d6", shade: "#5640ab", on: "#ffffff" },
  projects: { face: "#217f48", shade: "#186037", on: "#ffffff" },
  calendar: { face: "#f4bd2f", shade: "#c8930f", on: "#16171b" },
  tables: { face: "#0a7b87", shade: "#065d67", on: "#ffffff" },
  agents: { face: "#454fc4", shade: "#313a98", on: "#ffffff" },
  orange: { face: "#c2410c", shade: "#8f2f08", on: "#ffffff" },
  plate: { face: "#1d1f25", shade: "#0c0d10", on: "#ffffff" },
} as const;

export type Paint = keyof typeof PAINT;

/** The seven areas' drawers, top to bottom, as lib/areas.ts lists them. */
export const DRAWERS: { label: string; paint: Paint }[] = [
  { label: "Chat", paint: "chat" },
  { label: "Calls", paint: "calls" },
  { label: "Docs", paint: "docs" },
  { label: "Projects", paint: "projects" },
  { label: "Calendar", paint: "calendar" },
  { label: "Tables", paint: "tables" },
  { label: "Agents", paint: "agents" },
];

/** A camp hue's paint: the area that wears it; the agent's indigo is the agents' drawer; anything else the dark plate. */
export function paintFor(hue: string): Paint {
  const byHue: Record<string, Paint> = { sky: "chat", berry: "calls", dusk: "docs", moss: "projects", sun: "calendar", lake: "tables", agent: "agents" };
  return byHue[hue] ?? "plate";
}

/** The logo: the ring in its own gradient, as the nav draws it (components/ui/v3 LogoRing). */
export function OgLogo({ size = 48 }: { size?: number }) {
  const [a, b] = APP.logoGradient;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <defs>
        <linearGradient id="og-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="8" stroke="url(#og-ring)" strokeWidth="4" />
    </svg>
  );
}

/** A person: white initials on the hue's avatar colours, as the site draws an author. */
export function OgFace({ initials, hue, size = 32 }: { initials: string; hue: keyof typeof OG.camp; size?: number }) {
  const c = OG.camp[hue];
  return (
    <div style={{ width: size, height: size, borderRadius: 999, display: "flex", alignItems: "center", justifyContent: "center", backgroundImage: `linear-gradient(140deg, ${c.a1}, ${c.a2})`, color: "white", fontSize: Math.round(size * 0.375), fontWeight: 600 }}>
      {initials}
    </div>
  );
}

/** Where every piece stands: the floor's line, and its base on the floor. */
export const FLOOR_TOP = 468;
export const BASE = 556;

/**
 * A box in a drawer's paint, standing on the floor with its base at BASE:
 * a lid in the paint's shade, the painted front, and the casing's flat cast
 * on the floor under it (no blur, which is slow to draw). Its words are the
 * paint's own (white, ink on the calendar's yellow).
 */
export function OgBox({ paint, x, w, h, pad = 24, children }: { paint: Paint; x: number; w: number; h: number; pad?: number; children: ReactNode }) {
  const p = PAINT[paint];
  const top = BASE - h;
  return (
    <>
      <div style={{ position: "absolute", left: x - 10, top: BASE - 10, width: w + 34, height: 22, borderRadius: 999, background: OG.floorShade, display: "flex" }} />
      <div style={{ position: "absolute", left: x + 14, top: top - 12, width: w - 28, height: 24, borderRadius: "14px 14px 0 0", background: p.shade, display: "flex" }} />
      <div style={{ position: "absolute", left: x, top, width: w, height: h, borderRadius: 22, background: p.face, borderBottom: `5px solid ${p.shade}`, color: p.on, display: "flex", flexDirection: "column", padding: pad }}>
        {children}
      </div>
    </>
  );
}

/** The site's server: the warm casing with the seven drawers in their paint, one pulled out, and the orange cable to the floor. */
export function OgDrawers({ x = 712, w = 404, open = "chat" }: { x?: number; w?: number; open?: Paint }) {
  const drawer = 42;
  const gap = 8;
  const pad = 20;
  const h = DRAWERS.length * drawer + (DRAWERS.length - 1) * gap + pad * 2;
  const top = BASE - h;
  return (
    <>
      <svg width={260} height={140} viewBox="0 0 260 140" style={{ position: "absolute", left: x + w - 60, top: BASE - 120 }}>
        <path d="M20 30 C 90 30, 70 110, 150 104 S 230 88, 262 96" fill="none" stroke={OG.cable} strokeWidth={11} strokeLinecap="round" />
      </svg>
      <div style={{ position: "absolute", left: x - 12, top: BASE - 10, width: w + 40, height: 22, borderRadius: 999, background: OG.floorShade, display: "flex" }} />
      <div style={{ position: "absolute", left: x, top, width: w, height: h, borderRadius: 26, background: OG.casing, border: `2px solid ${OG.casingEdge}`, borderTop: `6px solid ${OG.lid}`, display: "flex", flexDirection: "column", padding: pad - 2, gap }}>
        {DRAWERS.map((d) => {
          const p = PAINT[d.paint];
          const out = d.paint === open;
          return (
            <div key={d.label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: drawer, marginLeft: out ? 18 : 0, marginRight: out ? -40 : 0, padding: "0 12px 0 18px", borderRadius: 10, background: p.face, borderBottom: `4px solid ${p.shade}`, color: p.on, fontFamily: "Figtree", fontSize: 20, fontWeight: 700 }}>
              {d.label}
              <div style={{ width: 18, height: 18, borderRadius: 999, background: p.shade, display: "flex" }} />
            </div>
          );
        })}
      </div>
    </>
  );
}

/** A sheet of paper inside a box: rows with a tick square, words and an optional note on the right. */
export function OgSheet({ rows, paint, done = 0 }: { rows: { text: string; note?: string }[]; paint: Paint; done?: number }) {
  const p = PAINT[paint];
  return (
    <div style={{ display: "flex", flexDirection: "column", padding: "6px 18px", borderRadius: 12, background: OG.paper, color: OG.text }}>
      {rows.map((r, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 14, height: 46, borderTop: i ? `2px solid ${OG.paperLine}` : "none" }}>
          <div style={{ width: 20, height: 20, flexShrink: 0, borderRadius: 6, background: i < done ? p.face : OG.paper, border: `2.5px solid ${i < done ? p.face : OG.tick}`, display: "flex" }} />
          <div style={{ display: "flex", flexGrow: 1, fontSize: 20, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.text}</div>
          {r.note ? <div style={{ display: "flex", flexShrink: 0, fontSize: 17, color: OG.text2 }}>{r.note}</div> : null}
        </div>
      ))}
    </div>
  );
}

/** Trim words to a sane length for the card (satori has no line clamp). */
export function clampTitle(t: string, max = 110): string {
  const s = (t || "").trim();
  return s.length > max ? s.slice(0, max - 1).trimEnd() + "…" : s;
}

/** The title's size by its length, so it fits the 570px column in at most five lines. */
export function titleSize(len: number): number {
  if (len <= 22) return 76;
  if (len <= 40) return 64;
  if (len <= 64) return 54;
  if (len <= 90) return 46;
  return 40;
}

export interface ShareCardProps {
  title: string;
  /** One line under the title. */
  line?: string;
  /** What kind of page it is, beside the name ("Docs", "Pricing"). */
  kind?: string;
  /** The page's address after onemana.dev, on the dark plate. */
  path?: string;
  /** Under the title: who wrote it and when. */
  byline?: ReactNode;
  /** The piece of the page standing on the floor at the right. */
  piece: ReactNode;
}

/**
 * Every share card: the page's ground over the pale blue floor, the logo and
 * the name, the title in Figtree in ink, one line, the address on the dark
 * plate standing on the floor, and one real piece of the page standing beside
 * it. Satori needs `display: flex` on every element with children.
 */
export function ShareCard({ title, line, kind, path = "", byline, piece }: ShareCardProps) {
  const t = clampTitle(title);
  const fs = titleSize(t.length);
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", overflow: "hidden", background: OG.page, fontFamily: "Inter", color: OG.text }}>
      <div style={{ position: "absolute", left: 0, top: FLOOR_TOP, width: 1200, height: 630 - FLOOR_TOP, background: OG.floor, display: "flex" }} />
      {piece}
      <div style={{ position: "absolute", left: 72, top: 54, width: 580, display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: "Figtree", fontSize: 30, fontWeight: 700, letterSpacing: "-0.02em" }}>
          <OgLogo size={40} />
          {site.name}
          {kind ? <span style={{ display: "flex", marginLeft: 6, color: OG.text2, fontWeight: 600 }}>{kind}</span> : null}
        </div>
        <div style={{ display: "flex", marginTop: 34, fontFamily: "Figtree", fontSize: fs, fontWeight: 700, lineHeight: 1.04, letterSpacing: "-0.03em", color: OG.text, maxWidth: 570 }}>{t}</div>
        {line ? <div style={{ display: "flex", marginTop: 18, fontSize: 24, lineHeight: 1.35, color: OG.text2, maxWidth: 540 }}>{clampTitle(line, 96)}</div> : null}
        {byline ? <div style={{ display: "flex", marginTop: 22 }}>{byline}</div> : null}
      </div>
      <div style={{ position: "absolute", left: 72, top: BASE - 44, display: "flex", alignItems: "center", gap: 18 }}>
        <div style={{ display: "flex", padding: "10px 18px", borderRadius: 12, background: OG.plate, borderBottom: `4px solid ${OG.plateEdge}`, color: "white", fontSize: 22, fontWeight: 600 }}>onemana.dev{path}</div>
      </div>
    </div>
  );
}

/** The home page's card: its headline beside the server with the seven drawers. */
export function OgCard() {
  return <ShareCard title={HOME_HEADLINE} line={HOME_LINE} piece={<OgDrawers />} />;
}
