import type { ReactNode } from "react"
import Link from "next/link"
import { ButtonLink } from "@/components/ui/Button"
import { StockNote } from "@/components/site/CloudStock"
import { MoneyRule } from "@/components/site/MoneyRule"
import { finalRule, moneyBackDays } from "@/lib/moneyBack";
import { PlanPrice } from "@/components/site/PlanPrice"
import { PricesFootnote } from "@/components/site/RegionalMoney"
import { TaxText } from "@/components/site/TaxText"
import type { Area } from "@/lib/areas"
import { planHighlights } from "@/lib/content"
import { FREE_SEATS, PEOPLE } from "@/lib/freePlan"
import { choicePerPerson, choicePrice, cloudBuyHref, cloudChoices } from "@/lib/paymentTerms"
import { cloudLive } from "@/lib/cloudPrice"
import { CloudFrom } from "@/components/site/CloudPicker"
import { PLAN } from "@/lib/plans"
import type { Pricing } from "@/lib/pricing"
import { Cable } from "./drawings"

/** The three ways to have OneCamp, as three boxes on the floor, the licence the biggest. Every figure is the backend's, as in PlanColumns. */
export function Boxes({ pricing }: { pricing: Pricing }) {
  const cloud = cloudChoices(pricing)[0]!
  const month = choicePrice(cloud, pricing)
  const live = cloudLive(pricing)
  const boxes: { key: string; area: Area; name: string; price: ReactNode; fits: string; list: readonly string[]; gets: ReactNode; href: string; cta: string }[] = [
    { key: "free", area: "projects", name: PLAN.free.name, price: <PlanPrice pricing={pricing} free="No card, no email" />, fits: `Up to ${FREE_SEATS} people`, list: planHighlights.free, gets: "a free key and one install command", href: PLAN.free.href, cta: PLAN.free.cta },
    { key: "lifetime", area: "calendar", name: PLAN.licence.name, price: <PlanPrice pricing={pricing} inr={pricing.lifetime_inr} cadence="one-time" licence />, fits: PEOPLE.licence, list: planHighlights.lifetime, gets: <>a key by email, with <TaxText kind="invoice" /></>, href: PLAN.licence.href, cta: PLAN.licence.cta },
    { key: "cloud", area: "chat", name: PLAN.cloud.name, price: live ? <CloudFrom pricing={pricing} live={live} /> : <PlanPrice pricing={pricing} inr={month.inr} cadence={month.per} perPerson={choicePerPerson(cloud, pricing)} />, fits: live ? "Run by us, on a server sized for your team" : `Run by us, ${PEOPLE.cloud(pricing.cloud_seats)}`, list: planHighlights.cloud, gets: "an address on onemana.dev, or your own domain", href: live ? "/pricing#cloud" : cloudBuyHref(cloud), cta: live ? "See your team's price" : PLAN.cloud.cta },
  ]
  const open = (b: (typeof boxes)[number]) => <ButtonLink href={b.href} variant="ghost" size="xl" className="hm-key w-full">{b.cta}</ButtonLink>
  return (
    <>
      <div className="hm-boxes">
        <Cable d="M-1400 40 C -600 -10 -200 60 200 30 C 420 14 520 60 760 46 C 1000 30 1200 10 2600 50" className="hm-boxes-cable" />
        {boxes.map((b) => (
          <div key={b.key} data-plan={b.key} data-area={b.area} className="hm-box">
            <h3>{b.name}</h3>
            {b.price}
            <p className="hm-fits">{b.fits}</p>
            <ul className="hm-list">{b.list.map((l) => <li key={l}>{l.replace(`${PEOPLE.licence}, n`, "N")}</li>)}</ul>
            <p className="hm-gets">You get {b.gets}.</p>
            {b.key === "cloud" && !live && pricing.cloud_stock ? <StockNote pricing={pricing} className="!mb-4">{open(b)}</StockNote> : open(b)}
          </div>
        ))}
      </div>
      <div className="hm-rule">
        <p><MoneyRule final={finalRule(moneyBackDays(pricing))} /></p>
        <p className="hm-small"><PricesFootnote /> <Link href="/pricing">Compare every plan</Link></p>
      </div>
    </>
  )
}
