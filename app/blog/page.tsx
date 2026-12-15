import type { Metadata } from "next";
import { listPublishedPosts } from "@/lib/blog";
import { pageMetadata } from "@/lib/pageMetadata";
import { site } from "@/lib/site";
import { DrawerTab, NotesDrawer, PageTop, huePaint } from "@/components/site/objects/parts";
import { PostCard } from "@/components/blog/PostCard";
import { PostCover } from "@/components/blog/PostCover";
import { TopicFilter } from "@/components/blog/TopicFilter";
import { BLOG_TOPICS, blogTopic } from "@/lib/blogTopics";
import { mediaUrl } from "@/lib/blog";
import { formatDayMonth } from "@/lib/format";
import { readingTime } from "@/lib/markdown";
import Image from "next/image";
import Link from "next/link";

/**
 * Two CSS rules a topic: while a topic is chosen, the other topics' posts are
 * hidden (TopicFilter), and so is a month with none in it, which otherwise
 * kept its heading over an empty space.
 */
const FILTER_CSS = BLOG_TOPICS.map(
  (t) =>
    `#posts[data-topic-filter="${t.key}"] [data-topic]:not([data-topic="${t.key}"]){display:none}` +
    `#posts[data-topic-filter="${t.key}"] [data-month-topics]:not([data-month-topics~="${t.key}"]){display:none}`,
).join("");

// Said plainly, as the page header says it. "From the OneCamp team" described
// a team that does not exist: OneMana is one person (see /about).
const DESCRIPTION = `Notes from building ${site.name}, written by the person who builds it: what shipped, what broke, and what changed because of it.`;

export const metadata: Metadata = pageMetadata({
  title: "Blog: notes from building OneCamp",
  description: DESCRIPTION,
  path: "/blog",
  shareTitle: `${site.name} Blog`,
});

export const dynamic = "force-dynamic";

/** How many posts after the newest stand as cards with their pictures; the rest are one line each, by month. */
const CARDS = 6;

export default async function BlogIndexPage() {
  let posts = [] as Awaited<ReturnType<typeof listPublishedPosts>>;
  try {
    posts = await listPublishedPosts();
  } catch {
    posts = [];
  }

  return (
    <>
      <PageTop title="Notes from building OneCamp" lead="What shipped, what broke, and what changed because of it, written by the person who builds it." object={<NotesDrawer />} />
      <div className="h-16 sm:h-24" />

      <div className="container-x pb-24">
        {posts.length === 0 ? (
          <p className="border-t border-border py-10 text-body text-muted-foreground">No posts yet. Check back soon.</p>
        ) : (
          <>
          {/* The newest post, big, with its picture. */}
          <Featured post={posts[0]!} />
          <div className="mt-16 sm:mt-24">
            <TopicFilter target="posts" />
          </div>
          <style dangerouslySetInnerHTML={{ __html: FILTER_CSS }} />
          <div id="posts" className="mt-6">
            <ul className="bl-cards">
              {posts.slice(1, 1 + CARDS).map((post) => (
                <Tile key={post.id} post={post} />
              ))}
            </ul>
            {posts.length > 1 + CARDS && (
              <>
                <h2 className="ob-big ob-h2 mt-20 sm:mt-28">Older notes</h2>
                <div className="mt-8 border-t border-border">
                  {byMonth(posts.slice(1 + CARDS)).map(([month, items]) => (
                    <section
                      key={month}
                      // The topics this month has a post in, for the filter's rules.
                      data-month-topics={[...new Set(items.map((post) => blogTopic(post.tags, post.title).key))].join(" ")}
                      className="grid grid-cols-1 gap-0 border-b border-border py-2 lg:grid-cols-12 lg:gap-x-8"
                    >
                      <h3 className="pt-6 font-sans text-small font-medium tracking-normal text-muted-foreground lg:sticky lg:top-24 lg:col-span-3 lg:h-fit">{month}</h3>
                      <ul className="lg:col-span-9">
                        {items.map((post) => (
                          <PostCard key={post.id} post={post} compact />
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
              </>
            )}
          </div>
          </>
        )}
      </div>
    </>
  );
}

type Post = Awaited<ReturnType<typeof listPublishedPosts>>[number];

/** Posts grouped by the month they were published, newest first, keeping the API's order inside a month. */
function byMonth(posts: Post[]): [string, Post[]][] {
  const fmt = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  const groups = new Map<string, Post[]>();
  for (const post of posts) {
    const d = post.published_at ? new Date(post.published_at) : null;
    const key = d && !Number.isNaN(d.getTime()) ? fmt.format(d) : "Undated";
    groups.set(key, [...(groups.get(key) ?? []), post]);
  }
  return [...groups.entries()];
}

const When = ({ post }: { post: Post }) => (post.published_at ? <time dateTime={post.published_at} className="tabular-nums">{formatDayMonth(post.published_at)}</time> : null);

/** The newest post: its picture large, its title in the headings' type, then its topic's tab, who wrote it and when. */
function Featured({ post }: { post: Post }) {
  const topic = blogTopic(post.tags, post.title);
  const cover = mediaUrl(post.cover_image);
  return (
    <Link href={`/blog/${post.slug}`} data-topic={topic.key} className="bl-lead group">
      {cover && <PostCover src={cover} hue={topic.hue} />}
      <span className="block">
        <span className="ob-big block text-[34px] leading-[37px] sm:text-[46px] sm:leading-[48px]">{post.title}</span>
        {post.excerpt && <span className="mt-4 line-clamp-4 block text-[19px] leading-[29px] text-foreground">{post.excerpt}</span>}
        <span className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-small text-foreground">
          <DrawerTab paint={huePaint(topic.hue)}>{topic.label}</DrawerTab>
          <span className="font-[560]">{post.author || "Akash Hadagali"}</span>
          <When post={post} />
        </span>
      </span>
    </Link>
  );
}

/** One of the next posts: a tile in its topic's paint, its picture on top, its title in white (ink on the yellow). */
function Tile({ post }: { post: Post }) {
  const topic = blogTopic(post.tags, post.title);
  const cover = mediaUrl(post.cover_image);
  const mins = post.content ? readingTime(post.content) : 0;
  return (
    <li data-topic={topic.key}>
      <Link href={`/blog/${post.slug}`} data-paint={huePaint(topic.hue)} className="bl-tile">
        {cover ? (
          <span className="bl-pic">
            <Image src={cover} alt="" fill unoptimized sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw" className="object-cover" />
          </span>
        ) : null}
        <span className="ob-mid block px-2 pt-4 text-[22px] leading-[27px] text-balance">{post.title}</span>
        <span className="mt-auto flex flex-wrap gap-x-3 px-2 pb-1 pt-4 text-small">
          <b className="font-[650]">{topic.label}</b>
          <When post={post} />
          {mins ? <span>{mins} min read</span> : null}
        </span>
      </Link>
    </li>
  );
}
