import type { ReactNode } from "react"
import Link from "next/link"

import { CloudChoice, type CloudOption } from "@/components/site/CloudChoice"
import { MoneyRule } from "@/components/site/MoneyRule"
import { Box } from "@/components/site/objects/parts"
import { PlanPrice } from "@/components/site/PlanPrice"
import { PricesFootnote } from "@/components/site/RegionalMoney"
import { TaxText } from "@/components/site/TaxText"
import { Icon } from "@/components/ui/icons"
import { cloudBenefits, lifetimeBenefits } from "@/lib/content"
import { FREE_SEATS, PEOPLE, freeIncludes } from "@/lib/freePlan"
import { choiceLabel, choicePerPerson, choicePrice, cloudBuyHref, cloudChoices } from "@/lib/paymentTerms"
import { PLAN } from "@/lib/plans"
import type { Pricing } from "@/lib/pricing"

const Name = ({ children }: { children: string }) => <h2 className="ob-mid text-[30px] leading-9">{children}</h2>

function List({ items }: { items: readonly string[] }) {
  return (
    <ul className="pb-list">
      {items.map((b) => (
        <li key={b}>
          <Icon name="check" className="mt-[3px]" />
          {b}
        </li>
      ))}
    </ul>
  )
}

const Gets = ({ children }: { children: ReactNode }) => <p className="m-0 mb-4 mt-auto text-small text-foreground">You get {children}.</p>

/**
 * The three ways to have OneCamp, as three boxes on one floor: the free one
 * small, the licence the largest, and Cloud the one that stands at our
 * place, in the same paints as on the home page. Every figure comes from /onecamp/pricing. The
 * rule on paying is said under them, before anyone reaches a form.
 */
export function PlanBoxes({ pricing }: { pricing: Pricing }) {
  const sizes: CloudOption[] = cloudChoices(pricing).map((b) => {
    const c = choicePrice(b, pricing)
    return { id: b, ...choiceLabel(b, pricing), inr: c.inr, cadence: c.per, perPerson: choicePerPerson(b, pricing), fits: `Run by us, ${PEOPLE.cloud(b === "business" ? pricing.business_seats : pricing.cloud_seats)}`, href: cloudBuyHref(b) }
  })
  return (
    <section className="ob-top !pt-14" style={{ "--floor": "46%" } as React.CSSProperties}>
      <div className="container-x">
        <h1 className="ob-big ob-h1 !max-w-none">
          Free for small teams. <br className="hidden md:block" />Pay once when you grow.
        </h1>
        <div className="pb-row mt-14">
          <Box paint="projects">
            <Name>{PLAN.free.name}</Name>
            <PlanPrice pricing={pricing} free="No card, no email" className="mt-3" />
            <p className="m-0 mt-4 text-body font-[620] text-foreground">Up to {FREE_SEATS} people</p>
            <List items={freeIncludes.slice(1, 5)} />
            <Gets>a free key and one install command</Gets>
            <Link href={PLAN.free.href} className="ob-plate-btn">{PLAN.free.cta}</Link>
          </Box>
          <Box paint="calendar" front="!p-8 lg:!p-10">
            <Name>{PLAN.licence.name}</Name>
            <PlanPrice pricing={pricing} inr={pricing.lifetime_inr} cadence="one-time" licence className="pb-huge mt-3" />
            <p className="m-0 mt-5 text-[22px] font-[620] leading-7 text-foreground">{PEOPLE.licence}, for good</p>
            <List items={lifetimeBenefits} />
            <Gets>a key by email, with <TaxText kind="invoice" /></Gets>
            <Link href={PLAN.licence.href} className="ob-plate-btn !min-h-14 text-[18px]">{PLAN.licence.cta}</Link>
          </Box>
          <Box paint="chat">
            <CloudChoice options={sizes} title={<Name>{PLAN.cloud.name}</Name>} pricing={pricing} body="Your own server, which we set up, update and back up." list={<List items={cloudBenefits} />} gets={<Gets>an address on onemana.dev, or your own domain</Gets>} />
          </Box>
        </div>
        <div className="pb-14 pt-2">
          <p className="m-0 text-[19px] font-[560] leading-7 text-foreground"><MoneyRule /></p>
          <p className="m-0 mt-1 text-small text-foreground"><PricesFootnote /></p>
        </div>
      </div>
    </section>
  )
}
