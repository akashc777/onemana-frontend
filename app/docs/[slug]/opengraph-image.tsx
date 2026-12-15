import { ImageResponse } from "next/og";
import { PostOgCard, OG_POST_SIZE } from "@/lib/og-post-card";
import { loadOgFonts } from "@/lib/og-fonts";
import { getDoc } from "@/lib/docs";
import { docsGroupStyle } from "@/lib/docsGroups";
import { site } from "@/lib/site";

export const runtime = "edge";
export const size = OG_POST_SIZE;
export const contentType = "image/png";
// The page's own words for this picture are its og:image:alt, which
// app/docs/[slug]/page.tsx writes from the guide's title; this is the fallback.
export const alt = `${site.name} docs`;

// Per-guide share card: its title, and a box in the Docs drawer's paint with
// the group's mark and name on it (lib/docsGroups.ts). Never throws.
export default async function Image({ params }: { params: { slug: string } }) {
  const [doc, fonts] = await Promise.all([getDoc(params.slug).catch(() => null), loadOgFonts()]);
  const title = doc?.title || "The OneCamp docs";
  const group = doc?.category?.trim() || "Docs";
  const style = docsGroupStyle(group);
  return new ImageResponse(
    <PostOgCard eyebrow={group} title={title} kind="Docs" path="/docs" paint="docs" icon={style.icon} />,
    { ...OG_POST_SIZE, fonts },
  );
}
