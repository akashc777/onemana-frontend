// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, expect, it, vi } from "vitest"
import type { CloudWait } from "@/lib/adminApi"
import { WaitingServers, WaitingServersLine } from "./WaitingServers"

/**
 * PAID, AND NO SERVER YET. When nothing in stock fits what a buyer paid, the
 * owner decides at the figures on screen. A yes is sent once however often the
 * button is pressed, at exactly those figures; when they have changed, the
 * store's refusal is read in its own words beside the new ones.
 */

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const machine = { region_name: "Canada", plan_code: "sample-1", datacenter: "bhs", memory: "ram-64g", storage: "softraid-2x512nvme", rent_paise: 800000, setup_paise: 800000 }
const wait: CloudWait = {
  subscription_id: "s1", customer_email: "asha@example.com", people: 42, size: "s100", country: "any", paid_at: "2026-12-25T06:00:00Z",
  month_paise: 2550000, owner_rent_paise: null, owner_setup_paise: null, ordered: false, machine, profit: { revenue_paise: 2550000, after_tax_pct: 41.2 },
  why: "every machine in stock leaves too little of what was paid",
}

let root: Root | undefined
afterEach(async () => {
  await act(async () => root?.unmount())
  document.body.innerHTML = ""
  vi.unstubAllGlobals()
})

async function draw(prices: () => Response, accept: () => Response = () => new Response("{}", { status: 500 })) {
  const posts: { url: string; body: unknown }[] = []
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method !== "POST") return prices()
    posts.push({ url: String(url), body: init.body })
    return accept()
  }))
  await act(async () => root?.unmount())
  const host = document.body.appendChild(document.createElement("div"))
  root = createRoot(host)
  await act(async () => root!.render(<><WaitingServersLine /><WaitingServers /></>))
  return { host, posts }
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
const list = (...waiting: CloudWait[]) => () => json({ data: { waiting } })

it("lists paid orders without a server, and says yes once, at the figures shown", async () => {
  // A store without the address, without the list, or with nobody waiting draws nothing.
  for (const none of [() => json({}, 404), () => json({ data: { lines: [] } }), () => json({ data: { waiting: null } }), list()])
    expect((await draw(none)).host.textContent).toBe("")

  expect((await draw(list(wait, { ...wait, subscription_id: "s2" }, { ...wait, subscription_id: "s3", ordered: true }))).host.textContent)
    .toContain("3 paid Cloud orders wait for a server. 2 aren't bought by themselves. See Workspaces.")

  let now: CloudWait = wait
  let answer = json({ msg: "that server is gone and the next one costs more; look at the new figures and decide again" }, 409)
  const { host, posts } = await draw(() => list(now)(), () => answer)
  const text = () => host.textContent ?? ""
  const button = () => host.querySelector("button")
  for (const words of ["1 paid Cloud order waits for a server. 1 isn't bought by itself. See Workspaces.", "asha@example.com", "42 people, any country", "They pay, before GST₹25,500.00 a month", "₹8,000.00 a month and ₹8,000.00 setup, before GST", "in Canada (BHS)", "41.2%, about ₹10,506.00 a month", "Not bought by itself: every machine"])
    expect(text()).toContain(words)
  expect(button()?.textContent).toBe("Order it at ₹8,000.00 a month and ₹8,000.00 setup")

  // One touch orders nothing: it asks first, naming what is ordered and for whom.
  const sheet = () => document.querySelector<HTMLElement>('[role="alertdialog"]')
  const answers = async (words: string) => act(async () => [...sheet()!.querySelectorAll("button")].find((b) => b.textContent === words)!.click())
  await act(async () => { button()!.click(); button()!.click() })
  for (const words of ["asha@example.com", "42 people, any country", machine.plan_code, machine.region_name, "₹8,000.00 a month and ₹8,000.00 setup", "They pay ₹25,500.00 a month before GST", "Your profit after every cost and tax"])
    expect(sheet()?.textContent).toContain(words)
  await act(async () => [...sheet()!.querySelectorAll("button")].find((b) => b.textContent !== "Order it")!.click())
  expect(sheet()).toBeNull()
  expect(posts).toEqual([])

  // Refused: the store's words, and the figures as they are now.
  now = { ...wait, machine: { ...machine, rent_paise: 900000 } }
  await act(async () => { button()!.click(); button()!.click() })
  await answers("Order it")
  expect(posts).toEqual([{ url: expect.stringContaining("/onecamp/admin/cloud/waiting/s1/accept"), body: JSON.stringify({ rent_paise: 800000, setup_paise: 800000 }) }])
  expect(host.querySelector("[role=alert]")?.textContent).toBe("That server is gone and the next one costs more; look at the new figures and decide again.")
  expect(button()?.textContent).toContain("₹9,000.00 a month")

  // Taken: no button, also while the list still shows the order as it was.
  answer = json({ msg: "Saved." })
  await act(async () => { button()!.click(); button()!.click() })
  await answers("Order it")
  expect(posts).toHaveLength(2)
  expect(posts[1].body).toBe(JSON.stringify({ rent_paise: 900000, setup_paise: 800000 }))
  expect(text()).toContain("Accepted, bought at the next pass.")
  expect(button()).toBeNull()

  const other: [Partial<CloudWait>, string][] = [
    [{ owner_rent_paise: 800000, owner_setup_paise: 800000, why: "" }, "Accepted, bought at the next pass."],
    [{ ordered: true }, "Ordered."],
    [{ why: "" }, "Bought by itself at the next pass."],
    [{ machine: null, profit: null }, "None in stock that fits"],
    [{ people: undefined, customer_email: undefined, country: "gb", machine: null }, "Subscription s1"],
    [{ people: undefined, country: "gb", machine: null }, "up to 100 people, United Kingdom"],
  ]
  for (const [change, words] of other) {
    const { host: h } = await draw(list({ ...wait, ...change }))
    expect(h.textContent).toContain(words)
    expect(h.querySelector("button")).toBeNull()
  }
})
