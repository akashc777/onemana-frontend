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

// Per-guide share card, the one image a guide's page names for every network
// (og:image and twitter:image alike): its title, its group as a chip, and the
// group's mark large on the right, in the group's hue as the docs index draws
// it (lib/docsGroups.ts). Never throws.
export default async function Image({ params }: { params: { slug: string } }) {
  const [doc, fonts] = await Promise.all([getDoc(params.slug).catch(() => null), loadOgFonts()]);

  const title = doc?.title || "The OneCamp docs";
  const eyebrow = doc?.category?.trim() || "Docs";
  const group = docsGroupStyle(eyebrow);

  return new ImageResponse(
    <PostOgCard eyebrow={eyebrow} title={title} meta={`${site.name} documentation`} hue={group.hue} mark={{ icon: group.icon, label: "Docs" }} />,
    { ...OG_POST_SIZE, fonts },
  );
}
