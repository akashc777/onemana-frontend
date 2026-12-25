"use client";

import { CloudControls, CloudBeside, LivePrice, NoPriceNow } from "@/components/site/CloudPicker";
import { Button } from "@/components/ui/Button";
import type { HeldPrice } from "@/hooks/useHeldPrice";
import { useDayPricing } from "@/hooks/useDayPricing";
import { useVisitorRegion } from "@/hooks/useVisitorRegion";
import { chargedOf, chargedPaise, heldWords, inCountry, NOT_TAKING, type CloudChoice, type CloudPrice } from "@/lib/cloudPrice";
import { priceWithEstimate, type Pricing } from "@/lib/pricing";

/** The checkout's plan card while Cloud's price is live: the price, then what it follows from. */
export function LiveCloudPlan({ pricing, choice, onChange, held, email }: { pricing: Pricing; choice: CloudChoice; onChange: (c: CloudChoice) => void; held: HeldPrice; email: string }) {
  const { price } = held;
  return (
    <div className="mt-4 grid gap-5">
      {price && (price.price_paise ? (
        <div>
          <LivePrice pricing={pricing} price={price} asking={held.asking} people={choice.people} why="/pricing#currency" />
          <p className="m-0 mt-1 text-small text-foreground">We hold the price for 30 minutes once you begin the form.</p>
        </div>
      ) : (
        <NoPriceNow pricing={pricing} price={price} choice={choice} onChange={onChange} onAgain={held.retry} email={email} />
      ))}
      <CloudControls pricing={pricing} choice={choice} onChange={onChange} price={price} usual />
      <CloudBeside pricing={pricing} price={price} people={choice.people} />
    </div>
  );
}

/** A live price in words: the sum this reader is charged, and what it is for. */
export function usePriceWords(page: Pricing) {
  const region = useVisitorRegion();
  const pricing = useDayPricing(page);
  const per = (p: Pick<CloudPrice, "period">) => `${p.period === "year" ? "a year" : "a month"}${region?.inIndia ? " with GST" : ""}`;
  return {
    sum: (p: CloudPrice) => priceWithEstimate(pricing, chargedOf(p, region?.inIndia) / 100, region),
    per,
    /** Any sum before GST, as this reader is charged it. */
    say: (paise: number, period?: CloudPrice["period"]) =>
      `${priceWithEstimate(pricing, chargedPaise(paise, region?.inIndia) / 100, region)}${period ? ` ${per({ period })}` : region?.inIndia ? " with GST" : ""}`,
  };
}

/** Above the pay button: how long the price holds and where the server stands, or the new price to accept before anything is charged. */
export function HeldNote({ pricing, held }: { pricing: Pricing; held: HeldPrice }) {
  const region = useVisitorRegion();
  const { sum, per } = usePriceWords(pricing);
  const { price, changed } = held;
  const again = held.again ? "The price you saw was no longer held, so we asked for it again. " : held.said ? "There was no server a moment ago. We asked again, and there is one now. " : "";
  if (changed) {
    const moved = changed.now.server_region?.name !== changed.was.server_region?.name && changed.now.server_region;
    return (
      <div role="alert" className="grid gap-3 rounded-xl bg-muted p-4 text-body text-foreground">
        <p className="m-0">
          {again}The price is now <strong className="font-[620]">{sum(changed.now)} {per(changed.now)}</strong>. It was {sum(changed.was)}.
          {moved && ` The server would stand ${inCountry(moved.name)}.`} Nothing has been charged.
        </p>
        <Button type="button" variant="brand" onClick={held.accept} className="min-h-11 w-full whitespace-normal sm:w-fit">Accept {sum(changed.now)} {per(changed.now)}</Button>
      </div>
    );
  }
  if (held.checking && !price) return <p role="status" className="m-0 text-small text-foreground">We are reading the price again.</p>;
  if (held.failed)
    return (
      <p role="alert" className="m-0 text-small text-foreground">
        {held.failed} Nothing can be paid yet. <button type="button" onClick={held.retry} className="link">Try again</button>
      </p>
    );
  if (!price?.price_paise) return price && !held.said ? <p role="status" className="m-0 text-small text-foreground">{price.reason === "paused" ? `${NOT_TAKING} Nothing can be paid.` : "There is no server for this choice right now, so nothing can be paid."}</p> : null;
  return (
    <p role="status" className="m-0 min-h-10 text-small text-foreground">
      {again}{heldWords(held.until, held.over, region?.locale)} {price.server_region && `Your server stands ${inCountry(price.server_region.name)}.`}
    </p>
  );
}
