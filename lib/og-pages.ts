import { alternatives } from "@/lib/alternatives";
import { audiences } from "@/lib/audiences";
import { trueWords } from "@/lib/trueWords";
import { OG_IMAGE_VERSION } from "@/lib/og-card";
import { templates } from "@/lib/templates";

/**
 * The pages that have a share card of their own, drawn by app/og/[...page]
 * (lib/og-pages-draw.tsx), and what the card shows beside the page's title,
 * for its og:image:alt. Every other page without an `image` shows the home
 * page's card. Light on purpose: lib/pageMetadata.ts reads it for every page.
 */
export const CARD_PAGES: Record<string, string> = {
  "/free": "a green Free box for up to 25 people, standing on a pale blue floor",
  "/pricing": "the plans as painted drawers, with their prices in rupees",
  "/tour": "a dark box with a play mark, for the launch film",
  "/compare": "a small server with seven painted drawers, one for each part of the app",
  "/open-source": "a dark box with the GitHub mark: AGPL-3.0 inside, MIT around it",
  "/verify": "a sheet with the last two rows of an audit record",
  "/docs": "a purple box with the manual's mark",
  "/blog": "a dark box with a page's mark, for the blog",
  "/changelog": "a green box with a megaphone, for what's new",
  "/about": "a dark box with a person's mark",
  "/templates": "a sheet listing the templates and how many tasks each sets up",
  "/privacy-policy": "a dark box with the policy's mark and the day it was updated",
  "/security": "a dark box with a shield and the day the page was updated",
  "/terms-of-service": "a dark box with the terms' mark and the day they were updated",
  "/refund-policy": "a dark box with the policy's mark and the day it was updated",
  "/taxes-on-services": "a dark box with a receipt mark and the day it was updated",
  "/account-ownership-policy": "a dark box with the policy's mark and the day it was updated",
  ...Object.fromEntries(audiences.map(trueWords).map((a) => [`/for/${a.slug}`, `a sheet for ${a.eyebrow.toLowerCase()}: ${a.points.slice(0, 3).map((p) => p.title).join("; ")}`])),
  ...Object.fromEntries(alternatives.map((a) => [`/alternatives/${a.slug}`, `OneCamp and ${a.rival?.name ?? a.label} side by side: how ${a.rival?.name ?? a.label} is billed, and OneCamp's free plan`])),
  ...Object.fromEntries(templates.map((t) => [`/templates/${t.id}`, `a sheet with the ${t.name.toLowerCase()} template's first tasks and their days`])),
};

/** A page's own card, for pageMetadata: its address, with the design's version, and words for what it shows. */
export function pageCard(path: string, title: string): { url: string; alt: string } | null {
  const shows = CARD_PAGES[path];
  return shows ? { url: `/og${path}?v=${OG_IMAGE_VERSION}`, alt: `${title}: ${shows}.` } : null;
}
