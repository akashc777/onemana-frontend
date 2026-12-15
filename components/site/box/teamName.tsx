"use client"

import { useSyncExternalStore } from "react"

/**
 * The name a visitor writes on the box's plate. It lives in this page's
 * memory only: never sent, never stored, never in the address, gone on
 * reload. It is only ever text (React escapes it; there is no HTML), and it
 * stops at TEAM_MAX characters however it arrives.
 */
export const DEFAULT_TEAM = "Your team"
export const TEAM_MAX = 22

let name = ""
const listeners = new Set<() => void>()

export function setTeamName(next: string) {
  // By character, so a cut never halves an emoji.
  name = Array.from(next).slice(0, TEAM_MAX).join("")
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useTeamName() {
  return useSyncExternalStore(subscribe, () => name, () => "")
}

/** The name as it stands on the screens, in its own direction. */
export function TeamName() {
  return <bdi>{useTeamName().trim() || DEFAULT_TEAM}</bdi>
}
