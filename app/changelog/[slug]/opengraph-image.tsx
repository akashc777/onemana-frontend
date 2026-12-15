import { ImageResponse } from "next/og";
import { PostOgCard, OG_POST_SIZE } from "@/lib/og-post-card";
import { loadOgFonts } from "@/lib/og-fonts";
import { getChangelog } from "@/lib/releases";
import { site } from "@/lib/site";

export const runtime = "edge";
export const size = OG_POST_SIZE;
export const contentType = "image/png";
export const alt = `What's new in ${site.name}`;

/**
 * A changelog entry's card: the release's headline, its day on the floor,
 * and the changelog's green box. "Changelog" beside the name says it is the
 * release, since the blog often has a post of the same title. Never throws:
 * an entry that cannot be read gets the changelog's own words.
 */
export default async function Image({ params }: { params: { slug: string } }) {
  const [entries, fonts] = await Promise.all([getChangelog().catch(() => null), loadOgFonts()]);
  const entry = entries?.find((e) => e.slug === params.slug);
  const day = entry ? new Date(entry.publishedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : "";
  return new ImageResponse(
    <PostOgCard eyebrow="What's new" title={entry?.title ?? `What's new in ${site.name}`} kind="Changelog" path="/changelog" meta={day || undefined} hue="moss" icon="megaphone" />,
    { ...OG_POST_SIZE, fonts },
  );
}
