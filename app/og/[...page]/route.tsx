import { ImageResponse } from "next/og";
import { OG_SIZE } from "@/lib/og-card";
import { loadOgFonts, loadRupeeFont } from "@/lib/og-fonts";
import { CARD_PAGES } from "@/lib/og-pages";
import { drawPageCard } from "@/lib/og-pages-draw";
import { getPricing } from "@/lib/pricing";

// The share card of a page that has its own (lib/og-pages.ts), at
// /og/<the page's path>; lib/pageMetadata.ts names it with the design's
// version in its query. Node, not edge: the policy pages' words come with
// their Markdown. A path with no card answers 404.
export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: { page: string[] } }) {
  const path = `/${(params.page ?? []).join("/")}`;
  if (!CARD_PAGES[path]) return new Response("Not found", { status: 404 });
  const [fonts, pricing, rupeeFont] = await Promise.all([loadOgFonts(), getPricing(), path === "/pricing" ? loadRupeeFont() : Promise.resolve(null)]);
  const card = drawPageCard(path, { pricing, rupee: Boolean(rupeeFont) });
  if (!card) return new Response("Not found", { status: 404 });
  const allFonts = rupeeFont ? [...fonts, { name: "Inter Rupee", data: rupeeFont, weight: 600 as const, style: "normal" as const }] : fonts;
  return new ImageResponse(card, { ...OG_SIZE, fonts: allFonts });
}
