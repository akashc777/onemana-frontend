"use client"

// landing-diet: product-mock -- the words in the tiles are simulated PRODUCT UI
// (a poll, a huddle, a doc, a goal, a booking page and a formula), not copy.
import { useState, type ReactNode } from "react"
import Link from "next/link"
import { Icon } from "@/components/ui/icons"
import { AREA } from "@/lib/areas"
import { BOX_AREAS, BOX_ALSO, type BoxArea } from "./features"

/** One painted tile: the area's name, the one thing to do, and where its features are explained. */
function Tile({ area, children }: { area: BoxArea; children: ReactNode }) {
  const { features, also } = BOX_AREAS.find((a) => a.area === area)!
  return (
    <li id={`box-${area}`} data-area={area} className="hm-tile">
      <h3>{AREA[area].label}</h3>
      <div className="hm-do">{children}</div>
      <p className="hm-links">
        {features.map((f) => (
          <Link key={f.href} href={f.href}>{f.name}</Link>
        ))}
        {also && <span>{also}</span>}
      </p>
    </li>
  )
}

/** Eight sparks thrown from where you pressed, once. */
function Burst({ n }: { n: number }) {
  return n ? <span key={n} aria-hidden="true" className="hm-burst">{Array.from({ length: 8 }, (_, i) => <i key={i} style={{ rotate: `${i * 45}deg` }} />)}</span> : null
}

function Poll() {
  const [mine, setMine] = useState<number | null>(null)
  const votes = [6, 2].map((v, i) => v + (mine === i ? 1 : 0))
  const all = votes[0]! + votes[1]!
  return (
    <div role="group" aria-label="Ship the launch page Friday?">
      <p className="hm-say">Ship the launch page Friday?</p>
      {["Yes, Friday", "After the load test"].map((label, i) => (
        <button key={label} type="button" aria-pressed={mine === i} className="hm-vote" onClick={() => setMine(mine === i ? null : i)}>
          <span aria-hidden="true" className="hm-fill" style={{ transform: `scaleX(${votes[i]! / all})` }} />
          <span>{label}</span>
          {mine === i && <Icon name="check" size={18} />}
          <b>{votes[i]}</b>
        </button>
      ))}
    </div>
  )
}

function Talk() {
  const [on, setOn] = useState(false)
  return (
    <button type="button" aria-pressed={on} className="hm-talk" onClick={() => setOn(!on)}>
      <span className="hm-mic"><Icon name="mic" size={26} /></span>
      <span aria-hidden="true" className="hm-levels">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</span>
      <span className="hm-say">{on ? "You're talking in #design" : "Join the huddle"}</span>
    </button>
  )
}

const TASKS = ["Rollback steps", "Load test", "Press kit", "Announcement", "Tell the customers"]

function Goal() {
  const [done, setDone] = useState([true, true, true, false, false])
  const [hit, setHit] = useState<[number, number]>([0, -1])
  const n = done.filter(Boolean).length
  return (
    <div>
      <p className="hm-goal"><span>Q4 launch ships</span><b aria-live="polite">{n * 20}%</b></p>
      <div className="hm-bar"><span style={{ transform: `scaleX(${n / 5})` }} /></div>
      <ul>
        {TASKS.map((t, i) => (
          <li key={t}>
            <button type="button" role="checkbox" aria-checked={done[i]} className="hm-task" onClick={() => { setDone(done.map((d, j) => (j === i ? !d : d))); if (!done[i]) setHit([hit[0] + 1, i]) }}>
              <span aria-hidden="true" className="hm-tick">{done[i] && <Icon name="check" size={18} />}{hit[1] === i && <Burst n={hit[0]} />}</span>
              <span>{t}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

const TIMES = ["10:00", "10:30", "11:00", "14:00", "14:30", "16:00"]

function Booking() {
  const [at, setAt] = useState<string | null>(null)
  return (
    <div>
      <p className="hm-say" aria-live="polite">{at ? `Booked. Tuesday at ${at}, 30 minutes with Sam.` : "30 minutes with Sam. Pick a time."}</p>
      <div className="hm-times" role="group" aria-label="Free times on Tuesday">
        {TIMES.map((t) => <button key={t} type="button" aria-pressed={at === t} onClick={() => setAt(at === t ? null : t)}>{t}</button>)}
      </div>
    </div>
  )
}

const TOGGLES = [
  ["If Thursday goes wrong", "Redeploy the last tag, then restore the backup."],
  ["Who signs it off", "Maya for sign-in, Jonas for the video, then you."],
] as const

function Toggles() {
  const [open, setOpen] = useState(-1)
  return (
    <div>
      {TOGGLES.map(([title, text], i) => (
        <div key={title}>
          <button type="button" aria-expanded={open === i} className="hm-toggle" onClick={() => setOpen(open === i ? -1 : i)}>
            <Icon name="chevron-right" size={18} /> {title}
          </button>
          {open === i && <p className="hm-inner">{text}</p>}
        </div>
      ))}
    </div>
  )
}

function Sum() {
  const [spent, setSpent] = useState(2750)
  const say = (v: number) => v.toLocaleString("en-US")
  return (
    <div className="hm-sum">
      <p><span>Budget</span><b>4,000</b></p>
      <p>
        <span>Spent</span>
        <button type="button" aria-label="Spend 250 less" onClick={() => setSpent(Math.max(0, spent - 250))}>−</button>
        <b>{say(spent)}</b>
        <button type="button" aria-label="Spend 250 more" onClick={() => setSpent(Math.min(4000, spent + 250))}>+</button>
      </p>
      <p aria-live="polite"><span>Left</span><b>{say(4000 - spent)}</b></p>
    </div>
  )
}

export function Wall() {
  return (
    <ul className="hm-wall" aria-label="OneCamp's areas and what each one holds">
      <li className="hm-lede">
        <h2 className="hm-h2">Also in the box</h2>
        <p>
          Go on, press something. There are <Link href={BOX_ALSO[0]!.href}>{BOX_ALSO[0]!.name}</Link> too, and <Link href={BOX_ALSO[1]!.href}>{BOX_ALSO[1]!.name}</Link>.
        </p>
      </li>
      <Tile area="chat"><Poll /></Tile>
      <Tile area="calls"><Talk /></Tile>
      <Tile area="projects"><Goal /></Tile>
      <Tile area="calendar"><Booking /></Tile>
      <Tile area="docs"><Toggles /></Tile>
      <Tile area="tables"><Sum /></Tile>
    </ul>
  )
}
