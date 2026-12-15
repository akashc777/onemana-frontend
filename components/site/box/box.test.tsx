// @vitest-environment jsdom
import { act } from "react"
import { createRoot, hydrateRoot, type Root } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { BoxHero } from "@/components/site/box/BoxHero"
import { TEAM_MAX, setTeamName } from "@/components/site/box/teamName"
import { AREA_SAYS } from "@/components/site/box/says"
import { AREAS } from "@/lib/areas"

/** What the box does once its script is here: the drawers as tabs, and the name on the plate. */
let host: HTMLElement
let root: Root | undefined
const $ = <T extends Element>(s: string) => host.querySelector<T>(s)!
const tab = (a: string) => $<HTMLButtonElement>(`#hb-tab-${a}`)
const opened = () => [...host.querySelectorAll('[role="tab"][aria-selected="true"]')].map((t) => t.id.replace("hb-tab-", ""))
const settle = () => act(async () => void (await new Promise((r) => setTimeout(r, 60))))
const key = (k: string, on: Element = document.activeElement!) => act(async () => void on.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true })))
const write = (value: string) =>
  act(async () => {
    const input = $<HTMLInputElement>(".hb-plate input")
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value)
    input.dispatchEvent(new Event("input", { bubbles: true }))
  })
const onScreens = () => [...host.querySelectorAll(".hb-brow")].map((b) => b.textContent)

beforeEach(async () => {
  ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
  // A scene asks for these; jsdom has neither, and nothing here plays one.
  vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} })
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
  host = document.body.appendChild(document.createElement("div"))
  root = createRoot(host)
  await act(async () => root!.render(<BoxHero facts={null} />))
})
afterEach(async () => {
  await act(async () => root?.unmount())
  setTeamName("")
  host.remove()
  vi.unstubAllGlobals()
})

describe("the drawers", () => {
  it("open on a press, one at a time, and the panel is named by the one that is out", async () => {
    expect(opened()).toEqual(["chat"])
    for (const a of ["tables", "calls", "agents"] as const) {
      await act(async () => tab(a).click())
      await settle()
      expect(opened()).toEqual([a])
      expect($('[role="tabpanel"]').getAttribute("aria-labelledby")).toBe(`hb-tab-${a}`)
      expect($('[role="tabpanel"] .sr-only').textContent).toBe(AREA_SAYS[a])
      expect(host.querySelectorAll(".hb-bay[data-on]")).toHaveLength(1)
      expect(host.querySelectorAll(".hb-screen[data-on]")).toHaveLength(1)
    }
  })

  it("are one Tab stop the arrows walk round, Home and End jump, and focus goes with them", async () => {
    tab("chat").focus()
    for (const [k, to] of [["ArrowRight", "calls"], ["ArrowDown", "docs"], ["ArrowLeft", "calls"], ["End", "agents"], ["ArrowRight", "chat"], ["ArrowLeft", "agents"], ["Home", "chat"]] as const) {
      await key(k)
      await settle()
      expect(opened(), k).toEqual([to])
      expect(document.activeElement, k).toBe(tab(to))
      expect([...host.querySelectorAll<HTMLElement>('[role="tab"]')].filter((t) => t.tabIndex === 0), k).toEqual([tab(to)])
    }
  })

  it("keep up with a held arrow: each press goes on from the drawer last asked for, not the one still out", async () => {
    tab("chat").focus()
    for (let i = 0; i < 3; i++) await key("ArrowRight")
    expect(document.activeElement).toBe(tab(AREAS[3]!))
    await settle()
    expect(opened()).toEqual([AREAS[3]])
  })

  it("stop the opening move for good at the reader's first pull", async () => {
    expect($(".hb-works").hasAttribute("data-boot")).toBe(true)
    await act(async () => tab("docs").click())
    expect($(".hb-works").hasAttribute("data-boot")).toBe(false)
  })

  it("every area has a page for a computer and one for a phone", async () => {
    for (const a of AREAS) {
      await act(async () => tab(a).click())
      await settle()
      const fits = [...host.querySelectorAll(`.hb-screen[data-area="${a}"] .hb-fit`)]
      expect(fits, a).toHaveLength(2)
      for (const f of fits) expect(f.textContent!.length, a).toBeGreaterThan(20)
      // A picture: hidden from screen readers, so nothing in it may take focus, and a scene's pointer stays off.
      expect(host.querySelector(`.hb-screen[data-area="${a}"] :is(a, button, input, textarea, select, [tabindex], .sc-ptr:not([data-sc-state="off"]))`), a).toBeNull()
    }
  })
})

describe("the name on the plate", () => {
  it("goes on every screen as it is typed, and back to Your team when it is cleared", async () => {
    await act(async () => tab("docs").click())
    await settle()
    expect(onScreens()).toEqual(["Your team", "Your team"])
    await write("Night Owls")
    expect(onScreens()).toEqual(["Night Owls", "Night Owls"])
    await write("   ")
    expect(onScreens()).toEqual(["Your team", "Your team"])
  })

  it("is only ever text, whatever is written", async () => {
    for (const s of ["<b>Bold</b>", "<img src=x onerror=1>", "Fjällräven 🏔️", "שלום עולם", "{{7*7}}"]) {
      await write(s)
      expect(onScreens(), s).toEqual([s])
      expect(host.querySelector(".hb-brow b, .hb-brow img, .hb-strip b, .hb-strip img"), s).toBeNull()
      // In its own direction, so a right-to-left name doesn't turn the line round it.
      expect(host.querySelector(".hb-brow bdi"), s).not.toBeNull()
    }
    expect($("input").getAttribute("dir")).toBe("auto")
  })

  it("stops at its cap however it arrives, and never halves an emoji", async () => {
    await write("x".repeat(60))
    expect(onScreens()).toEqual(["x".repeat(TEAM_MAX)])
    await write("🏕".repeat(60))
    expect(onScreens()).toEqual(["🏕".repeat(TEAM_MAX)])
  })

  it("stays in the page: not sent, not stored, not in the address", async () => {
    const sent = vi.fn()
    vi.stubGlobal("fetch", sent)
    Object.defineProperty(navigator, "sendBeacon", { value: sent, configurable: true })
    const open = vi.spyOn(XMLHttpRequest.prototype, "open").mockImplementation(sent)
    const keep = vi.spyOn(Storage.prototype, "setItem").mockImplementation(sent)
    const said = vi.spyOn(console, "log").mockImplementation(sent)
    const before = window.location.href
    await write("Secret Squad")
    await settle()
    expect(sent).not.toHaveBeenCalled()
    expect(document.cookie).not.toContain("Secret")
    expect(window.location.href).toBe(before)
    for (const s of [open, keep, said]) s.mockRestore()
  })

  it("keeps what was written before the page's script arrived", async () => {
    await act(async () => root!.unmount())
    host.innerHTML = renderToString(<BoxHero facts={null} />)
    $<HTMLInputElement>(".hb-plate input").value = "Early Birds"
    await act(async () => void (root = hydrateRoot(host, <BoxHero facts={null} />)))
    expect(onScreens()).toEqual(["Early Birds"])
    expect($<HTMLInputElement>(".hb-plate input").value).toBe("Early Birds")
  })
})
