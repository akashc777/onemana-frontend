"use client"

import { useCallback, useEffect, useRef, useState } from "react"

/**
 * usePeriodPreview holds a preview that is asked for on demand and belongs to
 * one period, as the GST return panels' month does. `period` is everything the
 * figures are made from: the month, and for GSTR-3B the amounts typed under
 * it too, as the download sends them.
 *
 * - The figures on screen are always the chosen period's: a preview is shown
 *   only while its period is the one chosen.
 * - Once a preview has been asked for, choosing another period asks for that
 *   period's, so the screen and the download read the same month.
 * - An answer that lands after a newer ask (a slow month answering after the
 *   next one) is dropped, so it never replaces newer figures; nor does a late
 *   failure, and neither ends the newer ask's loading.
 */
export function usePeriodPreview<T>(period: string, load: () => Promise<T>, failed: string) {
  const [shown, setShown] = useState<{ period: string; data: T } | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const asked = useRef(false)
  const latest = useRef(0)
  // The newest render's loader and period, read when an ask starts.
  const loadRef = useRef(load)
  loadRef.current = load
  const periodRef = useRef(period)
  periodRef.current = period
  const failedRef = useRef(failed)
  failedRef.current = failed

  const preview = useCallback(async () => {
    asked.current = true
    const ask = ++latest.current
    const forPeriod = periodRef.current
    setLoading(true)
    setError("")
    // A new ask replaces what was shown, as a fresh press always did.
    setShown(null)
    try {
      const data = await loadRef.current()
      if (ask === latest.current) setShown({ period: forPeriod, data })
    } catch (e) {
      if (ask === latest.current) setError(e instanceof Error && e.message ? e.message : failedRef.current)
    } finally {
      if (ask === latest.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (asked.current) void preview()
  }, [period, preview])

  return { data: shown && shown.period === period ? shown.data : null, loading, error, preview }
}
