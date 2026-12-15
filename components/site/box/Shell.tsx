/**
 * The casing, worked out rather than drawn. The eye stands square in front
 * of the box and a little above it, so there is one vanishing point, over
 * the middle: the front stays a true rectangle, the lid recedes to it, and a
 * drawer that comes out comes straight at you. The stylesheet puts the
 * drawers in the same perspective (--vx, --vy and --p in box.css).
 *
 * One light, up and to the left. Paint is flat; only the metal turns.
 */
export type Geo = {
  /** The front: its width, height and corner, and how deep the box goes. */
  w: number; h: number; r: number; d: number
  /** The eye: how far above the front's top edge, and how far away. */
  vy: number; p: number
  /** The slot the screens come out of: its inset from each side, and where it starts and ends going back. */
  slot: [number, number, number]
  /** The feet: how far in, and how wide. */
  foot: [number, number]
}
export const DESK: Geo = { w: 784, h: 362, r: 30, d: 300, vy: -600, p: 1900, slot: [27, 82, 140], foot: [54, 104] }
export const PHONE: Geo = { w: 358, h: 226, r: 20, d: 130, vy: -340, p: 1300, slot: [12, 34, 66], foot: [26, 54] }

const f = (v: number) => v.toFixed(1)

export function Shell({ geo, id, className }: { geo: Geo; id: string; className: string }) {
  const { w, h, r, d, vy, p, foot } = geo
  const vx = w / 2
  const at = (x: number, y: number, z: number): [number, number] => {
    const k = p / (p + z)
    return [vx + (x - vx) * k, vy + (y - vy) * k]
  }
  const pt = ([x, y]: [number, number]) => `${f(x)} ${f(y)}`
  const right = ([x, y]: [number, number]): [number, number] => [w - x, y]
  // Where the lid leaves the front's rounded corner: the point of the arc
  // whose normal is square to the way back to the vanishing point.
  const back = p / (p + d)
  const [gx, gy] = at(0, 0, d)
  const len = Math.hypot(gx, gy)
  const n: [number, number] = [gy / len, -gx / len]
  const near: [number, number] = [r + n[0] * r, r + n[1] * r]
  const [cx, cy] = at(r, r, d)
  const rb = r * back
  const far: [number, number] = [cx + n[0] * rb, cy + n[1] * rb]
  const top: [number, number] = [cx, cy - rb]
  const lid = `M${pt(near)} L${pt(far)} A${f(rb)} ${f(rb)} 0 0 1 ${pt(top)} L${pt(right(top))} A${f(rb)} ${f(rb)} 0 0 1 ${pt(right(far))} L${pt(right(near))} V${r} H${f(near[0])} Z`
  const [sx, z0, z1] = geo.slot
  const [a, b] = [at(sx, 0, z0), at(sx, 0, z1)]
  const slot = `M${pt(a)} L${pt(b)} L${pt(right(b))} L${pt(right(a))} Z`
  const stop = (offset: number, color: string, opacity = 1) => <stop offset={offset} style={{ stopColor: color, stopOpacity: opacity }} />
  return (
    <svg aria-hidden="true" className={`hb-shell ${className}`} width="1" height="1" focusable="false">
      <defs>
        <linearGradient id={`${id}-lid`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={f(gy)} y2="0">
          {stop(0, "var(--hb-lid-far)")}
          {stop(1, "var(--hb-lid)")}
        </linearGradient>
        <linearGradient id={`${id}-turn`} gradientUnits="userSpaceOnUse" x1="0" x2={w} y1="0" y2="0">
          {stop(0, "var(--hb-shade)", 0.1)}
          {stop(0.13, "var(--hb-shade)", 0)}
          {stop(0.84, "var(--hb-shade)", 0)}
          {stop(1, "var(--hb-shade)", 0.26)}
        </linearGradient>
        <linearGradient id={`${id}-slot`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={f(b[1] - 3)} y2={f(a[1] + 3)}>
          {stop(0, "var(--hb-slot)")}
          {stop(1, "var(--hb-slot-near)")}
        </linearGradient>
      </defs>
      {[foot[0], w - foot[0] - foot[1]].map((x) => (
        <rect key={x} x={x} y={h - 8} width={foot[1]} height={19} rx={6} style={{ fill: "var(--hb-rubber)" }} />
      ))}
      <path d={lid} fill={`url(#${id}-lid)`} style={{ stroke: "var(--hb-edge)", strokeWidth: 1 }} />
      <path d={lid} fill={`url(#${id}-turn)`} />
      <path d={slot} fill={`url(#${id}-slot)`} stroke={`url(#${id}-slot)`} strokeWidth={5} strokeLinejoin="round" />
      {/* The slot's near lip catches the light. */}
      <path d={`M${f(a[0])} ${f(a[1] + 3)} H${f(w - a[0])}`} style={{ fill: "none", stroke: "var(--hb-lit)", strokeWidth: 1.4, strokeLinecap: "round" }} />
    </svg>
  )
}
