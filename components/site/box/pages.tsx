import type { ReactNode } from "react"
import { BarChart3, CalendarDays, Hash, Kanban, LayoutGrid, Mic, MicOff, MoreVertical, PhoneOff, Plus, Sigma, Smile, Sparkles, SquareCheckBig, Table2, Type, Video } from "lucide-react"

import type { Area } from "@/lib/areas"
import { AppFrame, PhoneFrame } from "../showcase/AppFrame"
import { Face, Ico } from "../showcase/parts"
import { JONAS, MAYA, SAM } from "../showcase/data"
import { agentsDesktop, agentsPhone } from "../showcase/scenes/agents"
import { boardDesktop, boardPhone } from "../showcase/scenes/board"
import { calendarDesktop, calendarPhone } from "../showcase/scenes/calendar"
import { chatDesktop, chatPhone } from "../showcase/scenes/chat"
import { DocScene } from "../showcase/scenes/doc"
import "../showcase/showcase.css"
import "./pages.css"

/**
 * A call (the app's CallStage and VideoControls): where it is and how long it
 * has run, a tile for each person with their name plate and a ring in their
 * own colour while they speak, the live captions under them, and the controls
 * a stage under 896 px has. The stage is dark in both themes, as in the app.
 */
function CallPage({ phone = false }: { phone?: boolean }) {
  return (
    <div className="sc hb-call" data-phone={phone ? "" : undefined}>
      <span className="hb-place">
        #launch <b className="tabular-nums">12:04</b>
      </span>
      <div className="hb-call-grid">
        {[MAYA, SAM, JONAS].map((p, i) => (
          <div key={p.name} className="hb-tile" data-hue={p.hue} data-talking={i === 0 ? "" : undefined}>
            <Face person={p} size={56} />
            <span className="hb-nameplate">
              {p.name}
              {i === 0 && <span className="hb-levels"><i /><i /><i /></span>}
              {i === 2 && <Ico icon={MicOff} size={12} />}
            </span>
          </div>
        ))}
      </div>
      {!phone && (
        <p className="hb-captions" data-hue={MAYA.hue}>
          <b>{MAYA.name}</b>
          Two steps, both tried on staging this morning.
        </p>
      )}
      <div className="hb-dock">
        {CONTROLS.map(([icon, word]) => (
          <span key={word} data-leave={word === "Leave" ? "" : undefined}>
            <i><Ico icon={icon} size={20} /></i>
            {word}
          </span>
        ))}
      </div>
    </div>
  )
}
const CONTROLS = [[Mic, "Mic"], [Video, "Camera"], [Sparkles, "Ask AI"], [Smile, "React"], [MoreVertical, "More"], [PhoneOff, "Leave"]] as const

/** The live demo's Launch budget (backend business/DemoSeed formulaTable.go): each line, its cost, how many, whether it is paid, and what its two formulas say. */
const BUDGET: { item: string; cost: number; quantity: number; paid: boolean; status: string }[] = [
  { item: "Launch film edit", cost: 1200, quantity: 1, paid: true, status: "Paid" },
  { item: "Conference booth", cost: 850, quantity: 2, paid: false, status: "Overdue" },
  { item: "Ads, first week", cost: 40, quantity: 7, paid: false, status: "Due today" },
  { item: "Press kit design", cost: 300, quantity: 1, paid: true, status: "Paid" },
  { item: "Stickers and shirts", cost: 6.5, quantity: 120, paid: false, status: "Due in 10 days" },
]
const n = (v: number) => v.toLocaleString("en-US")

/** A table (the app's table page and DataTableGrid): its layouts, its typed columns, two of them formulas, and New row. */
function TablePage({ phone = false }: { phone?: boolean }) {
  return (
    <div className="hb-table" data-phone={phone ? "" : undefined}>
      <div className="hb-table-top">
        <span className="hb-table-tile hue-lake"><Ico icon={Table2} size={16} /></span>
        <span className="hb-table-name ink">Launch budget</span>
      </div>
      <div className="hb-views">
        {([[LayoutGrid, "Grid"], [Kanban, "Board"], [CalendarDays, "Calendar"], [BarChart3, "Chart"]] as const).map(([icon, word], i) => (
          <span key={word} data-on={i === 0 ? "" : undefined}>
            <Ico icon={icon} size={14} />
            {!phone && word}
          </span>
        ))}
        <span className="flex-1" />
        <span className="sc-btn sc-btn-14" data-variant="primary"><Ico icon={Plus} size={14} />{!phone && "New row"}</span>
      </div>
      <div className="hb-tr" data-head="">
        <span />
        <span className="hb-td"><Ico icon={Type} size={14} />Item</span>
        <span className="hb-td" data-num=""><Ico icon={Hash} size={14} />Cost</span>
        {!phone && <span className="hb-td" data-num=""><Ico icon={Hash} size={14} />Quantity</span>}
        {!phone && <span className="hb-td"><Ico icon={SquareCheckBig} size={14} />Paid</span>}
        <span className="hb-td" data-num=""><Ico icon={Sigma} size={14} />Total</span>
        {!phone && <span className="hb-td"><Ico icon={Sigma} size={14} />Status</span>}
      </div>
      {BUDGET.map((r, i) => (
        <div key={r.item} className="hb-tr">
          <span className="hb-rownum">{i + 1}</span>
          <span className="hb-td">{r.item}</span>
          <span className="hb-td" data-num="">{n(r.cost)}</span>
          {!phone && <span className="hb-td" data-num="">{n(r.quantity)}</span>}
          {!phone && <span className="hb-td"><i className="hb-check" data-on={r.paid ? "" : undefined} /></span>}
          <span className="hb-td" data-num="">{n(r.cost * r.quantity)}</span>
          {!phone && <span className="hb-td">{r.status}</span>}
        </div>
      ))}
      <div className="hb-newrow"><Ico icon={Plus} size={16} />New row</div>
    </div>
  )
}

/** Each area's own page in the app, at its real size (670 by 520), without the sidebar. */
export const AREA_PAGE: Record<Area, () => ReactNode> = {
  chat: () => chatDesktop.render(),
  calls: () => <CallPage />,
  docs: () => <DocScene final />,
  projects: () => boardDesktop.render(),
  calendar: () => calendarDesktop.render(),
  tables: () => <AppFrame><TablePage /></AppFrame>,
  agents: () => agentsDesktop.render(),
}

/** The same pages on a phone, 360 by 600. */
export const AREA_PHONE: Record<Area, () => ReactNode> = {
  chat: () => chatPhone.render(),
  calls: () => <CallPage phone />,
  docs: () => <DocScene phone final />,
  projects: () => boardPhone.render(),
  calendar: () => calendarPhone.render(),
  tables: () => <PhoneFrame><TablePage phone /></PhoneFrame>,
  agents: () => agentsPhone.render(),
}
