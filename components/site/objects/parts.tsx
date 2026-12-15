import type { ReactNode } from "react"

import { AREAS, areaHue, type Area } from "@/lib/areas"
import { docsGroupStyle } from "@/lib/docsGroups"
import "./objects.css"

export type Paint = Area | "orange" | "plate"

/** The paint for a camp hue: the area that wears it, else the dark plate (a hue no area has, or ink). */
export function huePaint(hue: string): Paint {
  return AREAS.find((a) => areaHue(a) === hue) ?? "plate"
}

/** A docs group's paint: its area's (lib/docsGroups), the cable's orange to start with, and the dark plate for running the server. */
export function docsPaint(category: string): Paint {
  return /start/i.test(category) ? "orange" : huePaint(docsGroupStyle(category).hue)
}

/** The small drawer tab a guide or a post wears beside its title: what it is filed under, in that drawer's paint. */
export const DrawerTab = ({ paint, children }: { paint: Paint; children: ReactNode }) => (
  <span data-paint={paint} className="ob-tab">
    {children}
    <span aria-hidden="true" className="ob-hole" />
  </span>
)

/** The seven drawers' paint, for the pictures (box.css has the same). */
export const PAINT = { chat: ["#2d6dcc", "#2053a2"], calls: ["#cb376b", "#a22852"], docs: ["#7358d6", "#5640ab"], projects: ["#217f48", "#186037"], calendar: ["#f4bd2f", "#c8930f"], tables: ["#0a7b87", "#065d67"], agents: ["#454fc4", "#313a98"] } as const
const SEVEN = Object.values(PAINT)

/** The orange cable: its shadow, the cable, its weave and the light along it. `whole` keeps all of it in view (it has an end), where a plain run fills the width. */
export function Cable({ d, viewBox, whole = false, className = "" }: { d: string; viewBox?: string; whole?: boolean; className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox={viewBox} preserveAspectRatio={`xMidYMid ${whole ? "meet" : "slice"}`} className={`ob-cable ${className}`}>
      <path d={d} />
      <path d={d} />
      <path d={d} />
      <path d={d} />
    </svg>
  )
}

/** A casing as large as the words in it, on its feet. `paint` makes it a painted one. */
export function Box({ paint, className = "", front = "", children }: { paint?: Paint; className?: string; front?: string; children: ReactNode }) {
  return (
    <div data-paint={paint} className={`ob-box ${className}`}>
      <span aria-hidden="true" className="ob-feet" />
      <span aria-hidden="true" className="ob-lid" />
      <div className={`ob-front ${front}`}>{children}</div>
    </div>
  )
}

/**
 * A page's opening: one line of heading and one of text on the wall, and the
 * page's own object standing on the floor beside them, the cable behind it.
 * `run={false}` when the object brings its own cable; `small` for a page whose
 * work starts right under it.
 */
export function PageTop({ title, lead, object, run = true, small = false, children }: { title: string; lead: ReactNode; object: ReactNode; run?: boolean; small?: boolean; children?: ReactNode }) {
  return (
    <section className={small ? "ob-top ob-small" : "ob-top"}>
      {run && <Cable className="ob-run" viewBox="0 0 1280 168" d="M-400 60 C 40 40 120 20 230 46 C 330 70 330 132 270 132 C 210 132 220 62 330 62 C 470 62 520 118 700 112 C 900 106 1000 80 1700 96" />}
      <div className="container-x ob-room">
        <div className="ob-words">
          <h1 className="ob-big ob-h1">{title}</h1>
          <p className="ob-lead">{lead}</p>
          {children}
        </div>
        <div aria-hidden="true" className="ob-thing">{object}</div>
      </div>
    </section>
  )
}

const QA: Area[] = ["docs", "calls", "chat", "tables", "agents", "projects"]

/** Questions in one column, each a drawer in its own paint. The first is open, and any `open` names: a link's target must not be shut. */
export function Questions({ title, items, open = [] }: { title: string; items: readonly { id?: string; q: ReactNode; a: ReactNode }[]; open?: number[] }) {
  return (
    <div className="mx-auto max-w-[860px]">
      <h2 className="ob-big ob-h2 mb-8">{title}</h2>
      <div className="qa">
        {items.map((f, i) => (
          <details key={i} id={f.id} data-paint={QA[i % QA.length]} open={i === 0 || open.includes(i)}>
            <summary>{f.q}</summary>
            <p className="qa-a">{f.a}</p>
          </details>
        ))}
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- pictures */

const V = (n: string) => ({ fill: `var(--ob-${n})` })

/** The casing in a picture: a lid going back, a front, two feet, its shadow. */
function Casing({ x = 0, y = 0, w, h, d = 34, children }: { x?: number; y?: number; w: number; h: number; d?: number; children?: ReactNode }) {
  const inn = d * 0.9
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={w / 2 + 4} cy={h + 8} rx={w / 2 + 6} ry={14} style={{ ...V("ground"), filter: "blur(9px)" }} />
      <rect x={w * 0.08} y={h - 8} width={w * 0.14} height={17} rx={5} style={V("rubber")} />
      <rect x={w * 0.78} y={h - 8} width={w * 0.14} height={17} rx={5} style={V("rubber")} />
      <path d={`M5 14 L${inn} ${-d} H${w - inn} L${w - 5} 14 Z`} style={{ ...V("lid-far"), stroke: "var(--ob-edge)" }} />
      <path d={`M${inn + 26} ${-d + 9} H${w - inn - 26} l8 11 H${inn + 18} Z`} style={V("slot")} />
      <rect width={w} height={h} rx={22} style={{ ...V("front"), stroke: "var(--ob-edge)" }} />
      <path d={`M3 24 Q3 3 24 3 H${w - 24}`} style={{ fill: "none", stroke: "var(--ob-lit)", strokeWidth: 3, strokeLinecap: "round" }} />
      {children}
    </g>
  )
}

/** One drawer, shut. */
function Front({ x, y, w, h, c }: { x: number; y: number; w: number; h: number; c: readonly [string, string] | readonly string[] }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={w} height={h} rx={7} fill={c[0]} />
      <rect x={1} y={1} width={w - 2} height={2} rx={1} fill="#fff" opacity={0.4} />
      <circle cx={w / 2} cy={h - 20} r={Math.min(9, w / 4)} fill={c[1]} />
      <circle cx={w / 2} cy={h - 21} r={Math.min(7.5, w / 5)} fill="#000" opacity={0.45} />
    </g>
  )
}

/** The seven drawers in their recess, `open` of them standing out. */
function Seven({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const g = 4, b = (w - g * 8) / 7
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={w} height={h} rx={12} style={V("gap")} />
      {SEVEN.map((c, i) => <Front key={i} x={g + i * (b + g)} y={g} w={b} h={h - g * 2} c={c} />)}
    </g>
  )
}

const Word = ({ x, y, size = 22, fill = "#fff", children }: { x: number; y: number; size?: number; fill?: string; children: string }) => (
  <text x={x} y={y} fontSize={size} fontWeight={700} letterSpacing="-0.03em" fill={fill} style={{ fontFamily: "var(--font-figtree), sans-serif" }}>{children}</text>
)

/** /compare: our one box, and beside it the pile of separate gadgets it stands in for. */
export function OneAgainstMany() {
  return (
    <svg viewBox="0 0 600 420" focusable="false">
      <g>
        <ellipse cx={452} cy={392} rx={150} ry={16} style={{ ...V("ground"), filter: "blur(9px)" }} />
        {/* a phone */}
        <g transform="translate(322 250) rotate(-7)"><rect width={84} height={142} rx={15} fill="#16171b" /><rect x={7} y={10} width={70} height={118} rx={8} fill="#cb376b" /><circle cx={42} cy={64} r={17} fill="#fff" /></g>
        {/* a wall calendar */}
        <g transform="translate(424 268)"><rect width={150} height={122} rx={12} fill="#f4bd2f" /><rect y={0} width={150} height={32} rx={12} fill="#c8930f" /><path d="M20 54h110M20 76h110M20 98h70" stroke="#16171b" strokeWidth={7} strokeLinecap="round" strokeDasharray="1 18" /></g>
        {/* a notebook */}
        <g transform="translate(398 196) rotate(5)"><rect width={178} height={62} rx={8} fill="#7358d6" /><rect x={10} y={48} width={164} height={10} rx={4} fill="#fffdf8" /><path d="M24 22h74" stroke="#fff" strokeWidth={7} strokeLinecap="round" /></g>
        {/* a clipboard */}
        <g transform="translate(424 74) rotate(-9)"><rect width={96} height={124} rx={10} fill="#217f48" /><rect x={10} y={16} width={76} height={98} rx={4} fill="#fffdf8" /><rect x={30} y={-6} width={36} height={18} rx={6} fill="#16171b" /><path d="M22 42l6 6 10-12M22 68l6 6 10-12" stroke="#217f48" strokeWidth={5} fill="none" strokeLinecap="round" /><path d="M50 42h26M50 68h26M50 94h18" stroke="#d9d3c5" strokeWidth={6} strokeLinecap="round" /></g>
        {/* a speech bubble of a buzzer */}
        <g transform="translate(520 116) rotate(12)"><path d="M14 0h44a14 14 0 0 1 14 14v30a14 14 0 0 1-14 14H36l-18 16V58h-4A14 14 0 0 1 0 44V14A14 14 0 0 1 14 0z" fill="#2d6dcc" /><path d="M18 24h36M18 38h22" stroke="#fff" strokeWidth={6} strokeLinecap="round" /></g>
        {/* their own leads, in a tangle */}
        <path d="M330 396c-30 20 40 26 70 8s90-20 110 2 70 6 80-14" fill="none" stroke="#5b5d65" strokeWidth={5} strokeLinecap="round" />
      </g>
      <Casing x={8} y={206} w={290} h={184} d={30}>
        <Seven x={16} y={18} w={258} h={110} />
        <rect x={20} y={140} width={118} height={30} rx={7} style={V("plate")} />
        <text x={32} y={161} fontSize={17} fontWeight={700} style={{ ...V("plate-ink"), fontFamily: "var(--font-figtree), sans-serif" }}>Your team</text>
      </Casing>
    </svg>
  )
}

/** /free: a small box with the key in it. */
export function KeyInBox() {
  return (
    <svg viewBox="0 0 520 400" focusable="false">
      <Casing x={70} y={132} w={330} h={236} d={40}>
        <Seven x={20} y={20} w={290} h={96} />
        <rect x={20} y={134} width={290} height={80} rx={14} style={V("plate")} />
        <circle cx={66} cy={174} r={19} fill="#000" opacity={0.6} />
        <text x={104} y={183} fontSize={26} fontWeight={700} letterSpacing="-0.03em" style={{ ...V("plate-ink"), fontFamily: "var(--font-figtree), sans-serif" }}>Free</text>
      </Casing>
      <g transform="translate(136 306)">
        <path d="M0 0H150" stroke="#b43f05" strokeWidth={20} strokeLinecap="round" transform="translate(2 5)" />
        <path d="M0 0H150" stroke="#e8590c" strokeWidth={18} strokeLinecap="round" />
        <circle cx={196} cy={0} r={42} fill="none" stroke="#b43f05" strokeWidth={22} transform="translate(2 5)" />
        <circle cx={196} cy={0} r={42} fill="none" stroke="#e8590c" strokeWidth={22} />
        <path d="M160 -21a42 42 0 0 1 56 -16" fill="none" stroke="#ff9a63" strokeWidth={5} strokeLinecap="round" />
      </g>
    </svg>
  )
}

/** /docs: the Docs drawer, pulled out, with the manual standing in it. */
export function ManualInDrawer() {
  return (
    <svg viewBox="0 0 520 400" focusable="false">
      <ellipse cx={262} cy={378} rx={190} ry={16} style={{ ...V("ground"), filter: "blur(10px)" }} />
      <path d="M96 190 L132 150 H392 L428 190 Z" fill="#2c2160" />
      <g transform="translate(342 70) rotate(9)"><rect width={72} height={160} rx={6} fill="#f4bd2f" /></g>
      <g transform="translate(140 20) rotate(-4 90 100)"><rect x={6} y={6} width={186} height={230} rx={10} fill="#5640ab" /><rect width={186} height={230} rx={10} style={V("paper")} /><rect width={22} height={230} rx={8} fill="#e8590c" /><text x={42} y={56} fontSize={30} fontWeight={760} letterSpacing="-0.04em" fill="#16171b" style={{ fontFamily: "var(--font-figtree), sans-serif" }}>The manual</text><path d="M42 84h116M42 104h116M42 124h74" stroke="#d9d3c5" strokeWidth={8} strokeLinecap="round" /></g>
      <rect x={84} y={188} width={356} height={186} rx={18} fill="#7358d6" />
      <rect x={87} y={190} width={350} height={3} rx={1.5} fill="#fff" opacity={0.42} />
      <Word x={116} y={248} size={44}>Docs</Word>
      <circle cx={262} cy={322} r={24} fill="#5640ab" /><circle cx={262} cy={319} r={21} fill="#1d1540" />
    </svg>
  )
}

/** /templates: the Projects drawer, pulled out, plans standing in it. */
export function PlansInDrawer() {
  const plan = (x: number, y: number, turn: number, done: number) => (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <rect width={128} height={190} rx={10} style={V("paper")} />
      <rect width={128} height={26} rx={10} fill="#16171b" />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(16 ${46 + i * 30})`}>
          <rect width={17} height={17} rx={5} fill={i < done ? "#217f48" : "#d9d3c5"} />
          {i < done && <path d="M4.5 9l3 3 5.5-6.5" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />}
          <path d={`M28 8.5h${i === 1 ? 44 : 62}`} stroke="#8d877a" strokeWidth={6} strokeLinecap="round" />
        </g>
      ))}
    </g>
  )
  return (
    <svg viewBox="0 0 520 400" focusable="false">
      <ellipse cx={262} cy={378} rx={190} ry={16} style={{ ...V("ground"), filter: "blur(10px)" }} />
      <path d="M96 208 L132 168 H392 L428 208 Z" fill="#0d3a20" />
      {plan(122, 66, -5, 3)}
      {plan(212, 40, 1, 2)}
      {plan(302, 72, 6, 1)}
      <rect x={84} y={206} width={356} height={168} rx={18} fill="#217f48" />
      <rect x={87} y={208} width={350} height={3} rx={1.5} fill="#fff" opacity={0.42} />
      <Word x={116} y={266} size={44}>Projects</Word>
      <circle cx={262} cy={326} r={22} fill="#186037" /><circle cx={262} cy={323} r={19} fill="#06210f" />
    </svg>
  )
}

/** /changelog and /verify: the printed strip coming out of the box. */
export function PrintedStrip({ title = "What's new", lines }: { title?: string; lines: readonly string[] }) {
  const shown = lines.slice(0, 3).map((l) => (l.length > 34 ? `${l.slice(0, 32).replace(/[\s,]+\S*$/, "")}…` : l))
  return (
    <svg viewBox="0 0 520 400" focusable="false">
      <Casing x={62} y={218} w={380} h={150} d={46}>
        <Seven x={18} y={18} w={344} h={84} />
        <circle cx={34} cy={124} r={6} fill="#1f9d57" />
      </Casing>
      <path d="M112 196 V18 l12 8 12-8 12 8 12-8 12 8 12-8 12 8 12-8 12 8 12-8 12 8 12-8 12 8 12-8 12 8 12-8 12 8 12-8 12 8 12-8 12 8 12-8 12 8 12-8 V196 Z" style={V("paper")} />
      <Word x={132} y={66} size={24} fill="#16171b">{title}</Word>
      {shown.map((l, i) => <text key={l} x={132} y={100 + i * 30} fontSize={15} fontWeight={560} fill="#46443e">{l}</text>)}
      <path d="M100 196 H404" stroke="#24211c" strokeWidth={12} strokeLinecap="round" />
    </svg>
  )
}

/** /blog: a drawer of notes, one for each thing learned. */
export function NotesDrawer() {
  return (
    <svg viewBox="0 0 520 400" focusable="false">
      <ellipse cx={262} cy={378} rx={190} ry={16} style={{ ...V("ground"), filter: "blur(10px)" }} />
      {SEVEN.slice(1).map((c, i) => <g key={i} transform={`translate(${108 + i * 26} ${52 + (i % 2) * 22 + i * 9}) rotate(${-6 + i * 2.6})`}><rect width={176} height={190} rx={10} fill={c[0]} /><path d="M20 30h92" stroke={c[0] === "#f4bd2f" ? "#16171b" : "#fff"} strokeWidth={8} strokeLinecap="round" /></g>)}
      <rect x={84} y={206} width={356} height={168} rx={18} fill="#2d6dcc" />
      <rect x={87} y={208} width={350} height={3} rx={1.5} fill="#fff" opacity={0.42} />
      <Word x={116} y={266} size={44}>Notes</Word>
      <circle cx={262} cy={326} r={22} fill="#2053a2" /><circle cx={262} cy={323} r={19} fill="#0b1c38" />
    </svg>
  )
}

/** /open-source: the box with its lid off and its drawers out. */
export function BoxApart() {
  return (
    <svg viewBox="0 0 560 420" focusable="false">
      <g transform="translate(96 34) rotate(-5 180 30)"><path d="M34 0H330L364 46H0Z" style={{ ...V("lid-far"), stroke: "var(--ob-edge)" }} /><path d="M64 12H300l8 13H56Z" style={V("slot")} /></g>
      {SEVEN.map((c, i) => <Front key={i} x={36 + i * 70} y={118 + (i % 3) * 12} w={54} h={106} c={c} />)}
      <Casing x={76} y={284} w={404} h={104} d={26}>
        <rect x={18} y={20} width={368} height={44} rx={10} style={V("slot")} />
        {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={32 + i * 70} y={32} width={52} height={20} rx={4} fill={i % 2 ? "#217f48" : "#186037"} />)}
        <text x={20} y={90} fontSize={17} fontWeight={700} style={{ ...V("print"), fontFamily: "var(--font-figtree), sans-serif" }}>AGPL-3.0 inside, MIT around it</text>
      </Casing>
    </svg>
  )
}

/** /for and /alternatives: the box from the front, low, so a screen can stand in its slot. */
export function LowBox() {
  return (
    <svg viewBox="0 0 520 190" focusable="false">
      <Casing x={20} y={44} w={480} h={128} d={40}>
        <Seven x={18} y={18} w={444} h={74} />
        <circle cx={32} cy={110} r={5} fill="#1f9d57" />
      </Casing>
    </svg>
  )
}

/** A page that isn't there, or didn't load: the cable out of its socket, and the light off. */
export function Unplugged() {
  const d = "M-1500 330 C -700 300 -420 390 -250 342 C -130 306 -60 392 -120 396 C -186 398 -150 300 -20 322 C 30 332 60 344 96 344"
  return (
    <svg viewBox="0 0 520 400" focusable="false">
      <Casing x={290} y={150} w={200} h={204} d={36}>
        <circle cx={100} cy={112} r={58} style={V("gap")} />
        <circle cx={100} cy={114} r={52} style={V("slot")} />
        <rect x={80} y={92} width={10} height={40} rx={5} style={V("gap")} />
        <rect x={110} y={92} width={10} height={40} rx={5} style={V("gap")} />
        <circle cx={30} cy={30} r={7} style={V("gap")} />
      </Casing>
      <g className="ob-cable">{[0, 1, 2, 3].map((i) => <path key={i} d={d} />)}</g>
      <ellipse cx={150} cy={374} rx={74} ry={8} style={{ ...V("ground"), filter: "blur(6px)" }} />
      <rect x={92} y={312} width={96} height={62} rx={14} fill="#c2410c" />
      <rect x={95} y={313} width={88} height={5} rx={2.5} fill="#ff9a63" />
      <rect x={188} y={326} width={30} height={8} rx={4} style={V("rubber")} />
      <rect x={188} y={352} width={30} height={8} rx={4} style={V("rubber")} />
    </svg>
  )
}

/** The last of the cable, and the socket it goes into: one drawing for a wide page and one for a phone, so the plug is always in view. */
export function CableEnd({ w, d, x, className }: { w: number; d: string; x: number; className: string }) {
  return (
    <div aria-hidden="true" className={className}>
      <Cable whole className="ob-run" viewBox={`0 0 ${w} 120`} d={d} />
      <svg focusable="false" className="ob-run" viewBox={`0 0 ${w} 120`} preserveAspectRatio="xMidYMid meet">
        <g transform={`translate(${x} 14)`}>
          <rect width="92" height="92" rx="18" style={{ fill: "var(--ob-front)", stroke: "var(--ob-edge)" }} />
          <rect x="18" y="20" width="56" height="52" rx="12" style={{ fill: "var(--ob-slot)" }} />
          <circle cx="46" cy="11" r="4" className="ft-led" />
          <rect x="-46" y="26" width="72" height="40" rx="10" className="ft-plug" />
          <rect x="-43" y="27" width="66" height="4" rx="2" className="ft-plug-hi" />
        </g>
      </svg>
    </div>
  )
}
