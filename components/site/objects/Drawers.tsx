"use client"

import { useId, useState, type CSSProperties, type ReactNode } from "react"
import type { Paint } from "./parts"

export interface DrawerItem {
  key: string
  name: string
  /** A few words under the name: how many are in it. */
  note?: string
  paint: Paint
  inside: ReactNode
}

/** Where a drawer's panel goes for a grid of `n` columns: at the end of the drawer's own row. */
const rowEnd = (i: number, n: number) => Math.floor(i / n) * n * 10 + n * 10 - 5

/**
 * Drawer fronts in a grid: press one and what is in it opens under its row,
 * in its own paint; press it again, or another, and it shuts. `cols` is how
 * many stand in a row on a wide screen, a tablet and a phone.
 *
 * Everything is in the page from the start, shut with `hidden`, so a search
 * engine reads it all; without script every drawer stands open.
 */
export function Drawers({ items, cols, first = null, level = 2, tall = false }: { items: readonly DrawerItem[]; cols: readonly [number, number, number]; first?: string | null; level?: 2 | 3; tall?: boolean }) {
  const id = useId()
  const [at, setAt] = useState<string | null>(first)
  const H = `h${level}` as "h2" | "h3"
  return (
    <div className="dr" data-tall={tall ? "" : undefined} style={{ "--a": cols[0], "--b": cols[1], "--c3": cols[2] } as CSSProperties}>
      <noscript>
        <style>{".dr-in[hidden]{display:block!important}"}</style>
      </noscript>
      {items.map((it, i) => (
        <H key={it.key} data-paint={it.paint} className="dr-front" style={{ order: i * 10 }}>
          <button type="button" aria-expanded={it.key === at} aria-controls={`${id}-${i}`} className="ob-drawer" onClick={() => setAt(it.key === at ? null : it.key)}>
            <span>
              {it.name}
              {it.note && <small>{it.note}</small>}
            </span>
            <span aria-hidden="true" className="ob-hole" />
          </button>
        </H>
      ))}
      {items.map((it, i) => (
        <div key={it.key} id={`${id}-${i}`} hidden={it.key !== at} data-paint={it.paint} className="dr-in ob-paint" style={{ "--oa": rowEnd(i, cols[0]), "--ob": rowEnd(i, cols[1]), "--oc": rowEnd(i, cols[2]) } as CSSProperties}>
          {it.inside}
        </div>
      ))}
    </div>
  )
}
