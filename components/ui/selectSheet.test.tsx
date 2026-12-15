// @vitest-environment jsdom
import { act, useState } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { Select } from "@/components/ui/Select"
import { appComponents } from "@/lib/tailwindAppSystem"

/**
 * ON A PHONE THE SELECT IS A SHEET WITH A SEARCH. The checkout's country list
 * is about 250 names and the state list 36, and on a phone they opened as a
 * small list under the field, scrolled with a thumb, with no way to type
 * "Ind". Below 640 px the select now opens a sheet from the bottom edge (the
 * site's overlay rule on phones) with a search field at the top, 16 px so
 * iOS does not zoom the page, and the matching options under it. On a
 * computer it stays the list under the field, keys and all.
 *
 * Escape closes the sheet wherever focus is inside it (the Close button too),
 * and the edge is exact: 639 px is a phone, 640 px is not. The sheet's rows
 * are 44 px with 16 px words, in line with the search above them, and the
 * sheet keeps its height while the buyer types, so the search never jumps and
 * the matches stay above a keyboard that covers the page.
 */

const COUNTRIES = [
  { value: "FR", label: "France" },
  { value: "DE", label: "Germany" },
  { value: "IN", label: "India" },
  { value: "ID", label: "Indonesia" },
  { value: "IE", label: "Ireland" },
  { value: "GB", label: "United Kingdom" },
  { value: "US", label: "United States" },
  { value: "CI", label: "Côte d’Ivoire" },
]

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | undefined
let picked: string[] = []

/** A screen `width` px wide, as matchMedia answers for it. */
function screen(width: number) {
  vi.stubGlobal("matchMedia", (q: string) => {
    const max = /max-width:\s*([\d.]+)px/.exec(q)
    return {
      matches: max ? width <= Number(max[1]) : false,
      media: q,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      onchange: null,
      dispatchEvent: () => false,
    }
  })
}

function Harness() {
  const [value, setValue] = useState("US")
  return (
    <Select
      label="Country"
      value={value}
      onChange={(v) => {
        picked.push(v)
        setValue(v)
      }}
      options={COUNTRIES}
    />
  )
}

beforeEach(() => {
  picked = []
  // What jsdom leaves out and the select uses to keep the option under the keys in view.
  Element.prototype.scrollIntoView = () => {}
  if (!globalThis.CSS?.escape) vi.stubGlobal("CSS", { escape: (s: string) => s.replace(/[^\w-]/g, (c) => `\\${c}`) })
})
afterEach(async () => {
  if (root) await act(async () => root?.unmount())
  root = undefined
  document.body.innerHTML = ""
  vi.unstubAllGlobals()
})

async function mount() {
  const host = document.createElement("div")
  document.body.appendChild(host)
  root = createRoot(host)
  await act(async () => root!.render(<Harness />))
  return host
}

const combobox = (host: HTMLElement) => host.querySelector('[role="combobox"]') as HTMLElement
const sheet = () => document.querySelector('[role="dialog"]') as HTMLElement | null

async function type(input: HTMLInputElement, text: string) {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
  await act(async () => {
    set.call(input, text)
    input.dispatchEvent(new Event("input", { bubbles: true }))
  })
}

async function key(el: HTMLElement, k: string) {
  await act(async () => {
    el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }))
  })
}

const optionLabels = (scope: ParentNode) => Array.from(scope.querySelectorAll('[role="option"]')).map((o) => o.textContent)

describe("the select on a phone (390 px)", () => {
  beforeEach(() => screen(390))

  it("opens a sheet named by the field, with a 16 px search field that has focus", async () => {
    const host = await mount()
    await act(async () => combobox(host).click())
    const dialog = sheet()
    expect(dialog).not.toBeNull()
    expect(dialog!.getAttribute("aria-modal")).toBe("true")
    expect(document.getElementById(dialog!.getAttribute("aria-labelledby")!)?.textContent).toBe("Country")
    const search = dialog!.querySelector('input[type="search"]') as HTMLInputElement
    expect(search).not.toBeNull()
    expect(document.activeElement).toBe(search)
    // ui-field is 16 px below md, so iOS keeps the page's zoom.
    expect(search.className).toMatch(/\bui-field\b/)
    const field = appComponents()[".ui-field"] as { fontSize: string }
    expect(parseFloat(field.fontSize) * (field.fontSize.endsWith("rem") ? 16 : 1)).toBeGreaterThanOrEqual(16)
    // Every option, 44 px under a finger as the list's are.
    expect(optionLabels(dialog!)).toHaveLength(COUNTRIES.length)
    // The page under it holds still.
    expect(document.body.style.overflow).toBe("hidden")
  })

  it("shows one close mark: the browser's own clear button in the search is hidden, as in the docs search", async () => {
    const host = await mount()
    await act(async () => combobox(host).click())
    const search = sheet()!.querySelector('input[type="search"]') as HTMLInputElement
    expect(search.className).toContain("[&::-webkit-search-cancel-button]:hidden")
  })

  it("narrows to what is typed, names first, ignoring case and accents", async () => {
    const host = await mount()
    await act(async () => combobox(host).click())
    const search = sheet()!.querySelector('input[type="search"]') as HTMLInputElement
    await type(search, "ind")
    expect(optionLabels(sheet()!)).toEqual(["India", "Indonesia"])
    await type(search, "cote")
    expect(optionLabels(sheet()!)).toEqual(["Côte d’Ivoire"])
    await type(search, "king")
    expect(optionLabels(sheet()!)).toEqual(["United Kingdom"])
    await type(search, "zz")
    expect(optionLabels(sheet()!)).toEqual([])
    expect(sheet()!.textContent).toContain("No match")
  })

  it("a tap picks, closes the sheet and gives focus back to the field", async () => {
    const host = await mount()
    await act(async () => combobox(host).click())
    await type(sheet()!.querySelector('input[type="search"]') as HTMLInputElement, "ind")
    const india = Array.from(sheet()!.querySelectorAll('[role="option"]')).find((o) => o.textContent === "India") as HTMLElement
    await act(async () => india.click())
    expect(picked).toEqual(["IN"])
    expect(sheet()).toBeNull()
    expect(document.activeElement).toBe(combobox(host))
    expect(combobox(host).textContent).toContain("India")
    expect(document.body.style.overflow).toBe("")
  })

  it("the keys work from the search: arrows move, Enter picks, Escape closes and keeps the value", async () => {
    const host = await mount()
    await act(async () => combobox(host).click())
    const search = sheet()!.querySelector('input[type="search"]') as HTMLInputElement
    await type(search, "ind")
    await key(search, "ArrowDown")
    await key(search, "Enter")
    expect(picked).toEqual(["ID"])
    await act(async () => combobox(host).click())
    await key(sheet()!.querySelector('input[type="search"]') as HTMLInputElement, "Escape")
    expect(sheet()).toBeNull()
    expect(picked).toEqual(["ID"])
  })
})

describe("the sheet's keys and shape (390 px)", () => {
  beforeEach(() => screen(390))

  it("Escape with focus on the sheet's Close closes it and gives focus back to the field", async () => {
    const host = await mount()
    await act(async () => combobox(host).click())
    const close = sheet()!.querySelector('button[aria-label="Close"]') as HTMLButtonElement
    close.focus()
    await key(close, "Escape")
    expect(sheet()).toBeNull()
    expect(document.activeElement).toBe(combobox(host))
  })

  it("its rows are 48 px, a phone menu's, with 16 px words, and the list lines up with the search", async () => {
    const host = await mount()
    await act(async () => combobox(host).click())
    const dialog = sheet()!
    for (const row of Array.from(dialog.querySelectorAll('[role="option"]'))) {
      expect(row.className).toMatch(/\bmin-h-12\b/)
      expect(row.className).toMatch(/\btext-body\b/)
      expect(row.className).not.toMatch(/\bmin-h-\[34px\]|\btext-small\b/)
    }
    // The search's box is px-4; so is the list's, so a row's tint runs as wide as the field.
    expect(dialog.querySelector('input[type="search"]')!.parentElement!.className).toMatch(/\bpx-4\b/)
    expect(dialog.querySelector('[role="listbox"]')!.className).toMatch(/\bpx-4\b/)
  })

  it("keeps its height while the buyer types: a fixed height, not one that follows the matches", async () => {
    const host = await mount()
    await act(async () => combobox(host).click())
    await type(sheet()!.querySelector('input[type="search"]') as HTMLInputElement, "ind")
    const cls = sheet()!.className
    expect(cls).toMatch(/(^|\s)h-\[85dvh\](\s|$)/)
    expect(cls).not.toMatch(/max-h-/)
    // No match is said right under the search, not at the sheet's foot.
    const search = sheet()!.querySelector('input[type="search"]') as HTMLInputElement
    await type(search, "zzz")
    const none = sheet()!.querySelector('[role="status"]') as HTMLElement
    expect(none.textContent).toContain("No match")
    expect(none.previousElementSibling).toBe(search.parentElement)
  })
})

describe("the edge between a phone and a computer", () => {
  it("at 640 px the list stays under the field", async () => {
    screen(640)
    const host = await mount()
    await act(async () => combobox(host).click())
    expect(sheet()).toBeNull()
  })

  it("at 639 px the sheet opens", async () => {
    screen(639)
    const host = await mount()
    await act(async () => combobox(host).click())
    expect(sheet()).not.toBeNull()
  })
})

describe("the select on a computer (1280 px)", () => {
  beforeEach(() => screen(1280))

  it("stays the list under the field, with no sheet", async () => {
    const host = await mount()
    await act(async () => combobox(host).click())
    expect(sheet()).toBeNull()
    const list = host.querySelector('[role="listbox"]') as HTMLElement
    expect(list.hidden).toBe(false)
    expect(optionLabels(list)).toHaveLength(COUNTRIES.length)
    // The list under the field is a menu: padded 6 px, its rows 34 px at least and padded 10 px.
    expect(list.className).toMatch(/(^|\s)p-1\.5(\s|$)/)
    for (const row of Array.from(list.querySelectorAll('[role="option"]'))) expect(row.className).toMatch(/(^|\s)min-h-\[34px\](\s|$)/)
  })
})
