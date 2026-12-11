import type { CampHue } from "@/lib/campHue";
import { OG, OgFace, OgLogo } from "@/lib/og-card";
import { CAMP } from "@/lib/appSystem";
import { hueFor } from "@/lib/campHue";
import { site } from "@/lib/site";
import { iconShapes, type IconName, type IconShape } from "@/components/ui/icons";

// Shared 1200x630 social card for the per-post and per-guide OG images, in the
// site card's language (lib/og-card.tsx): the page's ground, the logo, the
// words at weight 600 and the post's topic or the guide's group as a chip in
// its hue. The right of the card says what the page is about, in a picture:
// a guide's group mark (the icon the docs index draws for it) large on its
// hue's gradient, inside the logo's rings, with a small "Docs" label; a post's
// cover, the screenshot it opens with; or, for a post without one, its topic's
// mark. It used to be an empty gradient panel, so on X, which shows only the
// image, every guide's card looked the same.
//
// Rendered by the per-slug opengraph-image routes via next/og ImageResponse,
// so every element uses explicit `display: flex` (a Satori requirement).

export const OG_POST_SIZE = { width: 1200, height: 630 };

/** The most a card may weigh: WhatsApp shows no picture for one over 300 KB. */
export const CARD_MAX_BYTES = 290_000;

/**
 * Bump when the card's design changes, so social caches fetch it again (the
 * pages put it in the image's address, with when the page last changed).
 * 8: the page's mark or cover in the right panel; an agent topic in the
 * agent's indigo and a topic that is no area in ink, not sky.
 */
export const POST_CARD_VERSION = "8";

/** A hue a card can wear: a camp hue, the agent's indigo, or neutral ink (design v3.1). */
export type CardHue = CampHue | "agent" | "ink";

interface CardPalette {
  /** Dots, rings and the chip's dot. */
  strong: string;
  /** The chip and the panel. */
  tint: string;
  /** The chip's words. */
  ink: string;
  /** The mark's gradient, as the site draws a face or the agent's square. */
  a1: string;
  a2: string;
  /** The icon on the mark. */
  glyph: string;
  /** The panel's light, as a hex alpha on `strong`. */
  glow: string;
}

export function cardPalette(hue: CardHue): CardPalette {
  if (hue === "agent") return { strong: OG.agent.a1, tint: OG.agent.tint, ink: OG.agent.ink, a1: OG.agent.a1, a2: OG.agent.a2, glyph: "white", glow: "55" };
  // Ink lights its paper only faintly: a strong grey glow read as smoke.
  if (hue === "ink") return { strong: OG.text2, tint: OG.paper, ink: OG.text, a1: OG.text2, a2: OG.text, glyph: "white", glow: "1f" };
  // Sun's avatar gradient is made for white initials and reads as brown at
  // this size, so its mark runs from the bright sun to the strong cut, with
  // the icon in sun's ink: yellow that reads as yellow.
  if (hue === "sun") return { ...OG.camp.sun, a1: CAMP.dark["camp-sun"]!, a2: OG.camp.sun.strong, glyph: OG.camp.sun.ink, glow: "55" };
  return { ...OG.camp[hue], glyph: "white", glow: "55" };
}

/** Trim a title to a sane length for the card (Satori has no real clamp). */
export function clampTitle(t: string, max = 110): string {
  const s = (t || "").trim();
  return s.length > max ? s.slice(0, max - 1).trimEnd() + "…" : s;
}

/** Scale the title down as it gets longer so it always fits the card. */
function titleFontSize(len: number, narrow: boolean): number {
  if (len <= 36) return narrow ? 62 : 70;
  if (len <= 60) return narrow ? 52 : 60;
  if (len <= 84) return narrow ? 44 : 50;
  return narrow ? 38 : 42;
}

/** An icon from the site's set, drawn as the card needs it: a literal colour and a stroke that scales. */
function CardIcon({ name, size, colour, stroke = 1.6 }: { name: IconName; size: number; colour: string; stroke?: number }) {
  const draw = (s: IconShape, i: number) => {
    switch (s[0]) {
      case "path":
        return <path key={i} d={s[1]} />;
      case "circle":
        return <circle key={i} cx={s[1]} cy={s[2]} r={s[3]} />;
      case "rect":
        return <rect key={i} x={s[1]} y={s[2]} width={s[3]} height={s[4]} rx={s[5]} />;
      case "fill":
        return <path key={i} d={s[1]} fill={colour} stroke="none" />;
      case "dot":
        return <circle key={i} cx={s[1]} cy={s[2]} r={s[3]} fill={colour} stroke="none" />;
    }
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={colour} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      {iconShapes(name).map(draw)}
    </svg>
  );
}

/** The panel's centre, in the visible part of it (x 760 to the card's edge). */
const CX = 984;
const CY = 292;

/** The logo's rings around the mark, in the mark's hue, with a few dots on them (the site card's orbit). */
function MarkRings({ c }: { c: CardPalette }) {
  const ring = (r: number, style: "solid" | "dashed", alpha: string) => (
    <div
      key={r}
      style={{
        position: "absolute",
        left: CX - r,
        top: CY - r,
        width: r * 2,
        height: r * 2,
        borderRadius: 9999,
        border: `2px ${style} ${c.strong}${alpha}`,
        display: "flex",
      }}
    />
  );
  const dot = (x: number, y: number, size: number, colour: string) => (
    <div key={`${x},${y}`} style={{ position: "absolute", left: CX + x - size / 2, top: CY + y - size / 2, width: size, height: size, borderRadius: 999, background: colour, display: "flex" }} />
  );
  return (
    <>
      {ring(132, "solid", "33")}
      {ring(192, "dashed", "59")}
      {ring(252, "solid", "26")}
      {dot(136, -136, 18, c.strong)}
      {dot(-178, 72, 12, c.strong)}
      {dot(60, 245, 14, `${c.strong}99`)}
      {dot(-96, -165, 10, OG.page)}
    </>
  );
}

/** The page's mark: its icon, white on its hue's gradient, in the rings, and what kind of page it is under it. */
function Mark({ c, icon, initial, label }: { c: CardPalette; icon: IconName | null; initial?: string; label: string }) {
  const tile = 184;
  const plate = tile + 32;
  return (
    <>
      <MarkRings c={c} />
      {/* A white plate under the mark, with a hairline: lift without a blurred
          shadow, which tripled the card's render time. */}
      <div
        style={{
          position: "absolute",
          left: CX - plate / 2,
          top: CY - plate / 2,
          width: plate,
          height: plate,
          borderRadius: 72,
          background: OG.page,
          border: `1.5px solid ${OG.line}`,
          display: "flex",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: CX - tile / 2,
          top: CY - tile / 2,
          width: tile,
          height: tile,
          borderRadius: 56,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundImage: `linear-gradient(140deg, ${c.a1}, ${c.a2})`,
          color: c.glyph,
          fontSize: 96,
          fontWeight: 600,
        }}
      >
        {icon ? <CardIcon name={icon} size={108} colour={c.glyph} /> : (initial || "·").slice(0, 1).toUpperCase()}
      </div>
      {/* What the page is ("Docs", "Blog"), small, beside the logo's ring, on a white chip under the mark. */}
      <div
        style={{
          position: "absolute",
          left: CX - 80,
          top: CY + plate / 2 + 22,
          width: 160,
          display: "flex",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "7px 16px 7px 12px",
            borderRadius: 999,
            background: OG.page,
            border: `1.5px solid ${OG.line}`,
            fontSize: 20,
            fontWeight: 600,
            color: OG.text2,
          }}
        >
          <OgLogo size={20} />
          {label}
        </div>
      </div>
    </>
  );
}

/** A post's cover, the screenshot it opens with, as a window on the panel, bleeding off the card's edge. */
function Cover({ src, c }: { src: string; c: CardPalette }) {
  const w = 560;
  const h = 350;
  return (
    <>
    {/* A second sheet behind it in the topic's hue, offset: depth without a blurred shadow. */}
    <div style={{ position: "absolute", left: 690 + 18, top: (630 - h) / 2 + 18, width: w, height: h, borderRadius: 18, background: `${c.strong}2e`, display: "flex" }} />
    <div
      style={{
        position: "absolute",
        left: 690,
        top: (630 - h) / 2,
        width: w,
        height: h,
        display: "flex",
        borderRadius: 18,
        overflow: "hidden",
        border: `1.5px solid ${OG.lineStrong}`,
        background: OG.page,
      }}
    >
      {/* Satori draws it into the PNG, so no next/image; the card's words are the page's og:image:alt. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" width={w} height={h} style={{ width: w, height: h, objectFit: "cover", objectPosition: "left top" }} />
    </div>
    </>
  );
}

/** "Akash Hadagali" as "AH": two initials on a 32px face. */
function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1]![0] : "")).toUpperCase();
}

export interface PostOgCardProps {
  eyebrow: string;
  title: string;
  meta?: string;
  hue?: CardHue;
  author?: string;
  /** The page's mark for the right of the card: an icon from the site's set (null draws `eyebrow`'s initial) and the kind of page under it ("Docs"). */
  mark?: { icon: IconName | null; label: string };
  /** A picture of the page (a post's cover) as a data URL, drawn instead of the mark. */
  cover?: string | null;
}

export function PostOgCard({ eyebrow, title, meta, hue = "sky", author, mark, cover }: PostOgCardProps) {
  const t = clampTitle(title);
  const narrow = Boolean(cover);
  const fs = titleFontSize(t.length, narrow);
  const c = cardPalette(hue);
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        overflow: "hidden",
        background: OG.page,
        fontFamily: "Inter",
        color: OG.text,
      }}
    >
      {/* The topic's own canvas on the right (site.md OG3): its tint lit by
          its strong cut, so each topic has a colour in a feed. */}
      <div
        style={{
          position: "absolute",
          left: 760,
          top: 40,
          width: 500,
          height: 550,
          borderRadius: 36,
          display: "flex",
          backgroundColor: c.tint,
          backgroundImage: `radial-gradient(circle at 80% 0%, ${c.strong}${c.glow}, ${c.strong}00 65%)`,
        }}
      />
      {cover ? <Cover src={cover} c={c} /> : <Mark c={c} icon={mark?.icon ?? null} initial={eyebrow} label={mark?.label ?? site.name} />}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: narrow ? 640 : 720,
          height: "100%",
          padding: "64px 0 60px 72px",
          position: "relative",
        }}
      >
        {/* Brand row, as on the site card. */}
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <OgLogo size={44} />
          <span style={{ display: "flex", fontSize: 28, fontWeight: 600, letterSpacing: "-0.02em" }}>{site.name}</span>
        </div>

        {/* The topic or group as a chip in its hue, then the title. */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "6px 14px",
              borderRadius: 8,
              background: c.tint,
              color: c.ink,
              fontSize: 22,
              fontWeight: 600,
            }}
          >
            {/* A dot, the site's identity mark for a topic (site.md G7). */}
            <div style={{ width: 10, height: 10, borderRadius: 999, background: c.strong, display: "flex" }} />
            {eyebrow}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 24,
              fontSize: fs,
              fontWeight: 600,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
              color: OG.text,
              maxWidth: narrow ? 560 : 620,
            }}
          >
            {t}
          </div>
        </div>

        {/* Footer: the address and the meta. */}
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <span style={{ display: "flex", fontSize: 22, fontWeight: 600, color: OG.link }}>onemana.dev</span>
          {/* The author's face (site.md OG3): the gradient avatar the site draws them with. */}
          {author ? <OgFace initials={initialsOf(author)} hue={hueFor(author)} size={32} /> : null}
          {meta ? <span style={{ display: "flex", fontSize: 22, color: OG.text2 }}>{meta}</span> : null}
        </div>
      </div>
    </div>
  );
}

/**
 * A post's cover for the card, as a data URL, or null when it isn't there in
 * time. The card waits for it only until `deadlineMs`, so a slow media server
 * costs the card its picture and never its time (it must be made in under
 * 1.5 s); the read itself isn't cut off, so it can still land in the fetch
 * cache for the next request. Only a JPEG or PNG of sane size, which is what
 * the card's renderer draws. Null on anything else.
 */
export async function loadCover(url: string | null | undefined, deadlineMs = 1000): Promise<string | null> {
  if (!url) return null;
  const read = (async () => {
    const res = await fetch(url, { next: { revalidate: 86400 } });
    const type = (res.headers.get("content-type") ?? "").split(";")[0]!.trim();
    if (!res.ok || !/^image\/(jpeg|png)$/.test(type)) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.length === 0 || bytes.length > 1_500_000) return null;
    let s = "";
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return `data:${type};base64,${btoa(s)}`;
  })().catch(() => null);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), deadlineMs);
  });
  try {
    return await Promise.race([read, late]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * The card's caching: a year when it is whole (Next's default for a card,
 * which social networks and browsers keep), a minute when it was drawn
 * without a picture it should have had, so the next request tries again
 * instead of a fallback being kept for a year.
 */
export function cardHeaders(whole: boolean): Record<string, string> | undefined {
  return whole ? undefined : { "cache-control": "public, max-age=60, s-maxage=60" };
}
