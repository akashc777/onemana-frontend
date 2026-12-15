/**
 * The home page's drawings, beside the box's own (components/site/box).
 *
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

/** The padlock on the walkthrough's blocked channel. */
export function Padlock() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 60" width="48" height="60" className="hm-lock" focusable="false">
      <path d="M12 28V18a12 12 0 0 1 24 0v10" />
      <rect x="4" y="26" width="40" height="32" rx="8" />
      <circle cx="24" cy="41" r="4.5" />
    </svg>
  )
}
