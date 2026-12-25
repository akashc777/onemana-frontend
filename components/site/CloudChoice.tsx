"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { StockLine, StockWaysOn } from "@/components/site/CloudStock";
import { Segmented } from "@/components/ui/Segmented";
import { PlanPrice } from "@/components/site/PlanPrice";
import { useCloudStock } from "@/hooks/useCloudStock";
import { shut, type CloudSize } from "@/lib/cloudStock";
import type { Pricing } from "@/lib/pricing";
import { CLOUD_CHOICE_GROUP, PLAN } from "@/lib/plans";

/** One Cloud size, every figure worked out on the server from /onecamp/pricing. */
export interface CloudOption {
  id: string;
  /** The machine it runs on: which stock answer is its own. */
  size: CloudSize;
  /** The glossary's name (lib/plans CLOUD_CHOICE). */
  name: string;
  /** The rupee price, and what it is for. */
  inr: number;
  cadence: "/mo" | "/yr";
  /** Rupees a person a month (lib/paymentTerms choicePerPerson). */
  perPerson: number;
  fits: string;
  href: string;
}

/**
 * Cloud's sizes on /pricing: one line of three, on a sunken track with the
 * raised thumb sliding under the choice, 44px tall on a phone. It swaps the
 * price (cross-faded in place), the line under it and the button's link.
 * Team monthly first.
 */
export function CloudChoice({
  options,
  title,
  pricing,
  list,
  gets,
}: {
  options: CloudOption[];
  title: ReactNode;
  pricing: Pricing;
  list: ReactNode;
  gets: ReactNode;
}) {
  const [id, setId] = useState(options[0]!.id);
  const at = Math.max(0, options.findIndex((opt) => opt.id === id));
  const o = options[at]!;
  const { stock } = useCloudStock(pricing.cloud_stock);

  // One Tab stop; the arrows (all four), Home and End move and choose
  // (components/ui/Segmented). Each segment takes the accent's tint under the
  // pointer; the chosen one's knob is the thumb that slides under it.
  const control = (
    <Segmented
      label={CLOUD_CHOICE_GROUP}
      options={options.map((opt) => opt.id)}
      value={o.id}
      onChange={setId}
      className="-mx-2 mt-4 grid"
      itemClass="flex min-h-11 items-center justify-center whitespace-nowrap text-[12.5px] font-[560] tracking-[-0.01em] text-foreground sm:min-h-9"
      option={(value) => options.find((x) => x.id === value)!.name}
    />
  );

  // The switch sits under the price it changes and outside the price's fade,
  // so it keeps its focus. The price is said aloud when it changes.
  return (
    <>
      {title}
      <PlanPrice pricing={pricing} inr={o.inr} cadence={o.cadence} perPerson={o.perPerson} live className="mt-3">
        {control}
      </PlanPrice>
      <p className="m-0 mt-4 text-body font-[620] text-foreground">{o.fits}</p>
      {list}
      {gets}
      <StockLine stock={stock} size={o.size} pricing={pricing} className="mb-4" />
      <StockWaysOn stock={stock} size={o.size} pricing={pricing} onSize={(size) => setId(options.find((x) => x.size === size)!.id)} className="-mt-2 mb-4" />
      {!shut(stock?.[o.size]) && (
        <Link href={o.href} className="ob-plate-btn">
          {PLAN.cloud.cta}
        </Link>
      )}
    </>
  );
}
