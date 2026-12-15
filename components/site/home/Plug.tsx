"use client"

import { useEffect, useRef, useState } from "react"
import { Cable } from "./drawings"

/** The end of the cable: in its socket, with the light on. Out of view when the page opens, it waits a hand's width away and goes in once you reach it. */
export function Plug() {
  const ref = useRef<HTMLDivElement>(null)
  const [out, setOut] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === "undefined") return
    const io = new IntersectionObserver(([e]) => {
      setOut(!e!.isIntersecting)
      if (e!.isIntersecting) io.disconnect()
    }, { rootMargin: "0px 0px -18% 0px" })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <div ref={ref} aria-hidden="true" className="hm-plug" data-out={out ? "" : undefined}>
      <span className="hm-wallplate"><i /><i /><em /></span>
      <div className="hm-lead-in">
        <Cable d="M0 0 C -60 0 -80 62 -170 62 C -270 62 -290 -54 -214 -60 C -140 -64 -140 50 -280 66 C -420 80 -560 30 -2200 60" />
        <span className="hm-jack" />
      </div>
    </div>
  )
}
