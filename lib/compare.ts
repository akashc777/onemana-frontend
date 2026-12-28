import { FREE_SEATS, PEOPLE } from "@/lib/freePlan";

/**
 * The comparison page's data.
 *
 * WHY A SEPARATE PAGE, AND WHY THIS SHAPE
 * ---------------------------------------
 * "Replaces Slack, Notion, Asana, Zoom" used to sit in the middle of the
 * homepage's "why we built it" section, where it re-opened the all-in-one fight
 * the positioning had already stopped fighting, and invited the one comparison
 * OneCamp loses: module against category leader. The landing plan's answer was
 * to move it to a page of its own, where somebody arrives already asking the
 * comparison question, and where an answer can be long enough to be honest.
 *
 * Honest is the whole design here. A page that says only "we win" is the sound
 * every competitor page makes, and a buyer discounts all of it. So each rival
 * carries a `theyWin` line taken from what they genuinely do better, and the
 * page leads with the concession rather than burying it.
 *
 * EVERY FACT ABOUT SOMEONE ELSE CARRIES A SOURCE AND A DATE. Rival pricing
 * moves, and a stale claim about a competitor is the kind of error that costs
 * more than the sale it was written to win. CLAIMS_CHECKED is when the linked
 * pages were read; `source` is where a reader goes to check it themselves. The
 * claims chosen are structural — how you are billed, whether a thing exists at
 * all — because those age in years, where a price ages in weeks.
 *
 * COUNTS COME FROM THIS LIST. The page once said "five open-source
 * alternatives" above six rivals, one of them closed (Ando), because the number
 * was typed into the copy while the list grew. Every count the page prints is
 * worked out from `rivals` by the helpers at the end of this file.
 */

/**
 * When every rival's `source` was last read: re-read live on 10 October 2026,
 * when Ando's and Plane's rows were corrected to what their pages say.
 */
export const CLAIMS_CHECKED = "October 2026"

export interface Rival {
    /** Product name, as its makers write it. */
    name: string
    /** What it is, in the words its own site would recognise. */
    what: string
    /** How a buyer pays. Structural, not a price that moves. */
    billing: string
    /** The state of governed agents there, stated without adjectives. */
    agents: string
    /** What that product genuinely does better than OneCamp. */
    theyWin: string
    /** Where the billing and agent claims can be checked. */
    source: string
    /** Its code is published under an open-source licence. The page counts these. */
    openSource: boolean
    /** A second page, for a part of the row that `source` does not say. */
    also?: { label: string; href: string }
}

export const rivals: Rival[] = [
    {
        name: "Huly",
        what: "Open-source everything-app: tracker, docs, chat, virtual office. The original project is frozen; development continues in a community fork",
        billing: "Free to self-host (EPL-2.0), from the community-maintained fork",
        agents: "Pricing page lists AI as TBD on every tier",
        theyWin: "Far more users, first-class GitHub issue sync, and no licence gate at all",
        source: "https://huly.io/pricing",
        openSource: true,
        // The pricing page still lists cloud tiers; the repository's README is
        // where "frozen, continued in a fork" is said (read 10 Oct 2026).
        also: { label: "see its README", href: "https://github.com/hcengineering/platform#readme" },
    },
    {
        name: "Nextcloud",
        what: "Sovereignty suite: files, Talk, groupware, Assistant",
        billing: "Per user, per year, from 100 users up",
        agents: "Assistant with local models",
        theyWin: "Years of public-sector deployment, an app ecosystem, and air-gap credibility OneCamp has not earned yet",
        source: "https://nextcloud.com/pricing/",
        openSource: true,
    },
    {
        name: "Mattermost",
        what: "Hardened team chat with an agents framework",
        billing: "Annual seat licences, quoted by sales",
        agents: "Bring your own model and MCP tools; governance framed as deployment control",
        theyWin: "A decade of hardening, FIPS and STIG support, and the deepest security review record in this list",
        source: "https://mattermost.com/pricing/",
        // Open core: the server's source is public, the paid editions are not.
        openSource: true,
    },
    {
        // Block's open workspace (July 2026) is the closest to OneCamp's own
        // claim: agents as members with their own identity. A buyer researching
        // governed agents finds it within minutes, so the page names it first.
        name: "Buzz",
        what: "Block's open-source workspace where people and agents share channels",
        billing: "Free and open source (Apache 2.0); Block's hosted version is free in early beta",
        agents: "Agents join as members with their own keys, permissions and signed actions",
        theyWin: "Free, backed by Block, with agent identities that sign their own work and ready harnesses for Goose, Codex and Claude Code",
        source: "https://block.xyz/inside/introducing-buzz-where-humans-and-agents-work-together",
        openSource: true,
    },
    {
        // Launched 24 Sep 2026 with a $20M seed as "agent-native messaging":
        // the other product built on agents as members, so a buyer comparing
        // governed agents meets it. Read from its own announcement, which says
        // agents are members that decide which channels to join and pick up
        // work untagged. It says nothing of an agent's identity, inbox or
        // permissions (press did), so neither does this row. Hosted, priced
        // per seat, behind a waitlist, with no licence or repository: not
        // open source.
        name: "Ando",
        what: "Team messaging where agents join channels and DMs as members",
        billing: "Per human seat, agents not counted; prices not published, access by waitlist",
        agents: "Agents are members of the workspace: they decide which channels to join and pick up work without being tagged",
        theyWin: "$20M of backing, agents that choose which conversations to join across a workspace, and its own harness next to Claude, Codex and Grok Bot",
        source: "https://www.ando.so/blog/introducing-ando",
        openSource: false,
    },
    {
        // The pricing page lists AI agents and credits under "Cloud only" and
        // mentions no local model; the self-hosted Plane AI in its developer
        // docs is a Commercial Edition feature. So no "local model support".
        name: "Plane",
        what: "Project management, open source and self-hostable",
        billing: "Per user, per month, from $6 a seat",
        agents: "AI agents on monthly credits, which its pricing page marks cloud only; no chat or video to govern",
        theyWin: "A sharper issue tracker than OneCamp's, and native mobile apps",
        source: "https://plane.so/pricing",
        openSource: true,
    },
]

/**
 * The line OneCamp occupies in the same table. Kept in the same shape as a
 * rival, so the page cannot describe itself in terms it does not also apply to
 * everybody else.
 */
export const onecampRow: Omit<Rival, "theyWin" | "source" | "also"> & { theyWin?: never } = {
    name: "OneCamp",
    openSource: true,
    what: "Chat, docs, projects, tables, video, calendar, Gmail and agents in one workspace. Open source (AGPL-3.0)",
    billing: `Free and open source to self-host. A ready-made release, free for up to ${FREE_SEATS} people. One licence for ${PEOPLE.licence.toLowerCase()}, or Cloud by the month`,
    agents: "Only what the person they act for can do at that moment, and every refusal is written down. The same for any MCP agent, local models included, and for AG-UI and A2A agents",
}

/**
 * When the agents' setup paths below were read. Not CLAIMS_CHECKED: the 10
 * October re-read covered the rivals. Of these, the Open WebUI and Claude
 * paths still matched that day; OpenAI's help page refused the fetch, and the
 * Grok Bot announcement does not describe adding an MCP server. Move this
 * date only when all four have been read again.
 */
export const AGENTS_CHECKED = "September 2026"

/**
 * Agents a buyer may already pay for, and how each one works inside OneCamp.
 *
 * NOT RIVALS. These do the work; OneCamp is where they do it next to the team,
 * as a named agent with a sponsor, a reach and a kill switch. So the page says
 * how each one bills and how it connects, both structural facts with a source,
 * and never that one is better or worse.
 *
 * The connection line describes the product as shipped: /v1/mcp answers OAuth
 * sign-in (oneCamp business/OAuthServer), and each vendor's own setup path was
 * read from its documentation on the date in AGENTS_CHECKED.
 */
export interface AgentYouBring {
    name: string
    /** How it is billed. Structural, not a price. */
    billing: string
    /** How it connects to OneCamp, in the vendor's own menu words. */
    connects: string
    source: string
}

export const agentsYouBring: AgentYouBring[] = [
    {
        name: "Your own agent, on a local model",
        billing: "Free and open source, on hardware you already run (Open WebUI or goose with Ollama, for example)",
        connects: "Any MCP client: add the OneCamp address as a remote MCP server and sign in. In Open WebUI, Admin, Integrations, Add Connection, type MCP (Streamable HTTP)",
        source: "https://docs.openwebui.com/features/extensibility/mcp/",
    },
    {
        name: "Claude",
        billing: "Per seat, per month on Team and Enterprise; per person on Pro and Max",
        connects: "Customize, Connectors, Add custom connector: paste your OneCamp address and sign in",
        source: "https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp",
    },
    {
        name: "ChatGPT",
        billing: "Per seat, per month on Business and Enterprise; per person on Plus and Pro",
        connects: "Developer mode, then Apps & Connectors, Create: paste the address and choose OAuth",
        source: "https://help.openai.com/en/articles/12584461-developer-mode-and-mcp-apps-in-chatgpt",
    },
    {
        name: "Grok Bot",
        billing: "With SuperGrok and Cursor plans, with bot usage billed separately",
        connects: "Tell a bot to add a custom MCP server at your OneCamp address, then sign in",
        source: "https://x.ai/news/introducing-grok-bot",
    },
]

/**
 * The question worth asking every product on the page, including us: the one a
 * buyer has before trusting a tool with a team's work. CompareView answers it
 * for OneCamp, the case that is worse for us (Cloud) as plainly as the other.
 *
 *   free up to 25 people         lib/freePlan.ts, oneCamp helpers/seatLimit.go
 *   a licence never runs out     lib/content.ts "no annual renewal"; the server
 *                                holds no key and no end date (oneCamp business/Plan/plan.go)
 *   Cloud's 14 days, then wiped  content/legal/security.md "When you stop paying"
 */
export const killQuestion = "If you stop paying tomorrow, what happens to your work?"

/**
 * What the law now asks a deployer to keep, and what this produces against it.
 *
 * WHY THIS IS ON THE COMPARISON PAGE. The market moved on 2 August 2026, when the
 * EU AI Act's record-keeping obligations came into full application. Until then
 * "our agents are audited" was a preference a buyer could weigh against price.
 * For a deployer of a high-risk system it is now an obligation with a number
 * attached, and the question on this page stopped being a matter of taste.
 *
 * WHAT IT DOES NOT CLAIM, and the distinction is the whole reason it can be
 * written at all: compliance is a property of a deployment and its use case, not
 * of a tool, and no software can confer it. Every row below is a thing this
 * product demonstrably produces, checkable on a running install in about a
 * minute. Whether that satisfies an obligation is for the reader and their
 * counsel, and the page says so.
 */
export const RECORD_KEEPING_SOURCE = "https://artificialintelligenceact.eu/article/12/"
export const RECORD_KEEPING_IN_FORCE = "2 August 2026"

export interface RecordKeepingRow {
    /** What the obligation asks for, in the regulation's own terms. */
    asked: string
    /** What the product produces against it, stated so it can be checked. */
    produced: string
}

export const recordKeeping: RecordKeepingRow[] = [
    {
        asked: "Automatically recorded logs of the system's operation, over its lifetime",
        produced: "Every agent tool call is written to the audit log before it runs. A failed write refuses the call.",
    },
    {
        asked: "Traceability: the inputs, the outputs, and the decision points",
        produced: "Each row carries the agent, the tool, the human principal it acted for, the decision, and the reason for a refusal.",
    },
    {
        asked: "Logs kept under the deployer's own control for at least six months",
        produced: "The log is a table on your server. The retention floor is 190 days and a shorter window is refused, not accepted quietly.",
    },
    {
        asked: "A record an auditor can query and take away",
        produced: "Export as JSON or CSV. Each row is tied to the one before it, so a gap or an edit shows. Anyone holding the file can check it in a browser, without the software that wrote it.",
    },
]

/**
 * The subscriptions a buyer is usually cancelling, kept for the search that
 * brings them here.
 *
 * ONLY TOOLS A TEAM CAN REALLY STOP PAYING FOR. Zoom and Google Calendar came
 * off on 16 October 2026, when the product was checked against both in the
 * code: a team can't drop Zoom while OneCamp has no webinars, no waiting room
 * and no host controls beyond Remove, nor Google Calendar while its events
 * don't repeat and have no RSVP or reminders. Each comes back when those
 * ship.
 */
export const cancels = [
    { tool: "Slack", surface: "Channels, DMs and threads, with an importer for Slack exports and a bridge to Slack channels" },
    { tool: "Notion", surface: "Docs, wikis, and collaborative editing" },
    { tool: "Asana or Trello", surface: "Tasks, boards, and sprints" },
    { tool: "Airtable", surface: "Tables with typed columns, formulas, linked records, rollups and views" },
    { tool: "Miro", surface: "Whiteboards" },
    { tool: "Otter or a per-minute transcriber", surface: "Meeting transcription, on your server" },
]

const NUMBER_WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"]

/** A count as the page's sentences say it: "six", and digits past twelve. */
export function countWord(n: number): string {
    return NUMBER_WORDS[n] ?? String(n)
}

/**
 * "Six alternatives, five of them open source": how many rivals the page
 * compares, and how many of those publish their code, counted from the list.
 */
export function rivalsLine(list: Rival[] = rivals): string {
    const total = countWord(list.length)
    const open = list.filter((r) => r.openSource).length
    const head = total.charAt(0).toUpperCase() + total.slice(1)
    const noun = list.length === 1 ? "alternative" : "alternatives"
    if (open === list.length) return `${head} open-source ${noun}`
    if (open === 0) return `${head} ${noun}`
    return `${head} ${noun}, ${countWord(open)} of them open source`
}

/** The rivals by name, as a sentence would list them: "Huly, Nextcloud … and Plane". */
export function rivalNames(list: Rival[] = rivals): string {
    return new Intl.ListFormat("en-GB", { style: "long", type: "conjunction" }).format(list.map((r) => r.name))
}
