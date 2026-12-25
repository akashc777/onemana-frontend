// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, expect, it, vi } from "vitest"
import type { CloudWait } from "@/lib/adminApi"
import { BackupLine, BackupsNote, useBackups } from "./BackupLine"
import { BringBack } from "./BringBack"
import { DisputesPanel } from "./DisputesPanel"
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

async function draw(prices: () => Response, accept: () => Response = () => new Response("{}", { status: 500 }), page = <><WaitingServersLine /><WaitingServers /></>) {
  const posts: { url: string; body: unknown }[] = []
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method !== "POST") return prices()
    posts.push({ url: String(url), body: init.body })
    return accept()
  }))
  await act(async () => root?.unmount())
  const host = document.body.appendChild(document.createElement("div"))
  root = createRoot(host)
  await act(async () => root!.render(page))
  return { host, posts }
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
const list = (...waiting: CloudWait[]) => () => json({ data: { waiting } })

async function paidOrdersWait() {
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
}

/** A bank asks for a payment back: each state in its own words, and nobody let go of without a yes. */
async function disputes() {
  const row = (state: string, held = false, id = `disp_${state}`) => ({ id, day: "2026-12-24", sum: "₹25,500.00", state, who: `${state}.onemana.dev`, held })
  const show = (rows: () => Response, release?: () => Response) => draw(rows, release, <DisputesPanel />)
  const words = {
    question: "The bank asks a question. Answer it if you haven’t yet: the mail names the last day.",
    open: "The bank has taken the money for now. Answer it if you haven’t yet: the mail names the last day.",
    won: "Won: the money stays with us",
    lost: "Lost: the bank has sent the money back",
    "early-warning": "The store says “early-warning”, which this page has no words for yet",
  }
  // Each alone, so no state can borrow another's words.
  for (const [state, said] of Object.entries(words)) {
    const text = (await show(() => json({ data: [row(state)] }))).host.textContent ?? ""
    for (const w of Object.values(words)) expect(text.includes(w), `${state}: ${w}`).toBe(w === said)
    for (const w of [`${state}.onemana.dev`, "₹25,500.00 · asked back on 24 Dec 2026"]) expect(text).toContain(w)
    expect(text).not.toMatch(/customer is|hold its|holds its/i)
    expect(text.includes("no answer in time counts as lost"), state).toBe(!["won", "lost"].includes(state))
    expect(text).not.toContain("Let this customer go on")
  }
  // A store that sends the last day: by the clock in India, and only while it isn't answered.
  for (const [more, said] of [
    [{ answer_by: "2026-12-28T18:29:00Z" }, "The bank has taken the money for now. Answer by 28 Dec 2026."],
    [{ answer_by: "2026-12-28T18:31:00Z", answered: false }, "The bank has taken the money for now. Answer by 29 Dec 2026."],
    [{ answer_by: "2026-12-28T18:29:00Z", answered: true }, "The bank has taken the money for now. Answered. The bank decides now; a mail says how it ends."],
    [{ answered: true }, "The bank has taken the money for now. Answered. The bank decides now; a mail says how it ends."],
    [{ answer_by: "soon" }, words.open],
  ] as const)
    expect((await show(() => json({ data: [{ ...row("open"), ...more }] }))).host.textContent, JSON.stringify(more)).toContain(said)
  expect((await show(() => json({ data: [{ ...row("won"), answer_by: "2026-12-28T18:29:00Z" }] }))).host.textContent).not.toContain("Answer")
  // Nothing to answer, and a customer who still waits for the owner's yes.
  for (const [rows, said] of [
    [[row("lost", true), row("won")], "Nothing to answer today: no bank is asking or deciding. One customer is still stopped, see below."],
    [[row("lost", true, "a"), row("lost", true, "b")], "Nothing to answer today: no bank is asking or deciding. 2 customers are still stopped, see below."],
    [[row("lost"), row("won")], "Nothing to answer today: no bank is asking or deciding.lost.onemana.dev"],
  ] as const)
    expect((await show(() => json({ data: rows }))).host.textContent).toContain(said)
  expect((await show(() => json({ data: [] }))).host.textContent).toBe("No bank has asked for a payment back.")
  // A store without the list says so; one that fails says why.
  expect((await show(() => new Response("404 page not found", { status: 404 }))).host.textContent).toBe("The store can’t list disputes yet. That comes with its next version.")
  expect((await show(() => json({ msg: "could not list the disputes" }, 500))).host.textContent).toContain("Could not list the disputes.")

  let rows = [row("open", true), row("lost")]
  let answer = json({ msg: "could not let go of the customer" }, 500)
  const { host, posts } = await show(() => json({ data: rows }), () => answer)
  const press = (at: ParentNode, name: string) => act(async () => [...at.querySelectorAll("button")].find((b) => b.textContent === name)!.click())
  const sheet = () => document.querySelector<HTMLElement>('[role="alertdialog"]')
  expect(host.textContent).toContain("This customer is stopped: no new order and no new server until you let them go on.")
  await press(host, "Let this customer go on")
  for (const w of ["Let open.onemana.dev go on?", "They can order again and get a server, and a workspace that runs goes on.", "Collecting doesn’t start again by itself", "The bank goes on deciding about this payment.", "This can’t be taken back here."])
    expect(sheet()?.textContent).toContain(w)
  await press(sheet()!, "Not now")
  expect(sheet()).toBeNull()
  expect(posts).toEqual([])

  await press(host, "Let this customer go on")
  await press(sheet()!, "Let them go on")
  expect(posts.map((p) => p.url.replace(/^.*(?=\/onecamp)/, ""))).toEqual(["/onecamp/admin/disputes/disp_open/release"])
  expect(host.querySelector('[role="alert"]')?.textContent).toBe("Could not let go of the customer.")

  // Done: the store's own words stay, and the list is as it is now.
  const said = "open.onemana.dev is let go of: the customer can order again and may get a server. Nothing was resumed: the collecting stays as it stands."
  answer = json({ data: { who: "open.onemana.dev", held: false, words: said } })
  rows = [row("open"), row("lost")]
  await press(host, "Let this customer go on")
  await press(sheet()!, "Let them go on")
  expect(posts).toHaveLength(2)
  expect(host.querySelector('[role="status"]')?.textContent).toBe(said)
  expect(host.querySelector("button")).toBeNull()
}

/** Whether a workspace could be brought back whole, and from when: the older copy leads. */
async function backups() {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-25T06:00:00Z") })
  const Page = () => {
    const backups = useBackups()
    return <><BackupsNote backups={backups} /><BackupLine backups={backups} slug="acme" /></>
  }
  const show = async (answer: () => Response) => (await draw(answer, undefined, <Page />)).host
  const files = { files: 1204, size_bytes: 3_100_000_000, missing: 0, as_of: "2026-12-24T21:40:00Z", late: false }
  const db = { workspace: "acme", newest: "20261224T224000Z", size_bytes: 5, keys_sealed: true, late: false }
  const both = "Database: today, 04:10. Files: today, 03:10 (1,204 files, 3.1 GB)."
  const late = (what: string) => ` The copy of its ${what} is late: a newer one should be there by now.`
  const rows: [string, object, string, boolean][] = [
    ["good, the files older", { ...db, files }, `Can be brought back as of today, 03:10 (India).${both}`, false],
    ["the database older", { ...db, newest: "20261223T224000Z", late: true, files }, `Can be brought back as of yesterday, 04:10 (India).Database: yesterday, 04:10. Files: today, 03:10 (1,204 files, 3.1 GB).${late("database")}`, true],
    ["files late", { ...db, files: { ...files, as_of: "2026-12-20T21:40:00Z", late: true } }, `Can be brought back as of 21 Dec 2026, 03:10 (India).Database: today, 04:10. Files: 21 Dec 2026, 03:10 (1,204 files, 3.1 GB).${late("files")}`, true],
    ["files missing", { ...db, files: { ...files, missing: 3 } }, `Can be brought back as of today, 03:10 (India), but without 3 of its 1,204 files: they have no good copy.${both}`, true],
    ["files never copied", { ...db, files: { ...files, as_of: undefined } }, "Can’t be brought back whole yet: its files have no good copy.Database: today, 04:10.", true],
    ["no database copy", { ...db, newest: "", files }, "Can’t be brought back yet: there is no off-site copy of its database.Files: today, 03:10 (1,204 files, 3.1 GB).", true],
    ["no keys", { ...db, keys_sealed: false, files }, `Can’t be brought back: the copy of its database has no keys beside it.${both}`, true],
    ["an older store", db, "Can’t be brought back yet: only its database has a copy elsewhere (today, 04:10, India), not its files.", true],
    ["the check stopped", { ...db, newest: "", problem: "finding the recorded copy in the store" }, "Whether it can be brought back isn’t known: the store stopped at “finding the recorded copy in the store”.", true],
  ]
  try {
    for (const [name, state, said, warn] of rows) {
      const host = await show(() => json({ data: [{ ...db, workspace: "other", newest: "" }, state], off: "", note: "" }))
      expect(host.textContent, name).toBe(said)
      expect(host.innerHTML.includes("text-amber-"), name).toBe(warn)
    }
    // The store's own sentences stand once, above the cards. A store without the list changes nothing.
    expect((await show(() => json({ data: [], off: "off-site backups are not configured", note: "" }))).textContent).toBe("Off-site backups are not configured.")
    expect((await show(() => json({ data: [], off: "", note: "The off-site copies stand in the region x." }))).textContent).toBe("The off-site copies stand in the region x.")
    expect((await show(() => json({ msg: "failed to load backups" }, 500))).textContent).toBe("Failed to load backups.")
    expect((await show(() => new Response("404 page not found", { status: 404 }))).innerHTML).toBe("")
  } finally {
    vi.useRealTimers()
  }
}

/** Bringing one back: the first press only looks, and nothing starts before the name is typed whole. */
async function bringingBack() {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-25T06:00:00Z") })
  const plan = { stamp: "20261224T224000Z", bytes: 1_200_000_000, files_to: "2026-12-24T21:40:00Z", old_runs: false, old_dead: true, old_said: "its machine did not answer on 3 looks from our server, a minute apart" }
  const no = (why: string) => () => json({ msg: `invalid domain: ${why}` }, 400)
  const running = no("it is being brought back already (database: restoring the copy on the machine)")
  const goesOn = "acme is being brought back.Restoring the copy on the machine.It goes on by itself, also with this page closed. A mail says how it went.Look againClose"
  let answer: () => Response = () => json({ data: plan })
  let started: () => Response = () => json({ data: { stamp: plan.stamp, step: "machine", detail: "looking for a machine" } })
  const card = async (first: () => Response) => {
    answer = first
    const { host, posts } = await draw(() => answer(), () => started(), <BringBack id="w1" slug="acme" />)
    const press = (name: string) => act(async () => [...host.querySelectorAll("button")].find((b) => b.textContent === name)!.click())
    expect(host.textContent).toBe("Bring it back…")
    expect(fetch).not.toHaveBeenCalled()
    await press("Bring it back…")
    const type = (at: number, words: string) => act(async () => {
      const input = host.querySelectorAll<HTMLInputElement>("input:not([type=checkbox])")[at]
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, words)
      input.dispatchEvent(new Event("input", { bubbles: true }))
    })
    const start = () => [...host.querySelectorAll("button")].find((b) => b.textContent === "Bring acme back")
    return { host, posts, press, type, start, text: () => host.textContent ?? "" }
  }
  try {
    // Nothing can be started, and why: no field and no button that starts.
    const rows: [() => Response, string][] = [
      [() => new Response("404 page not found", { status: 404 }), "The store can’t bring a workspace back yet.Close"],
      [() => json({ msg: "workspace not found" }, 404), "Whether acme can be brought back isn’t known just now. Workspace not found.Look againClose"],
      [() => json({ msg: "something went wrong on our side" }, 500), "Whether acme can be brought back isn’t known just now. Something went wrong on our side.Look againClose"],
      [no("its files have no good copy in a second place yet"), "acme can’t be brought back now.Its files have no good copy in a second place yet.Look againClose"],
      [running, goesOn],
      [() => json({ data: { ...plan, old_dead: false, old_said: "its machine did not answer on 1 of 3 looks from our server: look again in a minute" } }), "look again in a minute.Look againClose"],
    ]
    for (const [first, said] of rows) {
      const { host, posts, text } = await card(first)
      expect(text().endsWith(said), `${text()} / ${said}`).toBe(true)
      expect(host.querySelector("input")).toBeNull()
      expect(posts).toEqual([])
    }

    // Its machine is dead: the name once. The older copy leads.
    const dead = await card(() => json({ data: plan }))
    for (const w of ["acme would come back as of today, 03:10 (India). What was written in it after that is lost.", "Its database: today, 04:10 (1.2 GB). Its files: today, 03:10.", "Its machine did not answer on 3 looks from our server, a minute apart.", "The machine it has now is stopped and kept. People get in again before all files are back: copying them back can take a while. Once started, it can’t be stopped here."])
      expect(dead.text()).toContain(w)
    expect(dead.host.querySelectorAll("input")).toHaveLength(1)
    for (const typed of ["", "acm", "acme2"]) {
      await dead.type(0, typed)
      expect(dead.start()?.disabled, typed).toBe(true)
      await act(async () => dead.host.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })))
    }
    expect(dead.posts).toEqual([])
    await dead.type(0, "acme")
    answer = running
    await dead.press("Bring acme back")
    expect(dead.posts).toEqual([{ url: expect.stringMatching(/\/onecamp\/admin\/instance\/w1\/bring-back$/), body: JSON.stringify({ slug: "acme", replace_running: "", machine_broken: false }) }])
    expect(dead.text()).toBe(goesOn)
    // Over: the store doesn't say here how it went, and neither does the page.
    answer = () => json({ data: plan })
    await dead.press("Look again")
    // Nothing is asked again under it: after a success a second one would lose what was written since.
    expect(dead.text()).toBe("It isn’t being brought back any more. The store’s mail says how it went.Look againClose")
    expect(dead.posts).toHaveLength(1)
    await dead.press("Close")
    await dead.press("Bring it back…")
    expect(dead.start()?.disabled, "opened anew, it asks anew").toBe(true)

    // Its machine may still run: the name twice. Refused: the store's words, and all of it asked again.
    const alive = await card(() => json({ data: { ...plan, old_runs: true, old_dead: false, old_said: "its machine still answers" } }))
    expect(alive.text()).toContain("Tick this if its machine is broken: nobody gets that machine again.")
    expect(alive.host.querySelector("form p.text-amber-700")?.textContent, "the reason not to go on stands out").toBe("Its machine still answers.")
    expect(dead.host.querySelector("form p.text-amber-700")).toBeNull()
    await alive.type(0, "acme")
    expect(alive.start()?.disabled).toBe(true)
    await alive.type(1, "acme")
    await act(async () => alive.host.querySelector<HTMLInputElement>("[type=checkbox]")!.click())
    started = no("the workspace changed meanwhile; look again")
    await alive.press("Bring acme back")
    expect(alive.posts.map((p) => p.body)).toEqual([JSON.stringify({ slug: "acme", replace_running: "acme", machine_broken: true })])
    expect(alive.host.querySelector("[role=alert]")?.textContent).toBe("It was not started. The workspace changed meanwhile; look again.")
    expect(alive.start()?.disabled).toBe(true)
    expect(alive.host.querySelector<HTMLInputElement>("[type=checkbox]")?.checked).toBe(false)
  } finally {
    vi.useRealTimers()
  }
}

it.each([
  ["lists paid orders without a server, and says yes once, at the figures shown", paidOrdersWait],
  ["says where each dispute stands, and lets nobody go without a yes", disputes],
  ["says whether a workspace could be brought back, and from when", backups],
  ["brings a workspace back only once its name is typed, and says why when it can't", bringingBack],
])("%s", async (_, run) => run())
