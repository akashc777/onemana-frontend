"use client"

// landing-diet: product-mock -- the text below is simulated PRODUCT UI (a channel
// thread, a post being tried and the note left behind), not marketing copy, and
// the word budget counts prose a visitor reads. The section's own heading and
// link line are counted, and they are what the plan budgets for this section.

/**
 * GovernedDemo — an agent held to what its person may do, walked through, on
 * the home page's night section (design v3, site.md H6).
 *
 * WHY. The section says an agent can't do more than its person, so it shows
 * one: Priya asks, her agent tries, it is stopped, and a note says so. The
 * hero already plays this story, so this card opens on the finished state and
 * never moves by itself. "Replay" plays the four steps once; under reduced
 * motion it steps through them without movement. The card of the box stays put
 * and only its state changes.
 *
 * THE NOTE IS FOR A PERSON. It says who tried what, for whom, that it was
 * stopped, why and when: what the app's own record says, without the names
 * its code uses. Whoever needs the record itself reads it on /for/compliance.
 * "You are not a member of this channel" is the sentence the permission layer
 * answers with, quoted rather than written for marketing.
 *
 * IT SAYS WHAT IT IS. "Interactive walkthrough" and not "live app": there is no
 * session behind it. The live demo is one link away and a reader can check.
 *
 * Colour: the agent is indigo and the refusal berry (G7).
 */

import React from "react"
import { AgentSquare, Face } from "@/components/ui/v3"
import { Padlock } from "@/components/site/home/drawings"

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
        label: "Her agent tries",
        said: { who: "Release Captain", text: "Posting to #finance", agent: true },
        call: "pending",
    },
    { label: "It is stopped", call: "refused" },
    { label: "Priya can see what happened", call: "refused" },
]

/** The step at which the note is out. */
const NOTE_FROM = 3

/** One step's length when the walkthrough plays (site.md H6). */
const STEP_MS = 900

/**
 * The note: who tried what, for whom, why it was stopped, and when. Exported
 * so a test can hold the drawing to it.
 */
export const NOTE = {
    agent: "Release Captain",
    person: "Priya N.",
    tried: "tried to post in #finance",
    why: "Priya is not a member of that channel.",
    when: "Today at 2:14 PM",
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
    const done = step >= NOTE_FROM

    return (
        <figure className="hm-scene" data-step={step} data-moved={moved ? "" : undefined} onKeyDown={onKeyDown}>
            <figcaption className="hm-cap">Interactive walkthrough. The app follows the same rules.</figcaption>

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
                        <Padlock />
                        <span aria-hidden="true" className="hm-reach"><AgentSquare size={56} /></span>
                    </span>
                </div>
                <p className="hm-verdict">
                    {call === "refused" ? <><b>Stopped</b> You are not a member of this channel.</> : call ? "Checking Priya's membership, now." : "Waiting."}
                </p>
                <span aria-hidden="true" className="hm-mouth" />
            </div>

            {/* The note comes out of the box as it is written. */}
            <div className="hm-printer">
                <div className="hm-strip" aria-hidden={!done}>
                    <p>{NOTE.agent}, working for {NOTE.person}, {NOTE.tried}.</p>
                    <p><b>Stopped.</b> {NOTE.why}</p>
                    <p><small>{NOTE.when}</small></p>
                </div>
            </div>

            <div className="hm-play">
                <button
                    type="button"
                    className="min-h-12"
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
