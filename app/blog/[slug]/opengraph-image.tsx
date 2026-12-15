import { ImageResponse } from "next/og";
import { PostOgCard, OG_POST_SIZE, CARD_MAX_BYTES, cardHeaders, loadCover } from "@/lib/og-post-card";
import { loadOgFonts } from "@/lib/og-fonts";
import { getPost, mediaUrl } from "@/lib/blog";
import { blogTopic, type BlogTopic } from "@/lib/blogTopics";
import type { IconName } from "@/components/ui/icons";
import { site } from "@/lib/site";

export const runtime = "edge";
export const size = OG_POST_SIZE;
export const contentType = "image/png";
// The page's own words for this picture are its og:image:alt, which
// app/blog/[slug]/page.tsx writes from the post's title; this is the fallback.
export const alt = `${site.name} blog`;

/** A topic's mark, for a post without a cover: the icon of the area it is about. */
const TOPIC_ICON: Record<BlogTopic["key"], IconName> = {
  agents: "agent",
  security: "shield",
  projects: "task",
  chat: "chat",
  tables: "table",
  running: "server",
};

// Per-post share card, the one image a post's page names for every network:
// its title, the author line on the floor, and a box in its topic's paint
// with the post's cover (the screenshot it opens with) as its screen, or its
// topic's mark when it has none or the cover is slow. Never throws: a missing post or backend error
// falls back to a branded card so crawlers always get an image.
export default async function Image({ params }: { params: { slug: string } }) {
  const [post, fonts] = await Promise.all([getPost(params.slug).catch(() => null), loadOgFonts()]);
  const cover = await loadCover(post?.cover_image ? mediaUrl(post.cover_image) : null);

  const title = post?.title || "Notes from building OneCamp";
  // The post's topic, in its hue, as the post page's chip shows it.
  const topic = blogTopic(post?.tags, post?.title);
  const eyebrow = post ? topic.label : "Blog";
  const year = (post?.published_at || post?.created_at || "").slice(0, 4);
  const meta = [post?.author?.trim(), year].filter(Boolean).join(" · ") || "The OneCamp blog";

  // A post that couldn't be read, or whose cover was late, is cached for a minute, not a year.
  const headers = cardHeaders(Boolean(post) && (!post?.cover_image || Boolean(cover)));
  const draw = (picture: string | null) =>
    new ImageResponse(
      <PostOgCard
        eyebrow={eyebrow}
        title={title}
        kind="Blog"
        path="/blog"
        meta={meta}
        hue={topic.hue}
        author={post?.author?.trim() || undefined}
        icon={TOPIC_ICON[topic.key]}
        cover={picture}
      />,
      { ...OG_POST_SIZE, fonts, headers },
    );
  if (!cover) return draw(null);
  // A busy cover (a photo more than a screenshot) can push the PNG past
  // WhatsApp's 300 KB, where it shows no picture at all: such a post gets its
  // topic's mark instead.
  const withCover = draw(cover);
  const bytes = await withCover.arrayBuffer();
  return bytes.byteLength <= CARD_MAX_BYTES ? new Response(bytes, { status: 200, headers: withCover.headers }) : draw(null);
}
