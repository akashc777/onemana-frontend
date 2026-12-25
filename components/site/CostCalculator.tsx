"use client"

/**
 * CostCalculator — the argument, done with the visitor's own number.
 *
 * The comparison already existed on this site, as prose, in the twelfth FAQ
 * item, behind a click. Published research on why teams leave Slack is
 * consistent that cost at scale is the first reason and that what converts is
 * SPECIFIC MATH rather than adjectives, so the strongest thing on the page was
 * the thing fewest people saw.
 *
 * The number gets better as the team grows, because one side is per seat and
 * the other is not, and that is precisely the shape a visitor has to feel rather
 * than be told. So they type their own headcount: an arithmetic result you
 * supplied the input to is not a marketing claim, it is a fact about you.
 *
 * The per-seat prices are list prices for the paid tiers these tools are
 * actually bought on, and they are stated on screen so the sum can be checked
 * rather than trusted. Understating them would be the easy way to make this look
 * better and the fastest way to lose someone who knows what they pay.
 *
 * The two totals are two bars on one scale, the dearer one full length, so the
 * number moves what the reader is looking at.
 */

import React, { useMemo, useState } from "react"
import Link from "next/link"
import type { Pricing } from "@/lib/pricing"
import { cloudYearFor } from "@/lib/cloudYear"
import { answers, buyHref, cloudLive, priceFromSizes, toolsBeside, type CloudChoice, type CloudLive } from "@/lib/cloudPrice"
import { useCloudPrice } from "@/hooks/useCloudPrice"
import { DEFAULT_USD_RATE, defaultPricing, fmtINR, fromUsd } from "@/lib/pricing"
import { PRICES_CHECKED, SEAT_COSTS, SERVER_USD_PER_MONTH, teamCost } from "@/lib/teamCost"
import { FREE_SEATS, PEOPLE } from "@/lib/freePlan"
import { useVisitorRegion } from "@/hooks/useVisitorRegion"
import { useDayPricing } from "@/hooks/useDayPricing"
import { MoneyText } from "@/components/site/MoneyText"
import type { Paint } from "@/components/site/objects/parts"
import { Icon } from "@/components/ui/icons"
import { ix } from "@/lib/interactive"

/** The calculator's team, 1 to 1000 people. */
const clampTeam = (n: number) => Math.min(1000, Math.max(1, n))

/**
 * The team in what the visitor typed, or null while it holds no team yet
 * (empty, 0, or not a number). Group separators and spaces are allowed, so a
 * pasted "1,200" or "1 200" reads as twelve hundred.
 */
export const teamFromText = (text: string): number | null => {
    const n = numberIn(text)
    return n !== null && n >= 1 ? clampTeam(n) : null
}

/** The whole number in what was typed, unclamped, or null if there is none. */
const numberIn = (text: string): number | null => {
    const digits = text.replace(/[\s,'\u00a0\u202f_]/g, "")
    if (!/^\d+$/.test(digits)) return null
    return Number(digits)
}

// The totals are in the reader's money. In India, rupees: the rivals' dollar
// list prices at the day's rate (pricing.usd_rate), rounded to the hundred.
// Elsewhere the rivals' prices are dollars to begin with, so a dollar reader
// sees them as they are and a euro or pound reader at the day's rate, never
// in lakh-grouped rupees they would have to convert back (plan A4).
const inrAt = (usd: number, rate: number) => fmtINR(Math.round((usd * rate) / 100) * 100)
// Per-seat prices keep their cents ($7.25), so the sum can be checked.
const fmtSeat = (n: number) =>
    n.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: Number.isInteger(n) ? 0 : 2 })

/** One side of the sum: its total, a painted bar as long as its share of the dearer one, and what is in it. */
function Bar({ paint, name, money, says, part, children }: { paint: Paint; name: string; money: string; says: string; part: number; children: React.ReactNode }) {
    return (
        <div data-paint={paint} className="calc-row">
            <p className="calc-say">
                <span className="ob-mid">{name}</span>
                <span key={money} className="calc-sum fx-fade">{money}</span>
                <span>{says}</span>
            </p>
            <div aria-hidden="true" className="calc-track"><i style={{ "--part": Math.max(0.012, Math.min(1, part)) } as React.CSSProperties} /></div>
            <ul>{children}</ul>
        </div>
    )
}

export const CostCalculator: React.FC<{ lifetimeUsd: number; pricing?: Pricing }> = ({ lifetimeUsd, pricing }) => {
    // 40, not 20: above the free plan's 25, so the comparison beside the $259
    // licence is about the licence. At 20 it priced the free plan and claimed
    // "70x less" next to a price it was not about (buyer review, 3 Oct 2026).
    const [people, setPeopleNow] = useState(40)
    // The field shows what was typed, exactly, while it has focus: putting a
    // number back into an emptied field turned "120" into "1120". The totals
    // follow the last team it held; leaving the field shows that team again.
    // Above 1000 it shows 1000 at once, the team the totals are priced for.
    const [typed, setTyped] = useState<string | null>(null)
    const setPeople = (next: number | ((n: number) => number)) => {
        setTyped(null)
        setPeopleNow(next)
    }
    // The day's rates (hooks/useDayPricing), as every price beside it.
    const p = useDayPricing(pricing ?? defaultPricing)
    const rate = p.usd_rate || DEFAULT_USD_RATE
    const region = useVisitorRegion()
    const fmt = (usd: number) => (region?.inIndia ? inrAt(usd, rate) : fromUsd(p, usd, region))
    // OneCamp's own price in the totals' money, with the rupee charge beside it (MoneyText).
    const licence = pricing ? <MoneyText pricing={pricing} inr={pricing.lifetime_inr} licence /> : fmt(lifetimeUsd)
    const [withAi, setWithAi] = useState(true)

    // First year, so a licence is included rather than amortised away; a team
    // within the free plan pays none (lib/teamCost).
    const { saasYear, oneCampYear, multiple, lines, free } = useMemo(
        () => teamCost(people, withAi, lifetimeUsd, SERVER_USD_PER_MONTH, SEAT_COSTS),
        [people, lifetimeUsd, withAi],
    )

    const most = Math.max(saasYear, oneCampYear, 1)

    return (
        <div>
            <div className="flex flex-wrap items-center gap-3">
                <label htmlFor="team-size" className="ob-mid text-[26px]">
                    Our team is
                </label>
                {/* A stepper: the number between a step down and a step up,
                    the browser's spin buttons gone (storefront audit C5). */}
                <span className="inline-flex items-center gap-1">
                    <button
                        type="button"
                        aria-label="One person fewer"
                        aria-controls="team-size"
                        disabled={people <= 1}
                        onClick={() => setPeople((n) => clampTeam(n - 1))}
                        {...ix("icon")}
                        className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground disabled:opacity-40 sm:size-9"
                    >
                        <Icon name="minus" />
                    </button>
                    <input
                        id="team-size"
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        value={typed ?? String(people)}
                        onChange={(e) => {
                            const text = e.target.value
                            const n = teamFromText(text)
                            if (n !== null) setPeopleNow(n)
                            setTyped(n !== null && (numberIn(text) ?? 0) > n ? String(n) : text)
                        }}
                        onBlur={() => setTyped(null)}
                        className="ui-field !h-14 w-24 text-center !text-[26px] font-[700] tabular-nums"
                    />
                    <button
                        type="button"
                        aria-label="One person more"
                        aria-controls="team-size"
                        disabled={people >= 1000}
                        onClick={() => setPeople((n) => clampTeam(n + 1))}
                        {...ix("icon")}
                        className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground disabled:opacity-40 sm:size-9"
                    >
                        <Icon name="plus" />
                    </button>
                </span>
                <span className="ob-mid text-[26px]">people.</span>
                <label className="flex min-h-11 cursor-pointer items-center gap-2 text-small text-foreground sm:min-h-0">
                    <input
                        type="checkbox"
                        checked={withAi}
                        onChange={(e) => setWithAi(e.target.checked)}
                        className="ui-check"
                    />
                    We want AI too.
                </label>
            </div>
            {/* The same number on a slider (site.md C7), the layer's slider
                kind (ui-range): the brand fills the track up to the team's
                size; the thumb lifts and grows while it is held. */}
            <input
                type="range"
                min={1}
                max={200}
                value={Math.min(200, people)}
                onChange={(e) => setPeople(Number(e.target.value))}
                aria-label="Team size"
                className="ui-range mt-6 w-full"
                style={{ "--fill": `${((Math.min(200, people) - 1) / 199) * 100}%` } as React.CSSProperties}
            />

            <div className="calc">
                <Bar paint="calls" name="Slack + Notion" money={fmt(saasYear)} says="a year, and it grows with the team" part={saasYear / most}>
                    {lines.map((t) => (
                        <li key={t.name}>
                            {t.name}, {fmtSeat(t.usd)}/user/mo
                        </li>
                    ))}
                    <li>
                        List prices, billed annually, checked {PRICES_CHECKED}
                        {region?.inIndia || (region && region.currency !== "USD") ? ", at today's rate" : ""}
                    </li>
                </Bar>
                <Bar paint="orange" name="OneCamp, self-hosted" money={fmt(oneCampYear)} says="the first year, and it does not grow with the team" part={oneCampYear / most}>
                    <li>{free ? `Free plan, up to ${FREE_SEATS} people` : <>{licence} licence, paid once, for {PEOPLE.licence.toLowerCase()}</>}</li>
                    <li>About {fmt(SERVER_USD_PER_MONTH)} a month for the server that runs it</li>
                    {withAi && <li>AI included: local models, or your own API key billed at cost</li>}
                    <li>Every year after this one is just the server</li>
                </Bar>
            </div>

            {/* The difference, once and large. */}
            <p className={multiple >= 2 ? "ob-big ob-h2 mt-12" : "mt-10 max-w-[640px] text-[19px] leading-7 text-foreground"} aria-live="polite">
                {multiple >= 2
                    ? `${Math.round(multiple)}× less in the first year, for ${Math.max(1, Math.min(1000, people))} ${people === 1 ? "person" : "people"}.`
                    : "At this size the difference is small, and honestly the subscriptions may be less hassle. The maths turns around quickly as you add people."}
            </p>

            {/* The objection the buyer already has, and it must be named: published
                guidance on this market is explicit that acknowledging the operational
                cost helps close, because the buyer knows and is checking whether you
                do. Named in ONE line here and answered in full in Switching above,
                rather than the same paragraph in both places. */}
            <p className="mt-4 max-w-[720px] text-body text-foreground">
                Not counted: someone has to run the server.
                {(() => {
                    const live = pricing && cloudLive(pricing)
                    if (live) return <LiveCloudYear pricing={p} live={live} people={Math.max(1, Math.min(1000, people))} fmt={fmt} />
                    const cloud = pricing && cloudYearFor(Math.max(1, Math.min(1000, people)), pricing)
                    return cloud ? (
                        <>
                            {" "}Or nobody does:{" "}
                            <Link href={cloud.href} className="link">
                                OneCamp Cloud ({cloud.plan}) is{" "}
                                <MoneyText
                                    pricing={pricing}
                                    inr={cloud.plan === "Business" ? pricing.business_inr * 12 : cloud.plan === "Team" ? pricing.cloud_inr * 12 : pricing.cloud_yearly_inr}
                                    per=" a year"
                                />
                            </Link>
                            , hosted and updated for you, its databases backed up every night.
                        </>
                    ) : null
                })()}
            </p>
        </div>
    )
}

/**
 * Cloud's year at the live price for the number typed, and the subscriptions
 * that cost less than it, where they do. No figure while no server can be sold.
 */
function LiveCloudYear({ pricing, live, people, fmt }: { pricing: Pricing; live: CloudLive; people: number; fmt: (usd: number) => string }) {
    const region = useVisitorRegion()
    const choice: CloudChoice = { people, region: "any", period: "month" }
    const first = priceFromSizes(live, people)
    const { price } = useCloudPrice(choice, first)
    const paise = (price && answers(price, choice) ? price : first)?.price_paise
    if (!paise)
        return (
            <>
                {" "}Or nobody does: <Link href="/pricing#cloud" className="link">OneCamp Cloud</Link> is hosted, backed up and updated for you.
            </>
        )
    const tools = toolsBeside(people, paise, pricing.usd_rate)
    const both = tools && tools.both < paise / 100 / pricing.usd_rate ? tools.both : 0
    return (
        <>
            {" "}Or nobody does:{" "}
            <Link href={buyHref(choice)} className="link">
                OneCamp Cloud for {people.toLocaleString("en-US")} {people === 1 ? "person" : "people"} is{" "}
                <MoneyText pricing={pricing} inr={(paise / 100) * 12} per={region?.inIndia ? " a year before GST" : " a year"} />
            </Link>
            , hosted, backed up and updated for you.
            {both > 0
                ? ` At this size Slack Pro and Notion Plus together cost less than Cloud: ${fmt(both * 12)} a year.`
                : tools?.less && ` ${tools.less.name} alone costs less than Cloud: ${fmt(tools.less.usd * 12)} a year.`}
        </>
    )
}

export default CostCalculator
