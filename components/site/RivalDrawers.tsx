"use client"

import { useRef, useState, type KeyboardEvent } from "react"

import type { Paint } from "@/components/site/objects/parts"
import { NewTabMark } from "@/components/ui/icons"
import { onecampRow, rivals } from "@/lib/compare"
import { rovingIndex } from "@/lib/roving"

/** A rival a drawer, in six of the seven paints, so neighbours never match. */
const PAINTS: Paint[] = ["chat", "calls", "calendar", "tables", "docs", "projects"]

/**
 * One rival at a time: choose a drawer and its panel opens, with what that
 * product does better first. All of them are in the page from the start.
 */
export function RivalDrawers() {
  const [at, setAt] = useState(0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const keys = (e: KeyboardEvent) => {
    const to = rovingIndex(e.key, at, rivals.length)
    if (to === null) return
    e.preventDefault()
    setAt(to)
    tabs.current[to]?.focus()
  }
  return (
    <div className="rv">
      <div className="ob-recess" role="tablist" aria-label="Choose a product to compare" onKeyDown={keys}>
        {rivals.map((r, i) => (
          <button key={r.name} ref={(el) => { tabs.current[i] = el }} type="button" role="tab" id={`rv-${i}`} aria-selected={i === at} aria-controls={`rvp-${i}`} tabIndex={i === at ? 0 : -1} data-paint={PAINTS[i % 6]} className="ob-drawer" onClick={() => setAt(i)}>
            {r.name}
            <span aria-hidden="true" className="ob-hole" />
          </button>
        ))}
      </div>
      {rivals.map((r, i) => (
        <div key={r.name} role="tabpanel" id={`rvp-${i}`} aria-labelledby={`rv-${i}`} hidden={i !== at} data-paint={PAINTS[i % 6]} className="rv-open">
          <p className="m-0 text-[17px] font-[620] text-foreground">What {r.name} does better</p>
          <p className="ob-big mt-3 text-[30px] leading-[33px] sm:text-[44px] sm:leading-[46px]">{r.theyWin}.</p>
          <dl>
            <div><dt>What it is</dt><dd>{r.what}{r.also && <> (<a className="link" href={r.also.href} target="_blank" rel="noreferrer">{r.also.label}</a>)</>}</dd></div>
            <div><dt>How you pay</dt><dd>{r.billing}</dd></div>
            <div><dt>What governs its agents</dt><dd>{r.agents}</dd></div>
          </dl>
          <a className="link mt-8 inline-flex min-h-12 items-center gap-1 text-body font-[620]" href={r.source} target="_blank" rel="noreferrer">Read it on {r.name}&apos;s own page <NewTabMark /></a>
        </div>
      ))}
      <div data-paint="plate" className="rv-open rv-ours">
        <p className="ob-big text-[28px] leading-[31px] sm:text-[34px] sm:leading-[37px]">And {onecampRow.name}, by the same three questions</p>
        <dl className="!mt-6">
          <div><dt>What it is</dt><dd>{onecampRow.what}</dd></div>
          <div><dt>How you pay</dt><dd>{onecampRow.billing}</dd></div>
          <div><dt>What governs its agents</dt><dd>{onecampRow.agents}</dd></div>
        </dl>
        <p className="m-0 mt-6 text-body">An agent that follows a channel replies there, tells its sponsor privately, or stays silent.</p>
      </div>
    </div>
  )
}
