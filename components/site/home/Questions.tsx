import type { Area } from "@/lib/areas"

const PAINT: Area[] = ["docs", "calls", "chat", "tables", "agents", "projects"]

/** Six drawers of questions: one opens at a time (the browser's own accordion), in its own paint. */
export function Questions({ items }: { items: readonly { q: string; a: string; id?: string }[] }) {
  return (
    <div className="hm-qs">
      {items.map((x, i) => (
        <details key={x.q} id={x.id} name="before-you-pay" data-area={PAINT[i % PAINT.length]} open={i === 0}>
          <summary>{x.q}<span aria-hidden="true" className="hm-hole" /></summary>
          <p>{x.a}</p>
        </details>
      ))}
    </div>
  )
}
