import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SubscribeForm } from "@/components/site/SubscribeForm";
import { PostNextStep } from "@/components/blog/PostNextStep";
import { getPost, listPublishedPosts, mediaUrl, type BlogPost } from "@/lib/blog";
import { renderMarkdown, readingTime } from "@/lib/markdown";
import { enhanceArticle } from "@/lib/article";
import { blogTopic, relatedPosts } from "@/lib/blogTopics";
import { jsonLdScript } from "@/lib/jsonLd";
import { formatDay } from "@/lib/format";
import { site } from "@/lib/site";
import { absoluteUrl, pageMetadata, shareCardUrl } from "@/lib/pageMetadata";
import { POST_CARD_VERSION } from "@/lib/og-post-card";
import { Prose } from "@/components/reading/Prose";
import { PostCover } from "@/components/blog/PostCover";
import { TopicLabel } from "@/components/blog/Topic";
import { DrawerTab, huePaint } from "@/components/site/objects/parts";
import { IdentityMark } from "@/components/ui/graphics/IdentityMark";
import { Icon } from "@/components/ui/icons";
import { ix } from "@/lib/interactive";

export const revalidate = 120;

/** No post is built ahead of time, for the reason app/docs/[slug]/page.tsx
 *  gives: each renders on its first visit and is then kept for `revalidate`. */
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const post = await getPost(params.slug);
  if (!post) return { title: "Post not found" };
  return pageMetadata({
    title: post.seo_title || post.title,
    description: post.seo_desc || post.excerpt,
    path: `/blog/${post.slug}`,
    // The post's tags, for search, rather than as a line of words under it.
    keywords: post.tags ?? undefined,
    type: "article",
    publishedTime: post.published_at ?? post.created_at,
    modifiedTime: post.updated_at,
    authors: post.author ? [post.author] : undefined,
    image: postCard(post),
  });
}

/** The post's card (app/blog/[slug]/opengraph-image.tsx), at an address that changes with the post. */
function postCard(post: BlogPost) {
  return { url: shareCardUrl(`/blog/${post.slug}`, POST_CARD_VERSION, post.updated_at), alt: `${post.title} · ${site.name} blog` };
}

export default async function BlogPostPage({ params }: { params: { slug: string } }) {
  const [post, all] = await Promise.all([
    getPost(params.slug),
    listPublishedPosts({ cached: true }).catch((): BlogPost[] => []),
  ]);
  if (!post) notFound();

  const { html } = enhanceArticle(renderMarkdown(post.content));
  const cover = mediaUrl(post.cover_image);
  const mins = readingTime(post.content);
  const topic = blogTopic(post.tags, post.title);
  const next = relatedPosts(all, post);
  const author = post.author?.trim();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    // The share card, which Google's article results want, and the cover the post opens with.
    image: [absoluteUrl(postCard(post).url), ...(cover ? [cover] : [])],
    datePublished: post.published_at ?? post.created_at,
    dateModified: post.updated_at || post.published_at || post.created_at,
    author: { "@type": "Organization", name: post.author || site.company },
    publisher: { "@type": "Organization", name: site.company },
    mainEntityOfPage: { "@type": "WebPage", "@id": `${site.url}/blog/${post.slug}` },
  };

  return (
    <article>
      <div aria-hidden="true" className="read-progress pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5 bg-brand" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }} />

      <div className="container-x max-w-prose pt-10 sm:pt-16">
        <Link href="/blog" className="tap-target gap-1.5 text-small text-muted-foreground transition-colors hover:text-foreground">
          <Icon name="arrow-left" size={14} />
          All posts
        </Link>

        {/* The picture first, then the title in the headings' type, on plain paper. */}
        {cover && (
          <div className="mt-6">
            <PostCover src={cover} hue={topic.hue} />
          </div>
        )}

        <header className={cover ? "mt-10" : "mt-8"}>
          <h1 className="ob-big m-0 text-[38px] leading-[41px] sm:text-[54px] sm:leading-[56px]">
            {post.title}
          </h1>
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-small text-muted-foreground">
            <DrawerTab paint={huePaint(topic.hue)}>{topic.label}</DrawerTab>
            {author && (
              <span className="inline-flex items-center gap-2 font-medium text-foreground">
                <IdentityMark id={author} label={author} variant="avatar" size={24} />
                {author}
              </span>
            )}
            {post.published_at && <time dateTime={post.published_at}>{formatDay(post.published_at)}</time>}
            <span>{mins} min read</span>
          </div>
        </header>

        <Prose html={html} kind="post" className="mt-10" />

        {/* No tag line under the post: the tags are the CMS's search keywords
            ("Slack Alternative, Self-Hosted, OpenSource"), not words a reader
            needs, and the topic above the title already files it. They go
            to the page's keywords instead (generateMetadata). */}

        {/* AT THE END OF A POST, not in front of it. Somebody who has read to
            the bottom of a technical write-up is the warmest reader this site
            gets, and organic search sends more people here than to any other
            page. Until now they left with no way to hear from us again, and
            no way to the product either (PostNextStep): first the way in,
            then the way to keep in touch. */}
        <PostNextStep />
        <div className="mt-10 border-t border-border pt-8">
          <p className="text-small font-medium text-foreground">Get the next one</p>
          <p className="mb-4 mt-1 text-small text-muted-foreground">
            I write these as I build OneCamp: what broke, what it cost, and what I changed.
          </p>
          <SubscribeForm
            source="blog-post"
            cta="Email me updates"
            hint="Occasional emails when something ships or is worth reading. Unsubscribe in one click."
          />
        </div>

        {next.length > 0 && (
          <nav aria-labelledby="read-next" className="mb-24 mt-14">
            <h2 id="read-next" className="text-small font-medium text-foreground">
              Read next
            </h2>
            <ul className="mt-3 border-t border-border">
              {next.map((p) => (
                <li key={p.slug} className="border-b border-border">
                  <Link href={`/blog/${p.slug}`} {...ix("row")} className="group -mx-3 flex flex-col gap-1 rounded-lg px-3 py-3.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                    <span className="min-w-0 text-body text-foreground transition-colors group-hover:text-brand-ink">{p.title}</span>
                    <span className="flex shrink-0 items-center gap-3">
                      <TopicLabel topic={blogTopic(p.tags, p.title)} />
                      {p.published_at ? (
                        <time dateTime={p.published_at} className="text-caption tabular-nums text-muted-foreground">
                          {formatDay(p.published_at)}
                        </time>
                      ) : null}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        {next.length === 0 && <div className="mb-24" />}
      </div>
    </article>
  );
}
