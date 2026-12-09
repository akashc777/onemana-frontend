// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { adminApi, downloadWithToken } from "@/lib/adminApi"

/**
 * THE PREVIEW IS THE MONTH YOU CHOSE. The GSTR-1 and GSTR-3B panels preview a
 * month and download its JSON. Changing the month after a preview left the old
 * month's figures on screen while Download JSON fetched the new month, so the
 * figures checked before filing were not the ones uploaded. Here the preview
 * follows the chosen month, and an answer for a month that is no longer chosen
 * (a slow one that lands after a newer ask) never replaces the newer figures.
 *
 * The same holds for what an ask ends: a late failure for an older month never
 * shows, and an older answer never ends the newer ask's "Generating…". A
 * failed download's message goes when the month changes, so it never hides
 * the new month's own error. GSTR-3B's figures also depend on the ITC, reverse
 * charge and interest typed under them, which Download JSON sends: once
 * previewed, an edit there drops the figures made with the old inputs and
 * asks again with the new ones, so the cash payable on screen is the return
 * that is filed.
 */

type Pending = { year: number; month: number; resolve: () => void; reject: () => void }
const pending: Pending[] = []

function gstr1(year: number, month: number) {
  const period = `${year}-${String(month).padStart(2, "0")}`
  return {
    summary: {
      gstin: "29ABCDE1234F1Z5", period, fp: `${String(month).padStart(2, "0")}${year}`,
      invoice_count: month, taxable_value: month * 1000, cgst: 0, sgst: 0, igst: 0, total: month * 1000,
      b2b_count: 0, b2cl_count: 0, b2cs_count: month, export_count: 0,
      credit_note_count: 0, cdnr_count: 0, cdnur_count: 0, credit_total: 0,
    },
    exceptions: [],
  }
}

function gstr3b(year: number, month: number) {
  const period = `${year}-${String(month).padStart(2, "0")}`
  return {
    summary: {
      gstin: "29ABCDE1234F1Z5", period, fp: `${String(month).padStart(2, "0")}${year}`,
      outward_taxable: month * 1000, zero_rated_value: 0, output_igst: 0, output_cgst: 0, output_sgst: 0,
      inter_unreg_value: 0, cash_igst: 0, cash_cgst: 0, cash_sgst: 0, cash_this_month: 0,
    },
    recon: { matches: true, note: `checked ${period}` },
  }
}

/** Each ask waits until the test answers it, so the order answers land in is the test's to choose. */
function deferred<T>(year: number, month: number, value: T): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    pending.push({ year, month, resolve: () => resolve(value), reject: () => reject(new Error(`No figures for month ${month}.`)) })
  })
}

vi.mock("@/lib/adminApi", () => ({
  adminApi: {
    gstr1Summary: vi.fn((year: number, month: number) => deferred(year, month, gstr1(year, month))),
    gstr1JsonUrl: (year: number, month: number) => `/gstr1.json?year=${year}&month=${month}`,
    gstr3bSummary: vi.fn((year: number, month: number) => deferred(year, month, gstr3b(year, month))),
    gstr3bJsonUrl: (year: number, month: number) => `/gstr3b.json?year=${year}&month=${month}`,
  },
  downloadWithToken: vi.fn(async () => undefined),
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | undefined

beforeEach(() => {
  pending.length = 0
  // 15 Mar 2026: the panels open on February, the month filed in March.
  vi.useFakeTimers({ toFake: ["Date"] })
  vi.setSystemTime(new Date("2026-03-15T10:00:00+05:30"))
})

afterEach(async () => {
  if (root) await act(async () => root?.unmount())
  root = undefined
  document.body.innerHTML = ""
  vi.useRealTimers()
})

async function mount(node: React.ReactNode) {
  const host = document.createElement("div")
  document.body.appendChild(host)
  root = createRoot(host)
  await act(async () => root!.render(node))
  return host
}

function button(host: HTMLElement, name: RegExp): HTMLButtonElement {
  const b = Array.from(host.querySelectorAll("button")).find((x) => name.test(x.textContent ?? ""))
  if (!b) throw new Error(`no button ${name}`)
  return b
}

async function chooseMonth(host: HTMLElement, month: number) {
  const select = host.querySelector("select") as HTMLSelectElement
  await act(async () => {
    select.value = String(month)
    select.dispatchEvent(new Event("change", { bubbles: true }))
  })
}

async function answer(month: number) {
  const ask = pending.find((p) => p.month === month)
  if (!ask) throw new Error(`nothing asked for month ${month}`)
  pending.splice(pending.indexOf(ask), 1)
  await act(async () => {
    ask.resolve()
    await Promise.resolve()
  })
}

const PANELS = [
  ["GSTR-1", async () => (await import("./GSTR1Panel")).GSTR1Panel],
  ["GSTR-3B", async () => (await import("./GSTR3BPanel")).GSTR3BPanel],
] as const

describe.each(PANELS)("the %s preview follows the chosen month", (_name, load) => {
  it("drops February's figures when March is chosen, and shows March's", async () => {
    const Panel = await load()
    const host = await mount(<Panel />)
    await act(async () => button(host, /Preview/).click())
    await answer(2)
    expect(host.textContent).toContain("2026-02")

    await chooseMonth(host, 3)
    // February's figures are gone the moment March is chosen ...
    expect(host.textContent).not.toContain("2026-02")
    // ... and March's preview is asked for without a second press.
    await answer(3)
    expect(host.textContent).toContain("2026-03")
    expect(host.textContent).not.toContain("2026-02")
  })

  it("never lets a slow answer for an earlier month replace the newer one", async () => {
    const Panel = await load()
    const host = await mount(<Panel />)
    await act(async () => button(host, /Preview/).click())
    await chooseMonth(host, 4)
    // April answers first, February (asked first) lands after it.
    await answer(4)
    expect(host.textContent).toContain("2026-04")
    if (pending.some((p) => p.month === 2)) await answer(2)
    expect(host.textContent).toContain("2026-04")
    expect(host.textContent).not.toContain("2026-02")
  })

  it("stays a press away until the first preview is asked for", async () => {
    const Panel = await load()
    const host = await mount(<Panel />)
    await chooseMonth(host, 5)
    expect(pending).toHaveLength(0)
    expect(host.textContent).not.toContain("2026-05")
  })
})

/** The ask for `month` fails. */
async function fail(month: number) {
  const ask = pending.find((p) => p.month === month)
  if (!ask) throw new Error(`nothing asked for month ${month}`)
  pending.splice(pending.indexOf(ask), 1)
  await act(async () => {
    ask.reject()
    await Promise.resolve()
    await Promise.resolve()
  })
}

describe.each(PANELS)("what ends a %s preview", (_name, load) => {
  it("a failed load says so, with no figures, and Preview can be pressed again", async () => {
    const Panel = await load()
    const host = await mount(<Panel />)
    await act(async () => button(host, /Preview/).click())
    await fail(2)
    expect(host.textContent).toContain("No figures for month 2.")
    expect(host.textContent).not.toContain("2026-02")
    expect(button(host, /Preview/).disabled).toBe(false)
  })

  it("a late failure for an older month never shows beside the newer month", async () => {
    const Panel = await load()
    const host = await mount(<Panel />)
    await act(async () => button(host, /Preview/).click())
    await chooseMonth(host, 4)
    await answer(4)
    await fail(2)
    expect(host.textContent).toContain("2026-04")
    expect(host.textContent).not.toContain("No figures")
  })

  it("an older answer landing never ends the newer ask's Generating", async () => {
    const Panel = await load()
    const host = await mount(<Panel />)
    await act(async () => button(host, /Preview/).click())
    await chooseMonth(host, 4)
    await answer(2)
    expect(button(host, /Generating|Preview/).textContent).toBe("Generating…")
    expect(button(host, /Generating|Preview/).disabled).toBe(true)
  })

  it("switching back to a month already seen shows that month again", async () => {
    const Panel = await load()
    const host = await mount(<Panel />)
    await act(async () => button(host, /Preview/).click())
    await answer(2)
    await chooseMonth(host, 3)
    await answer(3)
    await chooseMonth(host, 2)
    expect(host.textContent).not.toContain("2026-03")
    await answer(2)
    expect(host.textContent).toContain("2026-02")
  })

  it("a second press clears the figures while it asks again", async () => {
    const Panel = await load()
    const host = await mount(<Panel />)
    await act(async () => button(host, /Preview/).click())
    await answer(2)
    await act(async () => button(host, /Preview/).click())
    expect(host.textContent).not.toContain("2026-02")
  })

  it("a failed download's message goes with its month, and never hides the new month's error", async () => {
    const Panel = await load()
    const host = await mount(<Panel />)
    await act(async () => button(host, /Preview/).click())
    await answer(2)
    vi.mocked(downloadWithToken).mockRejectedValueOnce(new Error("offline"))
    await act(async () => {
      button(host, /Download JSON/).click()
      await Promise.resolve()
    })
    expect(host.textContent).toContain("Download failed. Please retry.")
    await chooseMonth(host, 3)
    expect(host.textContent).not.toContain("Download failed")
    await fail(3)
    expect(host.textContent).toContain("No figures for month 3.")
  })
})

describe("GSTR-3B: the figures follow the inputs Download JSON sends", () => {
  async function typeIn(host: HTMLElement, label: string, value: string) {
    const input = Array.from(host.querySelectorAll("label")).find((l) => l.textContent?.startsWith(label))!.querySelector("input")!
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
    await act(async () => {
      set.call(input, value)
      input.dispatchEvent(new Event("input", { bubbles: true }))
    })
  }

  it("an edit after Preview drops the old figures and asks again with the new inputs", async () => {
    const Panel = (await import("./GSTR3BPanel")).GSTR3BPanel
    const host = await mount(<Panel />)
    await act(async () => button(host, /Preview/).click())
    await answer(2)
    expect(host.textContent).toContain("2026-02")
    await typeIn(host, "ITC IGST", "5000")
    // The figures made without the ITC are gone at once ...
    expect(host.textContent).not.toContain("2026-02")
    // ... and the new ask carries it, as the download will.
    expect(vi.mocked(adminApi.gstr3bSummary).mock.lastCall).toEqual([2026, 2, { itc_igst: 5000 }])
    await answer(2)
    expect(host.textContent).toContain("2026-02")
    expect(host.textContent).toContain("follow your edits")
  })

  it("before the first Preview an edit asks for nothing", async () => {
    const Panel = (await import("./GSTR3BPanel")).GSTR3BPanel
    const host = await mount(<Panel />)
    await typeIn(host, "ITC IGST", "5000")
    expect(pending).toHaveLength(0)
  })
})
