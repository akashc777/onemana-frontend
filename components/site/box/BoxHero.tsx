import type { ReactNode } from "react"
import Link from "next/link"

import { ButtonLink } from "@/components/ui/Button"
import { FREE_SEATS } from "@/lib/freePlan"
import { site } from "@/lib/site"
import { DESK, PHONE, Shell } from "./Shell"
import { Drawers } from "./Drawers"
import { AREA_PAGE, AREA_PHONE } from "./pages"
import "./box.css"

/** A cable along the floor: its shadow, the cable, the light along it and its weave. */
const CABLE = "M18 306 C -54 306 -66 356 -146 356 C -250 356 -262 276 -334 276 C -396 276 -398 346 -334 346 C -258 346 -292 268 -420 268 C -560 268 -604 330 -760 330 C -900 330 -1000 300 -1500 306"

/**
 * THE HOME PAGE'S HERO: the box you own. OneCamp is drawn as the object it
 * is for the people who run it: one small server on the floor, seven drawers
 * in the seven area colours, and the app itself standing in the slot in its
 * lid. Pull a drawer and its screen comes up. The name plate is a text
 * field, and the screens take the name written on it.
 *
 * `facts` stand on the same floor, whose edge is where the next section
 * starts.
 */
export function BoxHero({ facts }: { facts: ReactNode }) {
  return (
    <section className="hb">
      <div className="hb-stage container-x">
        <div className="hb-words">
          <h1 className="hb-h1">Your team&apos;s chat, docs and calls, on a server you own.</h1>
          <p className="hb-lead">
            One <Link href="/open-source" className="tap-target">open-source</Link> app in place of Slack, Notion and Zoom. Put it on your own Ubuntu or Debian server, even a small one.
          </p>
          <div className="hb-ways">
            <ButtonLink href={site.demoStartUrl} external variant="brand" size="xl">
              Try the live demo
            </ButtonLink>
            <p>
              <Link href="/free" className="tap-target">Install free</Link> for up to {FREE_SEATS} people
            </p>
          </div>
        </div>
        <div className="hb-scene">
          <svg aria-hidden="true" className="hb-cable hb-desk-only" width="1" height="1" focusable="false">
            <path d={CABLE} />
            <path d={CABLE} />
            <path d={CABLE} />
            <path d={CABLE} />
          </svg>
          <span aria-hidden="true" className="hb-ground" />
          <Shell geo={DESK} id="hb-d" className="hb-desk-only" />
          <Shell geo={PHONE} id="hb-p" className="hb-phone-only" />
          <Drawers
            firstArea="chat"
            first={
              <>
                <div className="hb-fit hidden md:block">{AREA_PAGE.chat()}</div>
                <div className="hb-fit sc md:hidden">{AREA_PHONE.chat()}</div>
              </>
            }
          />
        </div>
      </div>
      <div className="hb-facts container-x">{facts}</div>
    </section>
  )
}
