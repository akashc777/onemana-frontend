import type { Metadata } from "next";
import { cloudFromInr, cloudLive } from "@/lib/cloudPrice";
import { OG_IMAGE_VERSION } from "@/lib/og-card";
import { pageMetadata } from "@/lib/pageMetadata";
import { site } from "@/lib/site";
import { fmtINR, getPricing } from "@/lib/pricing";
import { PEOPLE } from "@/lib/freePlan";
import { PLAN } from "@/lib/plans";

// Worked out from live pricing, never from constants: link previews in Slack,
// X and email are often the first price a buyer sees, and a fixed "$299" there
// outlived the price it described.
export async function generateMetadata(): Promise<Metadata> {
  const p = await getPricing();
  const once = fmtINR(p.lifetime_inr);
  // At a live price Cloud starts from a sum, and from none while no server can be sold.
  const inr = cloudFromInr(p);
  const monthly = `${fmtINR(inr ?? 0)} a month`;
  const from = inr ? ` from ${monthly}` : "";
  const alt = `Pay once, or let us run it: the ${PLAN.licence.name.toLowerCase()} for ${once} once, or ${PLAN.cloud.name}${cloudLive(p) ? from : ` for ${monthly}`}, as two painted drawers`;
  return pageMetadata({
    title: "Get OneCamp",
    description: `A licence for ${once} once, or managed cloud${from}. ${PEOPLE.licence}, your server, local AI included.`,
    path: "/buy",
    shareTitle: "Get OneCamp · Buy once, or let us host it",
    shareDescription: `Pay ${once} once for ${PEOPLE.licence.toLowerCase()} on your server, or choose managed hosting${from}.`,
    twitterDescription: `A licence for ${once} once, or managed cloud${from}.`,
    image: { url: `/buy/opengraph-image?v=${OG_IMAGE_VERSION}`, alt },
  });
}

export default function BuyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
