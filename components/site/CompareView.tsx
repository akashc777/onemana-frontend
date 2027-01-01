import { Fragment } from "react";
import Link from "next/link";
import { Box, OneAgainstMany, PageTop } from "@/components/site/objects/parts";
import { RivalDrawers } from "@/components/site/RivalDrawers";
import { Section } from "@/components/ui/Section";
import CostCalculator from "@/components/site/CostCalculator";
import type { Pricing } from "@/lib/pricing";
import {
    AGENTS_CHECKED,
    CLAIMS_CHECKED,
    RECORD_KEEPING_FROM,
    agentsYouBring,
    RECORD_KEEPING_SOURCE,
    cancels,
    killQuestion,
    recordKeeping,
    rivalsLine,
} from "@/lib/compare";
import { FREE_SEATS, PEOPLE } from "@/lib/freePlan";

/**
 * The comparison page.
 *
 * The homepage deliberately does not argue "replaces Slack, Notion, Asana,
 * Zoom" any more. This is where that argument lives, because the person who
 * lands here typed the comparison into a search box and is owed a real answer
 * rather than a redirect to a product tour.
 *
 * It is ordered the way a sceptic reads: the concession first, then the claim,
 * then the way to check the claim without talking to anyone. Leading with where
 * the rivals win is not modesty. It is the only thing that makes the next
 * section worth reading, and every rival's row in the table is one link away
 * from the page it was read from. The concessions are our judgement, dated.
 *
 * No count is typed here: rivalsLine and countWord work them out from the list
 * in lib/compare.ts, so a rival added or dropped cannot leave a wrong number.
 */
export function CompareView({ pricing }: { pricing: Pricing }) {
    const articles = Array.from(new Set(recordKeeping.map((r) => r.article))).sort((a, b) => a - b);
    return (
        <>
            <PageTop title="One box, or a pile of them" lead={`${rivalsLine()}. What each does better than OneCamp comes first, with a link to its own page.`} object={<OneAgainstMany />} />

            <Section>
                <h2 className="ob-big ob-h2 mb-10">Open one, and see where we lose</h2>
                <RivalDrawers />
                <p className="mt-6 text-small text-muted-foreground lg:ml-[320px]">
                    Read from each one&apos;s own page in {CLAIMS_CHECKED}. If one of these is out of date, it is our error and worth telling us about.
                </p>
            </Section>

            {/* The question a buyer has of any of us, on the neutral plate: it is about no one area. */}
            <section data-paint="plate" className="ob-paint">
                <div className="container-x py-section sm:py-section-lg">
                    <p className="m-0 text-[19px] font-[620]">Ask every one of us the same thing</p>
                    <blockquote className="ob-big m-0 mt-5 max-w-[21em] text-[32px] leading-[35px] sm:text-[52px] sm:leading-[54px]">{killQuestion}</blockquote>
                    <p className="m-0 mt-8 max-w-[640px] text-[19px] leading-[29px]">
                        On your own server, nothing: OneCamp is free there for up to {FREE_SEATS} people, or a licence you pay for once that never runs out. Your work is already on your machine, and it keeps running.
                    </p>
                    <p className="m-0 mt-4 max-w-[640px] text-[19px] leading-[29px]">
                        On OneCamp Cloud you have 14 days after the paid time ends, and then we wipe the server. Take your work out before that: <a href="/security#when-you-stop-paying" className="link">Security</a> says what you can export.
                    </p>
                    <div className="mt-9 flex flex-wrap gap-3">
                        <a href="/free" className="ob-plate-btn">Install free</a>
                        <a href="/pricing" className="link inline-flex min-h-12 items-center px-4 font-[620]">See the prices</a>
                    </div>
                </div>
            </section>

            {/* The agents a buyer already pays for plug into the back of the box. */}
            <Section>
                <h2 className="ob-big ob-h2">Already paying for an agent? Plug it in.</h2>
                <Box className="mt-12" front="!p-7 sm:!p-12">
                    <ul className="ports m-0 list-none p-0">
                        {agentsYouBring.map((a) => (
                            <li key={a.name} className="port">
                                <span aria-hidden="true" className="port-hole" />
                                <div>
                                    <h3 className="ob-mid ob-h5"><a href={a.source} target="_blank" rel="noreferrer" className="link-quiet tap-target">{a.name}</a></h3>
                                    <p className="m-0 mt-2 text-foreground">{a.connects}.</p>
                                    <p className="m-0 mt-2 text-muted-foreground">{a.billing}.</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </Box>
                <p className="mt-12 max-w-[720px] text-body text-foreground">
                    An admin allows outside agents first. Each then joins as a named agent acting for a person: it reaches no further than that person can, and stops when you pause it. OneCamp is one licence for{" "}
                    {PEOPLE.licence.toLowerCase()}, so an agent is never another seat. Checked {AGENTS_CHECKED}.
                </p>
            </Section>

            {/* What the EU AI Act asks to be recorded, from when and of which systems, as the printed strip that answers it. */}
            <section className="ob-top" style={{ "--floor": "62%" } as React.CSSProperties}>
                <div className="container-x grid gap-10 pb-section sm:pb-section-lg lg:grid-cols-[1fr_1.5fr] lg:gap-16">
                    <div>
                        <h2 className="ob-big ob-h2">The record the EU AI Act asks for</h2>
                        <p className="mt-5 text-body text-muted-foreground">It applies from {RECORD_KEEPING_FROM} to the high-risk AI systems of the Act&apos;s Annex III, such as those for hiring or credit.</p>
                    </div>
                    <div>
                        <div aria-hidden="true" className="h-4 rounded-full bg-[var(--ob-slot)]" />
                        <div className="strip mx-5 -mt-2">
                            <dl className="m-0 grid gap-6">
                                {recordKeeping.map((r) => (
                                    <div key={r.asked}><dt className="font-[680] text-foreground">{r.asked}</dt><dd className="m-0 mt-1 text-foreground">{r.produced}</dd></div>
                                ))}
                            </dl>
                            <p className="mb-0 mt-8 text-small text-muted-foreground">
                                No software meets a regulation for you, and anyone selling you that promise is selling something they cannot deliver. You can check every line here on a running install. Whether yours is such a system depends on what you use it for, and whether this satisfies an obligation is for you and your counsel.{" "}
                                Read{" "}
                                {articles.map((n, i) => (
                                    <Fragment key={n}>{i > 0 && (i === articles.length - 1 ? " and " : ", ")}<a href={`${RECORD_KEEPING_SOURCE}${n}/`} target="_blank" rel="noreferrer" className="link font-[620]">Article&nbsp;{n}</a></Fragment>
                                ))}.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            <Section>
                <h2 className="ob-big ob-h2">How many of you are there?</h2>
                <div className="mt-8">
                    <CostCalculator lifetimeUsd={pricing.lifetime_usd} pricing={pricing} />
                </div>
                <h2 className="ob-big ob-h2 mt-24">What a small team stops paying for</h2>
                <div className="mt-10 grid gap-x-12 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
                    {/* The tool, struck out by the cable's own orange, over what does its work here. */}
                    {cancels.map((c) => (
                        <div key={c.tool}>
                            <h3 className="ob-mid ob-h4 line-through decoration-[color:var(--ob-cable)] decoration-[3px]">{c.tool}</h3>
                            <p className="mt-1 text-body text-muted-foreground">{c.surface}</p>
                        </div>
                    ))}
                </div>
                <div className="mt-8">
                    <p className="max-w-[720px] text-[19px] leading-[29px] text-foreground">
                        Not a feature-for-feature swap. If your team lives in one of those tools and nothing else, buy that tool. OneCamp is worth it
                        when the work crosses four of them and you want one set of permissions over the lot, including
                        the permissions an agent inherits.{" "}
                        <Link href="/pricing" className="au-link">
                            See what it costs
                        </Link>
                        .
                    </p>
                </div>
            </Section>
        </>
    );
}
