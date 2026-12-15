import type { Metadata } from "next";
import { defaultOgImages, defaultTwitterImages, OG_ALT } from "@/lib/og-card";
import { pageCard } from "@/lib/og-pages";
import { site } from "@/lib/site";

// Every page's share metadata, in one place.
//
// WHY ONE HELPER. Next merges `openGraph` and `twitter` shallowly: a page that
// sets its own openGraph replaces the root layout's whole object, so its
// siteName and locale went with it, and no page but the home page carried
// og:site_name, og:locale or a twitter:site. A page that set none at all kept
// the home page's title and address instead (a shared policy link showed the
// home card). So every page builds its metadata here, and this always writes
// the site's name, locale and X account, the page's own address, and an image
// with words that describe it. app/pageMetadata.test.ts walks app/ and fails
// on a page that sets openGraph or twitter by hand.

/** The site's locale, as Open Graph spells it. */
export const SITE_LOCALE = "en_US";

/** "https://twitter.com/akashc777" (or x.com) as "@akashc777"; undefined for anything else. */
export function twitterHandle(url: string | undefined): string | undefined {
  const m = /^https?:\/\/(?:www\.)?(?:twitter|x)\.com\/@?([A-Za-z0-9_]{1,15})\/?$/.exec((url ?? "").trim());
  return m ? `@${m[1]}` : undefined;
}

/** The site's X account, from site.twitter, so the handle is written once. */
export const SITE_TWITTER = twitterHandle(site.twitter);

/** A page's own share image: one URL for every network, and the words that say what it shows. */
export interface ShareImage {
  url: string;
  alt: string;
}

export interface PageMetadataInput {
  /** The page's <title>, through the root layout's template unless `{ absolute }`. */
  title: string | { absolute: string };
  description: string;
  /** The page's path from the site's root, e.g. "/docs/polls": its canonical and its og:url. */
  path: string;
  /** The title on the card, when it differs from the page's <title>. */
  shareTitle?: string;
  /** The description on the card, when it differs from the page's. */
  shareDescription?: string;
  /** X's description, when it differs again (a shorter line). */
  twitterDescription?: string;
  type?: "website" | "article";
  /** An article's times (ISO 8601), as article:published_time and article:modified_time. */
  publishedTime?: string | null;
  modifiedTime?: string | null;
  authors?: string[];
  /** The page's own image; its card in lib/og-pages.ts, else the site's, when left out. */
  image?: ShareImage;
  keywords?: string[];
  robots?: Metadata["robots"];
}

/** A page's metadata, carrying the site's name, locale and X account whatever the page sets. */
export function pageMetadata(p: PageMetadataInput): Metadata {
  const title = typeof p.title === "string" ? p.title : p.title.absolute;
  const shareTitle = p.shareTitle ?? title;
  const shareDescription = p.shareDescription ?? p.description;
  const url = `${site.url}${p.path === "/" ? "" : p.path}`;
  const article = p.type === "article";
  const image = p.image ?? pageCard(p.path, shareTitle);
  const ogImages = image
    ? [{ url: image.url, width: 1200, height: 630, alt: image.alt, type: "image/png" }]
    : defaultOgImages;
  const twitterImages = image
    ? [{ url: image.url, alt: image.alt }]
    : defaultTwitterImages.map((u) => ({ url: u, alt: OG_ALT }));
  return {
    title: p.title,
    description: p.description,
    ...(p.keywords?.length ? { keywords: p.keywords } : {}),
    ...(p.robots ? { robots: p.robots } : {}),
    alternates: { canonical: p.path },
    openGraph: {
      title: shareTitle,
      description: shareDescription,
      url,
      siteName: site.name,
      locale: SITE_LOCALE,
      type: p.type ?? "website",
      ...(article && p.publishedTime ? { publishedTime: p.publishedTime } : {}),
      ...(article && p.modifiedTime ? { modifiedTime: p.modifiedTime } : {}),
      ...(article && p.authors?.length ? { authors: p.authors } : {}),
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      ...(SITE_TWITTER ? { site: SITE_TWITTER, creator: SITE_TWITTER } : {}),
      title: shareTitle,
      description: p.twitterDescription ?? shareDescription,
      images: twitterImages,
    },
  };
}

/**
 * The address of a page's own card route (`<path>/opengraph-image`), with the
 * card design's version and when the page last changed in its query. The
 * route answers as immutable for a year, and X, LinkedIn and Slack cache a
 * card by its address, so a page that changes (a new title, a new group) or a
 * new design must be a new address, or the old card stays up.
 */
export function shareCardUrl(path: string, version: string, changedAt?: string | null): string {
  const t = changedAt ? Date.parse(changedAt) : NaN;
  const stamp = Number.isFinite(t) ? `.${Math.floor(t / 1000).toString(36)}` : "";
  return `${path}/opengraph-image?v=${version}${stamp}`;
}

/** An absolute address for a site path (JSON-LD wants one). */
export function absoluteUrl(path: string): string {
  return path.startsWith("http") ? path : `${site.url}${path}`;
}
