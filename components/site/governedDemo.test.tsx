import { readFileSync } from "node:fs"
import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { GovernedDemo, NOTE, OPEN_STEP, STEPS } from "@/components/site/GovernedDemo"

/**
 * Node, no DOM, in this repo's idiom: the data and the one decision are
 * exported, so what must not drift is asserted directly, and the markup is
 * checked by rendering to a string the way the stat-strip bug was.
 */

describe("the governed walkthrough", () => {
    // The note is for a person: who, for whom, what it tried, that it was
    // stopped and why, and when. The names the code uses, the hashes and the
    // page that checks them are for an auditor, and stay on /for/compliance.
    it("leaves a note a person can read", () => {
        const strip = renderToString(<GovernedDemo />).split('class="hm-strip"')[1].split('class="hm-play"')[0].replace(/<!-- -->/g, "")
        for (const said of [NOTE.agent, NOTE.person, NOTE.tried, "Stopped", NOTE.why, NOTE.when]) expect(strip).toContain(said)
        expect(strip).not.toMatch(/mcp\.|channel\.post|authorised by|hash|prev |<a |Prove/)
    })

    it("walks one path and ends on the refusal", () => {
        expect(STEPS).toHaveLength(4)
        expect(STEPS[STEPS.length - 1].call).toBe("refused")
        expect(STEPS[0].call).toBeUndefined()
    })

    // The hero plays this same #finance story, so this card is the evidence
    // at rest: it opens finished and never plays by itself, only on Replay.
    it("opens on the evidence and never plays by itself", () => {
        expect(OPEN_STEP).toBe(STEPS.length - 1)
        const src = readFileSync("components/site/GovernedDemo.tsx", "utf8")
        expect(src).not.toMatch(/IntersectionObserver|setInterval/)
        expect(src).toMatch(/setPlaying\(true\)/)
    })

    it("says what it is, and does not claim to be the live app", () => {
        const html = renderToString(<GovernedDemo />)
        expect(html).toContain("Interactive walkthrough")
        expect(html).toMatch(/follows the same rules/i)
        expect(html).not.toMatch(/live app/i)
    })

    // The server render is what a crawler, a no-JS reader and a reader who
    // asked for less motion get: the refusal and the note, with nothing
    // drawing itself in.
    it("renders the evidence, still, on the server", () => {
        const html = renderToString(<GovernedDemo />)
        expect(html).toContain("#finance")
        expect(html).toContain("Priya N.")
        expect(html).toContain("You are not a member of this channel.")
        expect(html).toContain(">Replay<")
        expect(html).not.toMatch(/\bfx-(slide|shake|stamp|spring)\b/)
    })

    // The steps have no dots to press: Replay plays them, and the line under
    // it names the step on screen, in a live region, as each one arrives.
    it("names the step on screen for a screen reader", () => {
        const html = renderToString(<GovernedDemo />)
        expect(html).toContain(`<p aria-live="polite">${STEPS[OPEN_STEP].label}</p>`)
        for (const [i, s] of STEPS.entries()) expect(s.label, `step ${i + 1} has no label`).toMatch(/\w/)
    })

    // The permission layer's own sentence, quoted rather than paraphrased.
    it("quotes the refusal rather than writing one", () => {
        expect(STEPS.some((s) => s.call === "refused")).toBe(true)
        const html = renderToString(<GovernedDemo />)
        expect(html).not.toContain("denied by policy")
    })
})
