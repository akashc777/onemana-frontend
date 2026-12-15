import type { ReactNode } from "react";
import { BASE, OG, OgBox, OgFace, ShareCard, paintFor, PAINT, type Paint } from "@/lib/og-card";
import { hueFor } from "@/lib/campHue";
import { iconShapes, type IconName, type IconShape } from "@/components/ui/icons";

// The card of a guide, a post or a changelog entry, in the one card system
// (lib/og-card.tsx): its title and, standing on the floor beside it, a box in
// the paint of the drawer it is filed under, with that drawer's mark and name
// written on it, or the post's cover inside it as the box's screen.

export const OG_POST_SIZE = { width: 1200, height: 630 };

/** The most a card may weigh: WhatsApp shows no picture for one over 300 KB. */
export const CARD_MAX_BYTES = 290_000;

/**
 * Bump when the card's design changes, so social caches fetch it again (the
 * pages put it in the image's address, with when the page last changed).
 * 9: the site's object world: a box on the floor in its drawer's paint.
 */
export const POST_CARD_VERSION = "9";

/** An icon from the site's set, drawn as the card needs it: a literal colour and a stroke that scales. */
export function CardIcon({ name, size, colour, stroke = 1.7 }: { name: IconName; size: number; colour: string; stroke?: number }) {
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

/** A box with the page's mark large and what it is filed under written on its front. */
export function MarkBox({ paint, icon, label, note }: { paint: Paint; icon: IconName | null; label: string; note?: string }) {
  const p = PAINT[paint];
  return (
    <OgBox paint={paint} x={736} w={380} h={330} pad={30}>
      <div style={{ display: "flex", flexGrow: 1, alignItems: "flex-start" }}>
        {icon ? <CardIcon name={icon} size={112} colour={p.on} /> : <div style={{ display: "flex", fontFamily: "Figtree", fontSize: 120, fontWeight: 800, lineHeight: 1 }}>{(label || "·").slice(0, 1).toUpperCase()}</div>}
      </div>
      <div style={{ display: "flex", fontFamily: "Figtree", fontSize: 34, fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.1 }}>{label}</div>
      {note ? <div style={{ display: "flex", marginTop: 6, fontSize: 20, fontWeight: 600, opacity: 0.88 }}>{note}</div> : null}
    </OgBox>
  );
}

/** A post's cover inside a box in its topic's paint: the box's screen, standing on the floor, never a floating shot. */
export function CoverBox({ paint, src, label }: { paint: Paint; src: string; label: string }) {
  const w = 460;
  const inner = w - 32;
  const ih = Math.round(inner * 0.625);
  return (
    <OgBox paint={paint} x={690} w={w} h={ih + 78} pad={16}>
      <div style={{ display: "flex", width: inner, height: ih, borderRadius: 12, overflow: "hidden", background: OG.page }}>
        {/* Satori draws it into the PNG, so no next/image; the page's og:image:alt names it. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" width={inner} height={ih} style={{ width: inner, height: ih, objectFit: "cover", objectPosition: "left top" }} />
      </div>
      <div style={{ display: "flex", marginTop: 12, paddingLeft: 6, fontFamily: "Figtree", fontSize: 24, fontWeight: 700 }}>{label}</div>
    </OgBox>
  );
}

/** "Akash Hadagali" as "AH". */
function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1]![0] : "")).toUpperCase();
}

/** The author line on the floor: their face and name, and the year. */
export function AuthorLine({ author, meta }: { author?: string; meta?: string }): ReactNode {
  if (!author && !meta) return null;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 22, fontWeight: 600, color: OG.text }}>
      {author ? <OgFace initials={initialsOf(author)} hue={hueFor(author)} size={34} /> : null}
      {meta}
    </div>
  );
}

export interface PostOgCardProps {
  /** What it is filed under: the guide's group, the post's topic. */
  eyebrow: string;
  title: string;
  /** "Docs", "Blog", "Changelog": beside the name at the top. */
  kind: string;
  path?: string;
  meta?: string;
  /** A camp hue, the agent's indigo, or ink (the dark plate). */
  hue?: string;
  /** The box's paint when it is not the hue's: a guide's is the Docs drawer's. */
  paint?: Paint;
  author?: string;
  icon?: IconName | null;
  /** A picture of the page (a post's cover) as a data URL, drawn inside the box. */
  cover?: string | null;
}

export function PostOgCard({ eyebrow, title, kind, path, meta, hue = "ink", paint = paintFor(hue), author, icon = null, cover }: PostOgCardProps) {
  return (
    <ShareCard
      title={title}
      kind={kind}
      path={path}
      byline={<AuthorLine author={author} meta={meta} />}
      piece={cover ? <CoverBox paint={paint} src={cover} label={eyebrow} /> : <MarkBox paint={paint} icon={icon} label={eyebrow} />}
    />
  );
}

/** The box's base, for a test that the pieces stand on the floor. */
export const PIECE_BASE = BASE;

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
