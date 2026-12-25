import { moneyBackAnswer, moneyBackDays } from "@/lib/moneyBack";
import type { Metadata } from "next";
import { PlanBoxes } from "@/components/site/PlanBoxes";
import { Questions } from "@/components/site/objects/parts";
import { CloudSection } from "@/components/site/CloudSection";
import { cloudFromInr, cloudLive } from "@/lib/cloudPrice";
import { PlanComparison } from "@/components/site/PlanComparison";
import { TaxQuestion } from "@/components/site/RegionalMoney";
import { FREE_SEATS, PEOPLE } from "@/lib/freePlan";
import { pageMetadata } from "@/lib/pageMetadata";
import { currencyNote, fmtINR, getPricing } from "@/lib/pricing";
import { whyRupees } from "@/lib/content";
import { site } from "@/lib/site";

export const revalidate = 300;

// Worked out from live pricing, never typed: link previews are often the first
// price somebody sees, and a fixed number there outlives the price.
export async function generateMetadata(): Promise<Metadata> {
  const p = await getPricing();
  const from = cloudLive(p) ? cloudFromInr(p) : p.cloud_paise / 100;
  const description = `Free for up to ${FREE_SEATS} people. A licence for ${fmtINR(p.lifetime_inr)} once for ${PEOPLE.licence.toLowerCase()} on your server, or OneCamp Cloud${from ? ` from ${fmtINR(from)} a month` : " on a server of your own"}.`;
  return pageMetadata({ title: "Pricing", description, path: "/pricing", shareTitle: `${site.name} pricing` });
}

/**
 * Pricing, as a page of its own. It used to redirect to the bottom of a
 * 12,700 px home page. Three ways to have OneCamp, each with what it includes
 * (one block of prices: the paid plans' matched cards below it said the same
 * prices again), then the table that compares the three on what differs
 * (#plans, where /buy's "Compare plans" lands).
 * Every amount comes from /onecamp/pricing; rupees are the price and dollars
 * an estimate. Nothing here offers a trial or a refund: the demo and the free
 * plan are how somebody tries it. The policy's one exception, a Cloud workspace
 * that gets no server, is said while the store promises it (lib/moneyBack).
 */
export default async function PricingPage() {
  const pricing = await getPricing();
  const live = cloudLive(pricing);
  const questions = [
    {
      q: "Is there a free trial, or a refund?",
      a: `Neither. The live demo is the real product with sample data, and the free plan runs the same app on your own server for up to ${FREE_SEATS} people for as long as you like. Try both before you pay.${moneyBackAnswer(moneyBackDays(pricing), pricing.cloud_configured)}`,
    },
    {
      q: "What happens when we pass the free plan's limit?",
      a: "Buy the licence and re-run the install with the key from your purchase email. The workspace you already run keeps its data and carries on.",
    },
    // Every price line links here (#currency). Dollar charges are off; were
    // they switched on, the note built from the same switch /buy reads says so.
    pricing.charge_usd ? { id: whyRupees.id, q: "Which currency am I charged in?", a: currencyNote(pricing) } : whyRupees,
    // GST only for a reader in India; see lib/pricing taxWords.
    { id: "tax", q: <TaxQuestion part="q" />, a: <TaxQuestion part="a" /> },
  ];

  return (
    <>
      <PlanBoxes pricing={pricing} />

      {live && <CloudSection pricing={pricing} live={live} />}

      <PlanComparison pricing={pricing} />

      <section className="pb-section sm:pb-section-lg">
        {/* The trial and refund answer opens first; the rupee answer is a link target (#currency), so it opens too. */}
        <div className="container-x"><Questions title="Before you pay" items={questions} open={[2]} /></div>
      </section>
    </>
  );
}
