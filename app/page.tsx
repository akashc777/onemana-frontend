import Link from "next/link";
import { SubscribeForm } from "@/components/site/SubscribeForm";
import { cloudLive } from "@/lib/cloudPrice";
import { atLivePrices, faqs, governance, whyRupees } from "@/lib/content";
import { site } from "@/lib/site";
import { FREE_SEATS } from "@/lib/freePlan";
import { getPricing } from "@/lib/pricing";
import { getReleaseFacts } from "@/lib/releases";
import { ButtonLink } from "@/components/ui/Button";
import { GovernedDemo } from "@/components/site/GovernedDemo";
import { BoxHero } from "@/components/site/box/BoxHero";
import { ProductTabs } from "@/components/site/ProductTabs";
import { firstTourScene } from "@/components/site/showcase/tour";
import { FactsStrip } from "@/components/site/FactsStrip";
import { HomeComparison } from "@/components/site/HomeComparison";
import { getOpenSource } from "@/lib/github";

import { Wall } from "@/components/site/home/Wall";
import { Back } from "@/components/site/home/Back";
import { Parts } from "@/components/site/home/Parts";
import { Boxes } from "@/components/site/home/Boxes";
import { Questions } from "@/components/site/home/Questions";
import { Plug } from "@/components/site/home/Plug";
import "@/components/site/home/home.css";

export const revalidate = 300;

/**
 * The home page carries the hero's box down the page: the box itself; its
 * drawers as the product's screens; the other areas as painted tiles; an
 * agent stopped, on the page's one night section; the box's back, what
 * running it involves; its parts, open source end to end; how it compares;
 * the price, as the boxes it comes in; the questions as drawers; and the
 * plug going in beside the last call to try the demo.
 *
 * Calls to action, in rank: the live demo (the one orange button), Install
 * free (an ink pill), then buying, in the plans.
 *
 * Motion: every part moves under 700 ms, by transform and opacity, from a
 * mouse, a finger or the keyboard; the H1 (the LCP) never moves. Under
 * reduced motion nothing moves.
 */

/** "Open source" in a hint: the hint's own ink over a hairline, to the page that says what is open. */
function OpenSourceHint() {
  return (
    <Link href="/open-source" className="link-quiet tap-target">
      Open source
    </Link>
  );
}

/**
 * The close's two ways in, each with its hint (site.md H1, H11); on a phone,
 * stacked full width with one shared hint. Install free's hint says what it is free
 * to take: open source, and free for up to 25 people (the owner's ask, 15 Oct
 * 2026), "Open source" opening /open-source. Nothing else joined the hero.
 */
function WaysIn() {
  return (
    <div className="grid gap-2.5 sm:flex sm:items-start sm:gap-3">
      <div className="grid gap-2">
        <ButtonLink href={site.demoStartUrl} external variant="brand" size="xl" arrow>
          Try the live demo
        </ButtonLink>
        <span className="hidden pl-0.5 text-[12.5px] leading-4 text-muted-foreground sm:block">No sign-up · Opens in seconds</span>
      </div>
      <div className="grid gap-2">
        <ButtonLink href="/free" variant="ghost" size="xl" className="hm-ink">
          Install free
        </ButtonLink>
        <span className="hidden pl-0.5 text-[12.5px] leading-4 text-muted-foreground sm:block">
          <OpenSourceHint /> · Free for up to {FREE_SEATS} people
        </span>
      </div>
      <span className="mt-1 text-center text-[12.5px] leading-4 text-muted-foreground sm:hidden">
        <OpenSourceHint /> · No sign-up · Free for up to {FREE_SEATS} people
      </span>
    </div>
  );
}

export default async function HomePage() {
  const [pricing, release, openSource] = await Promise.all([getPricing(), getReleaseFacts(), getOpenSource()]);
  const live = cloudLive(pricing);
  const byQ = (q: string) => {
    const f = faqs.find((x) => x.q === q)!;
    return live ? atLivePrices(f) : f;
  };

  return (
    <>
      {/* 1. What it is (H1): the box you own, with the product in it, and the
          facts (H3) on the same floor. */}
      <BoxHero facts={<FactsStrip release={release} pricing={pricing} />} />

      <div className="hm">
        {/* 2. The product, a drawer at a time. Old links to #features and #tour land here. */}
        <section id="product" className="hm-band">
          <span id="features" aria-hidden />
          <span id="tour" aria-hidden />
          <ProductTabs first={firstTourScene()} />
        </section>

        {/* 3. The breadth: six painted tiles, each with one thing to do. */}
        <section id="also" className="hm-sec container-x">
          <Wall />
        </section>

        {/* 4. The argument, shown, on the page's one night section. */}
        <section id="demo" className="night hm-night">
          <span id="governance" aria-hidden />
          <div className="container-x">
            <h2 className="hm-h2">Watch an agent get stopped</h2>
            <p className="hm-sub">Priya can&apos;t post in #finance. Neither can her AI agent, and the attempt is written down.</p>
            <GovernedDemo />
            <div className="hm-promise">
              <ul>
                {governance.points.map((p) => (
                  <li key={p.title}>
                    {p.title}.<span>{p.brief}</span>
                  </li>
                ))}
              </ul>
              <p>
                The live demo runs the same check. <Link href={site.demoDrillUrl()}>Run the drill yourself</Link>, then{" "}
                <Link href="/verify">check the record it wrote</Link>.
              </p>
            </div>
          </div>
        </section>

        {/* 5. What running it involves: the back of the box. Old links to #enterprise land here. */}
        <section id="run" className="hm-floor">
          <span id="enterprise" aria-hidden />
          <div className="container-x">
            <h2 className="hm-h2">What you are signing up to run</h2>
            <Back />
          </div>
        </section>

        {/* 6. Open source: the box taken apart. */}
        <section id="open-source" className="hm-sec container-x">
          <h2 className="hm-h2">Open source, end to end</h2>
          <Parts facts={openSource} />
          <p className="hm-more"><Link href="/open-source">How it is licensed, and how to help</Link></p>
        </section>

        {/* 7. How it compares, including where it loses. */}
        <section id="compare" className="hm-sec container-x">
          <h2 className="hm-h2">Against Slack and Notion, Mattermost and Huly</h2>
          <HomeComparison pricing={pricing} />
        </section>

        {/* 8. The price: three boxes on the floor. */}
        <section id="pricing" className="hm-prices">
          <div className="container-x">
            <h2 className="hm-h2">Free for small teams. Pay once when you grow.</h2>
            <Boxes pricing={pricing} />
          </div>
        </section>

        {/* 9. Before you pay. */}
        <section id="faq" className="hm-sec container-x">
          <h2 className="hm-h2">Before you pay</h2>
          <Questions
            items={[
              whyRupees,
              byQ("I pay once. What is included?"),
              byQ("What if OneMana shuts down?"),
              byQ("Do you support SSO and SCIM?"),
              byQ("Where does the model run?"),
              byQ("Can the assistant I already use work in OneCamp?"),
            ]}
          />
        </section>

        {/* 10. The close: the cable reaches its socket. */}
        <section id="start" className="hm-end">
          <div className="container-x">
            <h2 className="hm-h1">If you can&apos;t say what your AI is allowed to do, this is for you.</h2>
            {/* Specified verbatim (landingDiet.test.ts pins it). */}
            <p className="hm-sub">
              It can only do what you can. It writes down everything it does. It runs on your own server.
            </p>
            <div className="hm-ways">
              <WaysIn />
              <Plug />
            </div>
            <div className="hm-news">
              <h3>Release notes by email</h3>
              <SubscribeForm source="pricing" cta="Email me updates" hint="New releases and price changes, a few times a year. Unsubscribe in one click." />
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
