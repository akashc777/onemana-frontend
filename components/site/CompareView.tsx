import Link from "next/link";
import { Box, OneAgainstMany, PageTop } from "@/components/site/objects/parts";
import { RivalDrawers } from "@/components/site/RivalDrawers";
import { Section } from "@/components/ui/Section";
import CostCalculator from "@/components/site/CostCalculator";
import type { Pricing } from "@/lib/pricing";
import {
    AGENTS_CHECKED,
    CLAIMS_CHECKED,
    RECORD_KEEPING_IN_FORCE,
    agentsYouBring,
    RECORD_KEEPING_SOURCE,
    cancels,
    killQuestion,
    recordKeeping,
    rivalsLine,
} from "@/lib/compare";
import { PEOPLE } from "@/lib/freePlan";
import { site } from "@/lib/site";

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
 * from the page it was read from. The concessions are our judgement, dated, and
 * the page does not pretend they are sourced.
 *
 * No count is typed here: rivalsLine and countWord work them out from the list
 * in lib/compare.ts, so a rival added or dropped cannot leave a wrong number.
 */
export function CompareView({ pricing }: { pricing: Pricing }) {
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

            {/* The question, on the agents' paint: the page's actual argument. */}
            <section data-paint="agents" className="ob-paint">
                <div className="container-x py-section sm:py-section-lg">
                    <p className="m-0 text-[19px] font-[620]">Ask every one of us the same thing</p>
                    <blockquote className="ob-big m-0 mt-5 max-w-[21em] text-[32px] leading-[35px] sm:text-[52px] sm:leading-[54px]">{killQuestion}</blockquote>
                    <p className="m-0 mt-8 max-w-[640px] text-[19px] leading-[29px]">
                        OneCamp: yes. The demo sends an agent at a channel its person is not in, and hands back the refusal with its place in the chain.
                        Download that record and <a href="/verify" className="link">the verifier</a> recomputes every row in your browser. No account, no upload.
                    </p>
                    <div className="mt-9 flex flex-wrap gap-3">
                        <a href={site.demoDrillUrl()} target="_blank" rel="noreferrer" className="ob-plate-btn">Run the drill in the demo</a>
                        <a href="/verify" className="inline-flex min-h-12 items-center px-4 font-[620] underline underline-offset-4">Check a record yourself</a>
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
                                    <h3 className="ob-mid text-[22px] leading-7"><a href={a.source} target="_blank" rel="noreferrer" className="link-quiet">{a.name}</a></h3>
                                    <p className="m-0 mt-2 text-foreground">{a.connects}.</p>
                                    <p className="m-0 mt-2 text-muted-foreground">{a.billing}.</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </Box>
                <p className="mt-12 max-w-[720px] text-body text-foreground">
                    Each joins as a named agent acting for a person: it reaches no further than that person can, and stops when you pause it. OneCamp is one licence for{" "}
                    {PEOPLE.licence.toLowerCase()}, so an agent is never another seat. Checked {AGENTS_CHECKED}.
                </p>
            </Section>

            {/* What the law asks a deployer to keep, as the printed strip that answers it. */}
            <section className="ob-top" style={{ "--floor": "62%" } as React.CSSProperties}>
                <div className="container-x grid gap-10 pb-section sm:pb-section-lg lg:grid-cols-[1fr_1.5fr] lg:gap-16">
                    <div>
                        <h2 className="ob-big ob-h2">The record the law now asks for</h2>
                        <p className="mt-5 text-body text-muted-foreground">The EU AI Act&apos;s record-keeping obligations came into full application on {RECORD_KEEPING_IN_FORCE}.</p>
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
                                No software meets a regulation for you, and anyone selling you that promise is selling something they cannot deliver. You can check every line here on a running install. Whether it satisfies an obligation is for you and your counsel.{" "}
                                <a href={RECORD_KEEPING_SOURCE} target="_blank" rel="noreferrer" className="font-[620] underline underline-offset-4">Read Article 12</a>.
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
                <div className="mt-10 grid gap-x-12 gap-y-8 sm:grid-cols-2">
                    {/* The tool over what replaces it, the hairline under the
                        cell: a short line used to sit beside its tool and a
                        long one under it, and each column's hairlines fell
                        where its own text ended. */}
                    {cancels.map((c) => (
                        <div key={c.tool}>
                            <h3 className="ob-mid text-[24px] leading-8 line-through decoration-[#e8590c] decoration-[3px]">{c.tool}</h3>
                            <p className="mt-1 text-body text-muted-foreground">{c.surface}</p>
                        </div>
                    ))}
                </div>
                <div className="mt-8">
                    <p className="max-w-2xl text-small text-muted-foreground">
                        If your team lives in one of those tools and nothing else, buy that tool. OneCamp is worth it
                        when the work crosses four of them and you want one set of permissions over the lot, including
                        the permissions an agent inherits.{" "}
                        <Link href="/pricing" className="link">
                            See what it costs
                        </Link>
                        .
                    </p>
                </div>
            </Section>
        </>
    );
}
