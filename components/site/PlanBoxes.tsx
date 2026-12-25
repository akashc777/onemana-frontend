import type { ReactNode } from "react"
import Link from "next/link"

import { StockLine, StockNote, StockWaysOn } from "@/components/site/CloudStock"
import { CloudChoice, type CloudOption } from "@/components/site/CloudChoice"
import { CloudFrom } from "@/components/site/CloudPicker"
import { MoneyRule } from "@/components/site/MoneyRule"
import { finalRule, moneyBackDays } from "@/lib/moneyBack";
import { Box } from "@/components/site/objects/parts"
import { PlanPrice } from "@/components/site/PlanPrice"
import { PricesFootnote } from "@/components/site/RegionalMoney"
import { TaxText } from "@/components/site/TaxText"
import { Icon } from "@/components/ui/icons"
import { CLOUD_HAS_LICENCE, lifetimeBenefits, planHighlights } from "@/lib/content"
import { FREE_SEATS, PEOPLE, freeIncludes } from "@/lib/freePlan"
import { cloudLive } from "@/lib/cloudPrice"
import { choiceLabel, choicePerPerson, choicePrice, cloudBuyHref, cloudChoices, yearlySaving } from "@/lib/paymentTerms"
import { PLAN } from "@/lib/plans"
import type { Pricing } from "@/lib/pricing"

const Name = ({ children }: { children: string }) => <h2 className="ob-mid ob-h3">{children}</h2>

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
    const saves = b === "yearly" ? yearlySaving(pricing) : ""
    return { id: b, size: b === "business" ? "business" : "team", name: choiceLabel(b, pricing).name, inr: c.inr, cadence: c.per, perPerson: choicePerPerson(b, pricing), fits: `Run by us, ${PEOPLE.cloud(b === "business" ? pricing.business_seats : pricing.cloud_seats)}${saves && `, ${saves}`}`, href: cloudBuyHref(b) }
  })
  const live = cloudLive(pricing)
  const stock = pricing.cloud_stock
  // No orders at all: there is no price further down the page to lead to.
  const paused = !!live && !live.from_paise && stock?.team?.state === "paused"
  return (
    <section className="ob-top !pt-14" style={{ "--floor": "46%" } as React.CSSProperties}>
      <div className="container-x">
        <h1 className="ob-big ob-h1 !max-w-none">
          Free for small teams. <br className="hidden md:block" />Pay once when you grow.
        </h1>
        <div className="pb-row mt-14">
          <Box paint="projects">
            <h2 className="ob-big pb-free">{PLAN.free.name}</h2>
            <p className="m-0 mt-2 text-small text-foreground">No card, no email</p>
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
            {live ? (
              <>
                <Name>{PLAN.cloud.name}</Name>
                {paused ? <StockLine stock={stock} size="team" pricing={pricing} className="mt-3" /> : <CloudFrom pricing={pricing} live={live} className="mt-3" />}
                <p className="m-0 mt-4 text-body font-[620] text-foreground">Run by us, on a server of your own. The price follows your team&apos;s size.</p>
                <List items={[...planHighlights.cloud, "A self-host licence while Cloud is paid"]} />
                <Gets>an address on onemana.dev, or your own domain</Gets>
                {paused ? <StockWaysOn stock={stock} size="team" pricing={pricing} licence /> : <a href="#cloud" className="ob-plate-btn">See your team&apos;s price</a>}
              </>
            ) : (
            <CloudChoice options={sizes} title={<Name>{PLAN.cloud.name}</Name>} pricing={pricing} list={<List items={[...planHighlights.cloud, CLOUD_HAS_LICENCE]} />} gets={<Gets>an address on onemana.dev, or your own domain</Gets>} />
            )}
          </Box>
        </div>
        <div className="pb-14 pt-2">
          <p className="m-0 text-[19px] font-[560] leading-7 text-foreground"><MoneyRule final={finalRule(moneyBackDays(pricing))} /></p>
          <p className="m-0 mt-1 text-small text-foreground"><PricesFootnote /></p>
        </div>
      </div>
    </section>
  )
}

/** The same three boxes, small: what a page about one team or one rival says about money. */
export function SmallBoxes({ pricing, note }: { pricing: Pricing; note: string }) {
  const live = cloudLive(pricing)
  const start = <Link href={PLAN.cloud.href} className="ob-plate-btn">{PLAN.cloud.cta}</Link>
  return (
    <section className="ob-top !pt-16 sm:!pt-24" style={{ "--floor": "58%" } as React.CSSProperties}>
      <div className="container-x">
        <h2 className="ob-big ob-h2 !max-w-none">What it costs</h2>
        <div className={`pb-row pb-small mt-10 ${pricing.cloud_configured ? "" : "pb-two"}`}>
          <Box paint="projects">
            <h3 className="ob-big pb-free">{PLAN.free.name}</h3>
            <p className="pb-fits">Up to {FREE_SEATS} people. No card, no email.</p>
            <Link href={PLAN.free.href} className="ob-plate-btn">{PLAN.free.cta}</Link>
          </Box>
          <Box paint="calendar">
            <h3 className="ob-mid ob-h4">{PLAN.licence.name}</h3>
            <PlanPrice pricing={pricing} inr={pricing.lifetime_inr} cadence="one-time" licence why="/pricing#currency" className="mt-2" />
            <p className="pb-fits">Everyone on your server, for good.</p>
            <Link href={PLAN.licence.href} className="ob-plate-btn">{PLAN.licence.cta}</Link>
          </Box>
          {pricing.cloud_configured && (
            <Box paint="chat">
              <h3 className="ob-mid ob-h4">{PLAN.cloud.name}</h3>
              {live ? (
                <>
                  <CloudFrom pricing={pricing} live={live} why="/pricing#currency" className="mt-2" />
                  <p className="pb-fits">We run it for you, on a server of your own, sized for your team.</p>
                  <Link href="/pricing#cloud" className="ob-plate-btn">See your team&apos;s price</Link>
                </>
              ) : (
                <>
                  <PlanPrice pricing={pricing} inr={pricing.cloud_inr} cadence="/mo" why="/pricing#currency" className="mt-2" />
                  <p className="pb-fits">We run it for you, on a machine {PEOPLE.cloud(pricing.cloud_seats)}.</p>
                  {pricing.cloud_stock ? <StockNote pricing={pricing} className="mb-4 !text-small">{start}</StockNote> : start}
                </>
              )}
            </Box>
          )}
        </div>
        <p className="m-0 pb-14 text-body text-foreground">
          {note} <MoneyRule final={finalRule(moneyBackDays(pricing))} /> <Link href="/pricing" className="au-link whitespace-nowrap">Compare every plan</Link>
        </p>
      </div>
    </section>
  )
}
