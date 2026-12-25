"use client";

import { useState } from "react";
import { CloudBeside, CloudControls, LivePrice, NoPriceNow, RowPrice } from "@/components/site/CloudPicker";
import { TaxText } from "@/components/site/TaxText";
import { ButtonLink } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { useCloudPrice, useCloudSizes } from "@/hooks/useCloudPrice";
import { CLOUD_FACTS, FIRST_PEOPLE, answers, buyHref, priceFromSizes, sizesBeside, type CloudChoice, type CloudLive } from "@/lib/cloudPrice";
import { PLAN } from "@/lib/plans";
import type { Pricing } from "@/lib/pricing";

/**
 * Cloud's price for the reader's own team, on /pricing: the choice on the
 * left, what it costs now on the right, and every size with its price under
 * them. The server's HTML already holds the price for 30 people and the
 * sizes, so a search engine and a reader without JavaScript get a price list
 * whose rows lead to the checkout.
 */
export function CloudSection({ pricing, live }: { pricing: Pricing; live: CloudLive }) {
  const [choice, setChoice] = useState<CloudChoice>({ people: FIRST_PEOPLE, region: "any", period: "month" });
  const { price, asking, failed, retry } = useCloudPrice(choice, priceFromSizes(live, FIRST_PEOPLE));
  const small = choice.people < 8;
  // An answer to an earlier choice stays readable while the new one is asked for, never after that failed.
  const shown = price && (!failed || asking || answers(price, choice)) ? price : null;
  const sizes = sizesBeside(useCloudSizes(live, price), shown);
  const most = sizes[sizes.length - 1]?.people_to;
  const row = "flex min-h-14 items-center justify-between gap-4 py-2 text-body text-foreground";
  return (
    <Section id="cloud">
      <h2 className="ob-big ob-h2 !max-w-none">What Cloud costs for your team</h2>
      <p className="mt-3 max-w-prose text-body text-muted-foreground">Each workspace is a server of its own, so the price follows the servers our supplier has today.</p>
      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-16">
        <CloudControls pricing={pricing} choice={choice} onChange={setChoice} price={price} />
        <div className="grid content-start gap-5">
          {small && <CloudBeside pricing={pricing} price={price} people={choice.people} />}
          {shown && (shown.price_paise ? <LivePrice pricing={pricing} price={shown} asking={asking} people={choice.people} /> : <NoPriceNow pricing={pricing} price={shown} choice={choice} onChange={setChoice} onAgain={retry} />)}
          {failed && (
            <p role="status" className="m-0 text-small text-foreground">
              {failed} <button type="button" onClick={retry} className="link">Try again</button>
            </p>
          )}
          {shown?.price_paise && <ButtonLink href={buyHref(choice)} variant="brand" size="xl" className="justify-self-start max-sm:w-full">{PLAN.cloud.cta}</ButtonLink>}
          {!small && <CloudBeside pricing={pricing} price={shown} people={choice.people} />}
        </div>
      </div>
      <div className="mt-14 grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <h3 className="text-body-lg font-[620] text-foreground">Every size, by the month</h3>
          {sizes.length > 0 ? (
            <ul className="mt-3 divide-y divide-line">
              {sizes.map((s) => (
                <li key={s.code}>
                  {s.price_paise > 0 ? (
                    <a href={buyHref({ people: s.people_to, region: "any", period: "month" })} className={row}>
                      <span className="link">Up to {s.people_to} people</span>
                      <RowPrice pricing={pricing} paise={s.price_paise} note={s.region_name} />
                    </a>
                  ) : (
                    <p className={`m-0 ${row}`}><span>Up to {s.people_to} people</span><span className="text-muted-foreground">None right now</span></p>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-body text-foreground">{shown?.reason === "paused" ? "No size has a price while we take no orders." : <>We can&apos;t confirm a price right now.</>}</p>
          )}
          <p className="mt-3 text-small text-muted-foreground">{most ? <><TaxText kind="priceLine" />. More than {most} people?</> : "A larger team?"} <a href="mailto:support@onemana.dev" className="link">Write to us</a></p>
        </div>
        <div>
          <h3 className="text-body-lg font-[620] text-foreground">What stays true</h3>
          <ul className="mt-3 grid gap-3 text-body text-foreground">{CLOUD_FACTS.map((f) => <li key={f}>{f}</li>)}</ul>
        </div>
      </div>
    </Section>
  );
}
