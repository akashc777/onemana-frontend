"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useCloudStock } from "@/hooks/useCloudStock";
import { shut, peopleOn, stockWords, type CloudSize, type CloudStock } from "@/lib/cloudStock";
import { FREE_SEATS, PEOPLE } from "@/lib/freePlan";
import { businessOffered, cloudBuyHref } from "@/lib/paymentTerms";
import { CLOUD_SIZE, PLAN } from "@/lib/plans";
import type { Pricing } from "@/lib/pricing";

/** Whether a server can be had, in a line that has its room from the first paint. Nothing to say, no line and no room. `customer`: on the account page, where a workspace runs already, only a size that can't be had is said. */
export function StockLine({ stock, size, pricing, id, customer, className = "" }: { stock: CloudStock | undefined; size: CloudSize; pricing: Pricing; id?: string; customer?: boolean; className?: string }) {
  const words = stockWords(stock?.[size], peopleOn(pricing, size), customer ? (size === "team" ? "Team" : "Business") : undefined);
  if (!words) return null;
  return (
    <p id={id} aria-live="polite" data-stock={size} className={`m-0 min-h-[4.5rem] text-body text-foreground ${className}`}>
      <span className="font-[560]">{words.fact}</span> {words.rest}
    </p>
  );
}

/** Under a size that can't be had: OneCamp on the reader's own server, and the other Cloud size when that one can be bought. `licence`: at live prices, where Cloud has no second size, the licence is the other way. */
export function StockWaysOn({ stock, size, pricing, onSize, licence, className = "" }: { stock: CloudStock | undefined; size: CloudSize; pricing: Pricing; onSize?: (size: CloudSize) => void; licence?: boolean; className?: string }) {
  if (!shut(stock?.[size])) return null;
  const other: CloudSize = size === "team" ? "business" : "team";
  const link = "link inline-flex min-h-11 items-center text-small sm:min-h-8";
  return (
    <ul className={`m-0 grid list-none gap-2 p-0 ${className}`}>
      <li><Link href={PLAN.free.href} className={link}>Install it on your own server, free for up to {FREE_SEATS} people</Link></li>
      {licence && <li><Link href={PLAN.licence.href} className={link}>Or buy the licence, for any number of people</Link></li>}
      {!licence && stock?.[other]?.can_buy && (other === "team" || businessOffered(pricing)) && (
        <li>
          <Link
            href={cloudBuyHref(other === "business" ? "business" : "monthly")}
            onClick={onSize && ((e) => { e.preventDefault(); onSize(other); })}
            className={link}
          >
            Or choose {CLOUD_SIZE[other]}, {PEOPLE.cloud(peopleOn(pricing, other))}
          </Link>
        </li>
      )}
    </ul>
  );
}

/** For a box that names one Cloud plan and links to the checkout: the line, then the box's own button, or the ways on while no server can be had. */
export function StockNote({ pricing, className, children }: { pricing: Pricing; className?: string; children: ReactNode }) {
  const { stock } = useCloudStock(pricing.cloud_stock);
  return (
    <>
      <StockLine stock={stock} size="team" pricing={pricing} className={className} />
      {shut(stock?.team) ? <StockWaysOn stock={stock} size="team" pricing={pricing} /> : children}
    </>
  );
}
