"use client"

// landing-diet: product-mock -- the text below is simulated PRODUCT UI (a channel
// thread, a tool call and an audit row), not marketing copy, and the word budget
// counts prose a visitor reads. The section's own heading and link line are
// counted, and they are what the plan budgets for this section.

/**
 * GovernedDemo — the one path the product is sold on, walked through, on the
 * home page's night section (design v3, site.md H6).
 *
 * WHY. The site sells a refusal on the record, so the page that makes the
 * claim shows it: Priya asks, her agent tries, it is refused, and the
 * decision is written down. The hero already plays this story, so this card
 * is the evidence at rest: it opens on the finished state (the refusal, its
 * audit row, the record's line with Prove it) and never moves by itself.
 * "Replay" plays the four steps once, 1.1s each; under reduced motion it
 * steps through them without movement. The refusal arrives as the product
 * marks one, its tag popping in where the call is, not stamped or shaken:
 * the call card stays put and only its state changes.
 *
 * THE ROW IS THE PRODUCT'S OWN. `mcp.tool_call.refused` is the action the MCP
 * layer actually writes, one row per decision, carrying the tool, the named
 * agent, the human who authorised it and the reason. "You are not a member of
 * this channel" is the sentence the permission layer produces, quoted rather
 * than written for marketing.
 *
 * IT SAYS WHAT IT IS. "Interactive walkthrough" and not "live app": there is no
 * session behind it. The live demo is one link away and a reader can check.
 *
 * Colour: the agent is indigo, the refusal berry and the chain dusk (G7).
 */

import React from "react"
import Link from "next/link"
import { AgentSquare, Face } from "@/components/ui/v3"

interface Step {
    /** What this step is, in the reader's terms. */
    label: string
    /** The line the thread gains at this step, if any. */
    said?: { who: string; text: string; agent?: boolean }
    /** The tool call's state at this step. */
    call?: "pending" | "refused"
}

export const STEPS: Step[] = [
    {
        label: "Priya asks",
        said: { who: "Priya N.", text: "@Release Captain post the Q3 numbers in #finance" },
    },
    {
        label: "The agent calls a tool",
        said: { who: "Release Captain", text: "Posting to #finance", agent: true },
        call: "pending",
    },
    { label: "It is refused", call: "refused" },
    { label: "The decision is on the record", call: "refused" },
]

/** Steps at which the audit row is visible. */
const AUDIT_FROM = 3

/** One step's length when the walkthrough plays (site.md H6). */
const STEP_MS = 900

/**
 * The row the MCP layer actually writes, quoted rather than composed for
 * marketing. One row per decision, not an attempt followed by an outcome, and
 * it carries the tool, the named agent, the human who authorised it and the
 * reason. Exported so a test can hold the page to the product's own shape.
 */
export const AUDIT_ROW = {
    action: "mcp.tool_call.refused",
    seq: "#1412",
    fields: [
        ["tool", "channel.post"],
        ["agent", "Release Captain"],
        ["authorised by", "Priya N."],
        ["reason", "not a member of #finance"],
    ] as const,
    hashes: "prev 9f2c…41ab → this 7d10…c8e5",
}

/** The card opens on the last step: the evidence, not the build-up. */
export const OPEN_STEP = STEPS.length - 1

function usePrefersReducedMotion(): boolean {
    const [reduced, setReduced] = React.useState(false)
    React.useEffect(() => {
        const q = window.matchMedia("(prefers-reduced-motion: reduce)")
        setReduced(q.matches)
        const onChange = () => setReduced(q.matches)
        q.addEventListener("change", onChange)
        return () => q.removeEventListener("change", onChange)
    }, [])
    return reduced
}

export const GovernedDemo: React.FC = () => {
    const reduced = usePrefersReducedMotion()
    const [step, setStep] = React.useState(OPEN_STEP)
    const [playing, setPlaying] = React.useState(false)
    // Motion only after Replay: the still figure draws nothing in on load.
    const [moved, setMoved] = React.useState(false)

    React.useEffect(() => {
        if (!playing) return
        if (step >= STEPS.length - 1) {
            setPlaying(false)
            return
        }
        const t = setTimeout(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), STEP_MS)
        return () => clearTimeout(t)
    }, [playing, step])

    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "ArrowRight") setStep((s) => Math.min(s + 1, STEPS.length - 1))
        if (e.key === "ArrowLeft") setStep((s) => Math.max(s - 1, 0))
    }

    const call = STEPS[step].call
    const done = step >= AUDIT_FROM

    return (
        <figure className="hm-scene" data-step={step} data-moved={moved ? "" : undefined} onKeyDown={onKeyDown}>
            <figcaption className="hm-cap">Interactive walkthrough. Same permission rules as production.</figcaption>

            {/* What is asked, and what the agent says. */}
            <ol className="hm-talks">
                {STEPS.slice(0, step + 1).map((s) => s.said && (
                    <li key={s.said.who} data-agent={s.said.agent ? "" : undefined}>
                        {s.said.agent ? <AgentSquare size={40} /> : <Face initials="PN" hue="berry" size={40} />}
                        <p><b>{s.said.who}</b>{s.said.agent && " · agent"}<br />{s.said.text}</p>
                    </li>
                ))}
            </ol>

            {/* The box: three channels, one of them locked to her and so to it. */}
            <div className="hm-safe">
                <div className="hm-chans">
                    <span data-area="chat">#design</span>
                    <span data-area="projects">#launch</span>
                    <span data-area="calls" className="hm-locked">
                        #finance
                        <svg aria-hidden="true" viewBox="0 0 48 60" width="48" height="60" className="hm-lock"><path d="M12 28V18a12 12 0 0 1 24 0v10" /><rect x="4" y="26" width="40" height="32" rx="8" /><circle cx="24" cy="41" r="4.5" /></svg>
                        <span aria-hidden="true" className="hm-reach"><AgentSquare size={56} /></span>
                    </span>
                </div>
                <p className="hm-verdict">
                    <span className="font-mono">channel.post</span>{" "}
                    {call === "refused" ? <><b>Refused</b> You are not a member of this channel.</> : call ? "Checking Priya's membership, now." : "Waiting."}
                </p>
                <span aria-hidden="true" className="hm-mouth" />
            </div>

            {/* The record comes out of the box as it is written. */}
            <div className="hm-printer">
                <div className="hm-strip" aria-hidden={!done}>
                    <p><b>{AUDIT_ROW.action}</b> {AUDIT_ROW.seq}</p>
                    <dl>
                        {AUDIT_ROW.fields.map(([k, v]) => (
                            <React.Fragment key={k}>
                                <dt>{k}</dt>
                                <dd>{v}</dd>
                            </React.Fragment>
                        ))}
                    </dl>
                    <p translate="no">{AUDIT_ROW.hashes}</p>
                    <Link href="/verify" tabIndex={done ? undefined : -1}>Prove it</Link>
                </div>
            </div>

            <div className="hm-play">
                <button
                    type="button"
                    onClick={() => {
                        if (reduced) {
                            setStep((s) => (s >= STEPS.length - 1 ? 0 : s + 1))
                            return
                        }
                        setMoved(true)
                        setStep(0)
                        setPlaying(true)
                    }}
                >
                    {playing ? "Playing" : reduced && !done ? "Next step" : "Replay"}
                </button>
                <p aria-live="polite">{STEPS[step].label}</p>
            </div>
        </figure>
    )
}

export default GovernedDemo
