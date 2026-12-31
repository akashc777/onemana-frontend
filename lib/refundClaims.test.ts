import { readFileSync, readdirSync, statSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

import { legalPages } from "./legalPages"

/**
 * There are no refunds, and there is no exception: no page, component or policy
 * of the site speaks of one, or of money going back.
 *
 * WHY THIS EXISTS. It already went wrong. The landing page carried the line
 * "Instant license key · GST invoice · 30-day refund policy", with the last part
 * linking to /refund-policy, whose first sentence is "We do not provide refunds
 * for our product OneCamp". A promise on the page a buyer decides from,
 * contradicted by the page it links to, is the worst arrangement of those two
 * facts: it is the reason someone buys and the reason they are angry afterwards.
 *
 * The policies are read like every page, and the refund policy has to go on
 * refusing: a policy that says less would leave the pages nothing to agree with.
 */

/**
 * Where customer-facing copy lives. Admin screens describe a mistaken or double charge put right by hand.
 *
 * `lib` IS HERE BECAUSE ITS ABSENCE MADE THIS TEST DECORATIVE. The bullet points
 * under both plans on the checkout page, and the ones on the home page, are string
 * arrays in lib/content.ts. They are the most likely place for a refund promise to
 * be typed, because they are the list of reasons to buy, and they were the one
 * place this check could not see. Adding "30-day money-back guarantee" to
 * lifetimeBenefits passed cleanly.
 *
 * That is the same failure the file it was written to prevent: a promise on the
 * page a buyer decides from, contradicted by the page it links to. A guard with a
 * hole in the shape of the thing it guards is worse than none, because it is
 * believed.
 */
const COPY_ROOTS = ["app", "components", "content", "hooks", "lib"]

/** Directories of internal tooling, which legitimately talk about refunding an order. */
const NOT_MARKETING = ["components/admin", "app/admin"]

/**
 * A refund window or guarantee, an exception to no refunds, and money going
 * back. Deliberately about the SHAPE of a promise rather than one sentence, so
 * a reworded version is caught too.
 */
const REFUND_PROMISE = [
    /\b\d+[- ]day\s+(?:money[- ]back|refund)/i,
    /money[-_ ]?back/i,
    /\brefund\s+guarantee/i,
    /\bfull\s+refund\b/i,
    /\brisk[- ]free\b/i,
    /\b(?:we|you)(?:['’](?:ll|ve|re))?\s+(?:will\s+)?(?:process|give|issue|make|get|receive)\s+(?:a\s+|your\s+)?refunds?\b/i,
    /\brefunds?\b[^.]{0,60}\b(?:exception|except|unless)\b|\bexception\b[^.]{0,60}\brefunds?\b/i,
    /\bpayments are final,|\botherwise payments are final\b/i,
    /\bsen(?:d|ds|t|ding)\s+(?:(?:it|all of it|everything|(?:your|the|all) money)\s+)?back\b/i,
    /\b(?:money|payment|you paid)\b[^.]{0,40}\b(?:goes|go|going|went|gone|comes|sent|paid|given|returned)\s+back\b/i,
]

/**
 * Remove comments before matching.
 *
 * Without this the check fires on its own history: the comment in app/page.tsx
 * explaining why the "30-day refund policy" line was removed quotes the line, and
 * a scanner that reads it flags the explanation as the offence. Anyone documenting
 * a similar removal would trip it again, and the obvious workaround (reword the
 * comment until the test is happy) makes the codebase worse to read.
 *
 * The line-comment pattern requires whitespace or a line start before the slashes
 * so that a URL keeps its "https://".
 */
function stripComments(src: string): string {
    return src
        .replace(/\/\*[\s\S]*?\*\//g, " ") // block, which also covers JSX {/* ... */}
        .replace(/(^|\s)\/\/[^\n]*/g, "$1") // line, but not the // in a URL
}

function walk(dir: string, out: string[] = []): string[] {
    let entries: string[]
    try {
        entries = readdirSync(dir)
    } catch {
        return out
    }
    for (const entry of entries) {
        if (entry === "node_modules" || entry.startsWith(".")) continue
        const p = join(dir, entry)
        if (NOT_MARKETING.some((skip) => p.startsWith(skip))) continue
        if (statSync(p).isDirectory()) walk(p, out)
        else if (/\.(tsx?|md)$/.test(p) && !/\.test\.tsx?$/.test(p)) out.push(p)
    }
    return out
}

/** True when the published policy refuses refunds outright. */
function policyRefusesRefunds(): boolean {
    const body = legalPages["refund-policy"]?.bodyHtml ?? ""
    return /\bdo not provide refunds\b|\bno refunds\b/i.test(body)
}

describe("refund claims in customer-facing copy", () => {
    it("speaks of no refund, no exception and no money going back", () => {
        const offenders: string[] = []
        for (const root of COPY_ROOTS) {
            for (const file of walk(root)) {
                // Markdown has no code comments; the .replace calls are harmless there.
                const src = stripComments(readFileSync(file, "utf8"))
                for (const pattern of REFUND_PROMISE) {
                    const hit = src.match(pattern)
                    if (hit) offenders.push(`${file}: ${hit[0]}`)
                }
            }
        }

        expect(
            offenders,
            "the site speaks of a refund, of an exception to no refunds or of money going back. There are none: remove the words.",
        ).toEqual([])
    })

    it("still has a published refund policy to check against", () => {
        // Without this, deleting the policy would make the test above pass by
        // vacuum rather than by compliance.
        expect(legalPages["refund-policy"]?.bodyHtml ?? "").not.toBe("")
        expect(policyRefusesRefunds()).toBe(true)
    })
})
