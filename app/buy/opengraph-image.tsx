import { cloudFromInr, cloudLive } from "@/lib/cloudPrice";
import { ImageResponse } from "next/og";
import { getPricing } from "@/lib/pricing";
import { loadOgFonts, loadRupeeFont } from "@/lib/og-fonts";
import { OG_SIZE, ShareCard } from "@/lib/og-card";
import { PlanDrawers, rupees } from "@/lib/og-pages-draw";
import { PLAN } from "@/lib/plans";

export const runtime = "edge";
// alt cannot be async, and a price in it would be a constant that outlives
// the price; app/buy/layout.tsx writes the live figures into og:image:alt.
export const alt = "Pay once, or let us run it: the licence and Cloud as two painted drawers with their prices in rupees";
export const size = OG_SIZE;
export const contentType = "image/png";

/**
 * The checkout's card: the choice in one line, and the two paid plans as
 * drawers in their paint with the price we charge, from getPricing, in
 * rupees (the sign when its glyph could be fetched, "INR" when not).
 */
export default async function BuyOpenGraphImage() {
  const [fonts, pricing, rupeeFont] = await Promise.all([loadOgFonts(), getPricing(), loadRupeeFont()]);
  const sign = Boolean(rupeeFont);
  const cloud = cloudFromInr(pricing);
  const plans = [
    { name: PLAN.licence.name, paint: "calendar" as const, value: rupees(pricing.lifetime_inr, sign), per: "once" },
    ...(pricing.cloud_configured && cloud ? [{ name: PLAN.cloud.name, paint: "chat" as const, value: rupees(cloud, sign), per: cloudLive(pricing) ? "a month and up" : "a month" }] : []),
  ];
  const allFonts = rupeeFont ? [...fonts, { name: "Inter Rupee", data: rupeeFont, weight: 600 as const, style: "normal" as const }] : fonts;
  return new ImageResponse(<ShareCard title="Pay once, or let us run it." kind="Buy" path="/buy" piece={<PlanDrawers plans={plans} />} />, { ...size, fonts: allFonts });
}
