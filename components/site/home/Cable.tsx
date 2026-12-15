/**
 * The hero's orange cable, further down the page: the same shadow, cable,
 * weave and light, along another path. It is the page's thread: it goes into
 * the back of the box, behind the three boxes, and into the socket at the end.
 */
export function Cable({ d, className = "" }: { d: string; className?: string }) {
  return (
    <svg aria-hidden="true" className={`hm-cable pointer-events-none ${className}`} width="1" height="1" focusable="false">
      <path d={d} />
      <path d={d} />
      <path d={d} />
      <path d={d} />
    </svg>
  )
}
