"use client"

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react"

import { Icon } from "@/components/ui/icons"
import { AREA, AREAS, type Area } from "@/lib/areas"
import { rovingIndex } from "@/lib/roving"
import { whenIdle } from "../showcase/tourLater"
import { AREA_SAYS } from "./says"
import { DEFAULT_TEAM, TEAM_MAX, TeamName, setTeamName, useTeamName } from "./teamName"

type Pages = typeof import("./pages")

/**
 * One area's screen: a slab in its drawer's colour with the team's name on
 * its brow and the app's own page in it, at its real size.
 */
function Screen({ area, on, first, pages }: { area: Area; on: boolean; first?: ReactNode; pages: Pages | null }) {
  const page = first ?? (pages ? (
    <>
      <div className="hb-fit hidden md:block">{pages.AREA_PAGE[area]()}</div>
      <div className="hb-fit sc md:hidden">{pages.AREA_PHONE[area]()}</div>
    </>
  ) : null)
  return (
    <div className="hb-screen" data-area={area} data-on={on ? "" : undefined}>
      <div className="hb-case">
        <div className="hb-brow"><TeamName /></div>
        <div className="hb-glass">{page}</div>
      </div>
    </div>
  )
}

/**
 * The seven drawers, the screens that stand in the slot above them, and the
 * name plate. The drawers are tabs: pointing at one, pressing it or the
 * arrow keys pull it out, and the one before goes back in. One drawer is
 * always out, so the picture is whole before (and without) any script; it
 * slides out once as the page opens (`data-boot`, in box.css), and after that
 * nothing moves until the reader does.
 */
export function Drawers({ first, firstArea }: { first: ReactNode; firstArea: Area }) {
  const [open, setOpen] = useState<Area>(firstArea)
  const [seen, setSeen] = useState<Area[]>([firstArea])
  const [boot, setBoot] = useState(true)
  const [pages, setPages] = useState<Pages | null>(null)
  const tabs = useRef<Partial<Record<Area, HTMLButtonElement | null>>>({})
  const wait = useRef<number>()
  /** The drawer last asked for: ahead of `open` by the two frames a new screen waits under the lid. */
  const want = useRef<Area>(firstArea)
  const plate = useRef<HTMLInputElement>(null)
  const name = useTeamName()

  useEffect(() => whenIdle(() => void import("./pages").then(setPages)), [])
  useEffect(() => () => window.clearTimeout(wait.current), [])
  // A name written before the page's script arrived is kept.
  useEffect(() => {
    if (plate.current?.value) setTeamName(plate.current.value)
  }, [])

  const pull = (a: Area) => {
    window.clearTimeout(wait.current)
    if (a === want.current) return
    want.current = a
    if (!pages) void import("./pages").then(setPages)
    setBoot(false)
    setSeen((s) => (s.includes(a) ? s : [...s, a]))
    // A frame later, so a screen met for the first time still rises.
    requestAnimationFrame(() => requestAnimationFrame(() => setOpen(want.current)))
  }
  const keys = (e: KeyboardEvent) => {
    const to = rovingIndex(e.key, AREAS.indexOf(want.current), AREAS.length)
    if (to === null) return
    e.preventDefault()
    pull(AREAS[to])
    tabs.current[AREAS[to]]?.focus()
  }

  return (
    <div className="hb-works" data-boot={boot ? "" : undefined}>
      <div className="hb-slot" role="tabpanel" id="hb-screen" aria-labelledby={`hb-tab-${open}`}>
        <p className="sr-only">{AREA_SAYS[open]}</p>
        <div aria-hidden="true" className="contents">
          {seen.map((a) => (
            <Screen key={a} area={a} on={a === open} first={a === firstArea ? first : undefined} pages={pages} />
          ))}
        </div>
      </div>
      <span aria-hidden="true" className="hb-bounce" data-area={open} />
      <span aria-hidden="true" className="hb-front" />
      <span aria-hidden="true" className="hb-recess" />
      <div className="hb-bays" role="tablist" aria-label="What is in OneCamp" onKeyDown={keys}>
        {AREAS.map((a, i) => (
          <div key={a} className="hb-bay" data-area={a} data-on={a === open ? "" : undefined} style={{ "--i": i } as CSSProperties}>
            <span aria-hidden="true" className="hb-cast" />
            <span aria-hidden="true" className="hb-wall" data-side="left" />
            <span aria-hidden="true" className="hb-wall" data-side="right" />
            <span aria-hidden="true" className="hb-tray" />
            <button
              ref={(el) => { tabs.current[a] = el }}
              id={`hb-tab-${a}`}
              type="button"
              role="tab"
              aria-selected={a === open}
              aria-controls="hb-screen"
              tabIndex={a === open ? 0 : -1}
              className="hb-face"
              onPointerEnter={(e) => {
                if (e.pointerType !== "mouse") return
                window.clearTimeout(wait.current)
                wait.current = window.setTimeout(() => pull(a), 70)
              }}
              onPointerLeave={() => window.clearTimeout(wait.current)}
              onClick={() => pull(a)}
            >
              <span className="hb-name">{AREA[a].label}</span>
              <span aria-hidden="true" className="hb-pull" />
            </button>
          </div>
        ))}
      </div>
      <div className="hb-strip">
        <span aria-hidden="true" className="hb-lamp" />
        <label className="hb-plate">
          <span className="sr-only">Your team&apos;s name, on the box</span>
          <span className="hb-write" data-value={name || DEFAULT_TEAM}>
            <input ref={plate} dir="auto" value={name} placeholder={DEFAULT_TEAM} maxLength={TEAM_MAX} size={1} autoComplete="off" spellCheck={false} onChange={(e) => setTeamName(e.target.value)} />
          </span>
        </label>
        <span aria-hidden="true" className="hb-hint">
          {name.trim() ? "Yours." : <><Icon d="M4.5 19.5l.8-3.6L15.6 5.6a1.98 1.98 0 0 1 2.8 2.8L8.1 18.7zM13.5 7.7l2.8 2.8" size={15} />Write your team&apos;s name</>}
        </span>
        <span aria-hidden="true" className="hb-mark">OneCamp</span>
      </div>
    </div>
  )
}
