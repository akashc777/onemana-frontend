"use client";

import { useState } from "react";
import { CloudControls, LivePrice, NoPriceNow } from "@/components/site/CloudPicker";
import { HeldNote, usePriceWords } from "@/components/site/HeldPrice";
import { Button } from "@/components/ui/Button";
import { useHeldPrice } from "@/hooks/useHeldPrice";
import { paidBy, sizeConfirm, sizeStartsNow } from "@/lib/billingSwitch";
import { FIRST_PEOPLE, liveCheckoutDescription, peopleWords, type CloudChoice, type CloudQuote } from "@/lib/cloudPrice";
import type { PortalSubscription } from "@/lib/portalApi";
import type { Pricing } from "@/lib/pricing";
import type { ConfirmAsk } from "./ConfirmSheet";

/** The quote a customer agreed to, and what to do when the store no longer holds it. */
export interface SizeOrder {
  quote_id: string;
  /** What the payment window says is being bought. */
  description: string;
  /** The new quote's id when it is the same deal; null when there is a new price to look at first. */
  renew: (q: CloudQuote | null) => Promise<string | null>;
}

/**
 * Another number of people, or another period, for a workspace bought at a
 * live price: the checkout's own picker, price and rule. Nothing is changed at
 * a price the customer has not seen.
 */
export function ChangeSize({ id, sub, email, pricing, onFixed, disabled, confirm, onOrder }: {
  id: string;
  sub: PortalSubscription;
  /** The signed-in customer's address. */
  email: string;
  pricing: Pricing;
  onFixed: (p: Pricing) => void;
  /** While any money action runs on the page. */
  disabled: boolean;
  confirm: (ask: ConfirmAsk) => Promise<boolean>;
  onOrder: (order: SizeOrder) => Promise<void>;
}) {
  const now: CloudChoice = { people: sub.seats || FIRST_PEOPLE, region: sub.server_region?.code ?? "any", period: paidBy(sub.plan_code) };
  const [wanted, setWanted] = useState(now);
  const held = useHeldPrice(wanted, setWanted, null, true, onFixed, false);
  const { say } = usePriceWords(pricing);
  const { price } = held;
  const same = wanted.people === now.people && wanted.period === now.period;
  const act = `Change to ${peopleWords(wanted.people)}${wanted.period === now.period ? "" : wanted.period === "year" ? ", paid yearly" : ", paid monthly"}`;

  async function order() {
    const quote_id = await held.ready();
    if (!quote_id || !price) return;
    const yes = await confirm({ title: `${act}?`, body: sizeConfirm(price, sub, say), yes: sizeStartsNow(price, sub) === false ? "Schedule it" : "Go ahead" });
    if (yes) await onOrder({ quote_id, description: liveCheckoutDescription(price), renew: held.renew });
  }

  return (
    <div id={id} className="mt-4 grid gap-5 border-t border-border pt-4">
      <CloudControls pricing={pricing} choice={wanted} onChange={setWanted} price={price} />
      {price && (price.price_paise ? <LivePrice pricing={pricing} price={price} asking={held.asking} people={wanted.people} customer /> : <NoPriceNow pricing={pricing} price={price} choice={wanted} onChange={setWanted} onAgain={held.retry} customer email={email} />)}
      {(held.changed || held.failed) && <HeldNote pricing={pricing} held={held} />}
      {same ? (
        <p className="m-0 text-small text-muted-foreground">You have this size already, at the price you bought it for. Choose another number of people, or another period.</p>
      ) : (
        <Button type="button" variant="brand" disabled={disabled || !held.canPay} aria-busy={held.checking || undefined} onClick={order} className="min-h-11 w-full whitespace-normal sm:w-fit">
          {act}
        </Button>
      )}
    </div>
  );
}
