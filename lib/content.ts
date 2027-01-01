import { FREE_SEATS, PEOPLE } from "./freePlan";
// Marketing copy - company voice, uneven on purpose.
//
// POSITIONING: governed AI, not all-in-one.
//
// This file used to lead with "12-in-1, replaces Slack/Notion/Asana". That argument loses on its own
// terms. A buyer comparing modules compares each one against a category leader they already use for
// free, and OneCamp does not win nine of those fights — nor does it need to. It wins a fight nobody
// else is having: an AI agent here cannot exceed the live permissions of the person who authorised it,
// and it cannot act at all unless the action was written to a tamper-evident log first.
//
// Every governance claim below was checked against the implementation before it was written here,
// because these are the claims an enterprise buyer will actually test:
//
//   business/MCPServer/authorize.go     the permission ladder, evaluated per call
//   controllers/MCP/governed.go         audit-before-act; a failed write ABORTS the call
//   business/MCPServer/audit.go         what each row records, including refusals
//   migrations/106_audit_hash_chain     the chain that makes edits to history detectable
//   business/Principal/principal.go     deactivated, bot and ghost identities cannot authorise
//   business/AI/aiConfigBusiness.go     local-only mode refuses cloud providers outright
//
// Nothing here describes a roadmap. If a sentence in this file cannot be traced to one of those, it
// should be deleted rather than softened.

export type FeatureIconKey = "ai" | "chat" | "tasks" | "docs" | "board" | "video" | "calendar" | "teams" | "lock" | "table" | "agent" | "automation" | "api" | "shield" | "audit";

/**
 * What a buyer asks of AI at work, answered on the home page beside the
 * drawing: does it keep access I have lost, can I see what it did, can it
 * delete my things. Three, in plain words, each a rule of the server's:
 *
 *   loses access   business/MCPServer/authorize.go, business/AIAgent/agentRunner.go: checked on every call
 *   what it did    business/MCPServer/audit.go and business/AI/aiActivity.go: done and refused, for whom, why
 *   can't delete   no tool of services/AI/aiTools.go deletes, and a connected
 *                  assistant starts with none that does (ToolsForConnection)
 *   an email       gmail_send is ExternalEffect, which waits for a person
 *
 * Not "it asks before it deletes": a delete the trash can take back runs
 * without asking, once its person has given an assistant that tool.
 */
export const governance = {
  points: [
    { title: "It loses access when you do", brief: "Every action is checked first, against what you can do right then." },
    { title: "You can see what it did", brief: "And what it was stopped from doing, why, and who it was working for." },
    { title: "It can't delete unless you let it", brief: "An agent starts with no way to delete, and an email waits for your yes." },
  ],
};

/** How many modules the homepage lists before deferring to the docs.
 *
 * The index answers "does it have X" and a reader scanning fifteen rows of
 * prose stops reading before the price. Ten rows plus a line naming the other
 * five is the same answer in a third of the words, and nothing appears missing
 * because the remaining five are named rather than hidden. */
export const MODULES_ON_HOMEPAGE = 10;

export const features: { icon: FeatureIconKey; title: string; body: string }[] = [
  // What a team does in it first, then what makes it different. Plain words:
  // a body here is read by someone deciding what the app is (3 Oct 2026).
  { icon: "chat", title: "Chat", body: "Channels, threads, direct messages, files and check-ins, updated live." },
  { icon: "docs", title: "Docs", body: "Write together, with everyone's cursor on the page." },
  { icon: "tasks", title: "Tasks", body: "Boards, timelines, workload and goals, beside your conversations." },
  { icon: "video", title: "Video", body: "Calls on your own server, with an AI recap after." },
  { icon: "agent", title: "AI agents", body: "AI teammates that do the work, or ask first." },
  { icon: "ai", title: "Any AI model", body: "Your own API key, or a model on your server." },
  { icon: "audit", title: "Audit trail", body: "A record of everything every agent did or tried." },
  { icon: "lock", title: "Your server", body: "One install command. Nothing is sent to us." },
  { icon: "api", title: "Bring your assistant", body: "Use ChatGPT or Claude inside OneCamp, limited to you." },
  { icon: "shield", title: "Company sign-in", body: "Single sign-on and automatic accounts, with a licence." },
  {
    icon: "table",
    title: "Tables",
    body: "Typed databases with grid, board, calendar and chart views.",
  },
  {
    icon: "automation",
    title: "Automations",
    body: "Plain-English rules that run on your server.",
  },
  {
    icon: "board",
    title: "Whiteboard",
    body: "Infinite canvas with live cursors. Replaces Miro.",
  },
  {
    icon: "calendar",
    title: "Calendar",
    body: "Two-way Google sync. Task due dates included.",
  },
  {
    icon: "teams",
    title: "Teams",
    body: "Roles and projects. The AI sees only what you see.",
  },
];

/**
 * What the installer asks on a first install, in the order it asks
 * (onecamp_install.sh: choose_domain, choose_edition, then the first admin).
 * The steps, the receipt and the free page say it in these words, and the
 * demo's free-licence prompt says the same in its own copy. "It asks one
 * email" was the claim before, which met a visitor with a domain prompt first.
 */
export const installerAsks =
  "a domain (press Enter to start on a free address), the edition (with AI or without) and the first admin's email";

/**
 * What running OneCamp yourself takes, said before anyone pays or claims a key.
 * The floor is the one the managed service checks a machine against (docs:
 * scale-self-hosted); change both together. Docker is not a requirement: the
 * installer adds it when the server has none.
 */
export const selfHostNeeds = [
  "An Ubuntu or Debian server with an Intel or AMD processor (x86-64, not ARM), 4 GB of RAM and 40 GB of disk; the installer adds Docker if it's missing",
  "A public IP address, which rented servers usually come with. No domain needed: it starts on a free address; add yours later",
  "One command to install, as root or with sudo; a bare Debian needs apt install curl first. It serves the web app too, so there is nothing else to deploy",
];

export const steps = [
  // The machine is named here, before anyone pays or claims a key: someone who
  // learns the floor after installing has already lost an evening. 4 GB since
  // virus scanning, the one 2 GB service, became optional by RAM. Since
  // the installer started serving the web app itself (v2.34.0), there is no
  // second deploy to warn about, and saying there is one costs a buyer for
  // nothing. Kept in step with selfHostNeeds below and pinned by
  // installExpectation.test.ts.
  { n: "1", title: "Run one command", body: `SSH into an Intel or AMD server with 4 GB of RAM and run the installer. It asks for ${installerAsks}, then sets up Docker, SSL, the database and your team's web app.` },
  { n: "2", title: "Invite your team", body: "Send email invites. With a licence, connect your company sign-in instead." },
  { n: "3", title: "Give the AI a job", body: "Connect a model, build an agent, and read its audit log." },
];

/**
 * "Why am I charged in rupees?" (plan A12), written once. Every price line's
 * "billed in Indian rupees" links to it (#currency), on the home page and on
 * /pricing. "Within a percent or two" is a general statement about card
 * conversion, kept by the owner (D5, 11 Oct 2026).
 */
export const whyRupees = {
  id: "currency",
  q: "Why am I charged in rupees?",
  a: "OneMana is an Indian company and our payment provider settles in rupees. Your card converts the amount at its own rate, usually within a percent or two of the figure we show, and some cards add a small foreign transaction fee. The rupee amount never changes after you pay.",
} as const;

const CLOUD_LICENCE_LATER = "Cloud plans include a self-host licence so you can switch later.";

/** An answer as it reads while Cloud sells at live prices: the licence that comes with it lasts as long as Cloud is paid. */
export function atLivePrices<T extends { a: string }>(f: T): T {
  return { ...f, a: f.a.replace(CLOUD_LICENCE_LATER, "OneCamp Cloud includes a self-host licence for as long as it is paid.") };
}

export const faqs = [
  {
    q: "Where does the model run?",
    a: "OneCamp ships no model. Connect OpenAI, Anthropic or any compatible endpoint with your key, or run Ollama on your own server (about 8 GB more memory). Local-only mode refuses cloud providers. With one, a setting takes email addresses, phone numbers and card numbers out before anything leaves. Cloud runs one for you.",
  },
  // Personal agents (ChatGPT, Claude, Grok Bot, Meta's Muse) now reach work tools
  // by signing in as the person, with everything the account can open. This is
  // the answer OneCamp gives instead, and each clause is a server rule:
  //   acts as you                 agent-bound token capped by live permissions
  //   can't delete until given it business/MCPServer/publishOps.go ToolsForConnection, agentscope.go
  //   every call it made          business/MCPServer/audit.go
  //   disconnect ends it at once  business/MCPServer/oauth Disconnect
  {
    q: "Can the assistant I already use work in OneCamp?",
    a: "Yes, once an admin allows outside agents. Connect ChatGPT, Claude, Grok Bot or any MCP client by URL and approve it once. It acts as you and never more. It can't delete anything until you give it that tool, you can see its latest calls and an admin all of them, and disconnecting stops it at once.",
  },
  {
    q: "Do you support SSO and SCIM?",
    a: "SAML 2.0, OIDC, and LDAP for sign-in; SCIM 2.0 for provisioning; TOTP with recovery codes for password accounts. Directory-provisioned accounts authenticate at your IdP and cannot be given a local password that routes around it. No enterprise tier unlock.",
  },
  {
    q: "I pay once. What is included?",
    a: `One licence key for ${PEOPLE.licence.toLowerCase()}, no annual renewal. Everything is included: agents, local AI, SSO, LDAP, SCIM and audit export. ${CLOUD_LICENCE_LATER}`,
  },
  {
    q: "What if OneMana shuts down?",
    a: "The code is open source: server AGPL-3.0, web app MIT. Your instance does not phone home. It keeps running on your hardware.",
  },
  whyRupees,
];

export const requirementsIntro =
  "Starting points from real droplets, not lab benchmarks.";

export const requirements = [
  {
    label: "Under ~50 people",
    spec: "8 GB RAM · 4 vCPU",
    note: "What we run OneMana on. Chat, docs, tasks, and CPU AI are fine here.",
  },
  {
    label: "50–200 people",
    spec: "16 GB RAM · 4+ CPU",
    note: "Add headroom if local AI is on all day or video is heavy.",
  },
  {
    label: "200+ people",
    spec: "32 GB RAM and up",
    note: "Treat this as a conversation, not a formula. We'll help you size it.",
  },
];

/**
 * Headline numbers.
 *
 * The lead stat used to be "12-in-1 tools in one install", which argued the case this positioning
 * abandons — and invited the comparison OneCamp loses, module against category leader. "0 agent actions
 * that run unaudited" argues the case it wins, and it is a literal description of the code path: the
 * audit write precedes the action and a failure to write it refuses the call.
 * That holds for an agent's tool calls. Administrative changes are logged
 * best-effort on a detached goroutine, so the copy says which is which rather
 * than claiming the strong guarantee for both.
 */
export const stats = [
  { value: "0", label: "agent actions that run unaudited" },
  { value: "∞", label: "people, no seat tax" },
  { value: "100%", label: "on your infrastructure" },
  { value: "<10 min", label: "to get running" },
];

/** Company story for the “Why we built it” section. */
export const whyBuilt = {
  eyebrow: "Why we built it",
  title: "AI got access before anyone agreed to it",
  subtitle: "Not a paperwork problem. A Tuesday morning problem.",
  story:
    "An assistant gets wired into the wiki, the tickets, and the chat, and within a week it can reach more than most of the people who work there. Nobody decided that. Ask who authorised a particular action and the answer is usually a shrug and a log line with a token id in it. OneCamp starts from the other end. OneMana runs the company on it.",
};

/**
 * Real reviews from actual buyers. Trimmed for length, NEVER reworded: clauses are
 * dropped whole and no word is changed, because a review you have edited is not a
 * review and a buyer who finds the original will know which it was.
 */
export const testimonials = [
  {
    quote:
      "I purchased OneCamp, tried it out, and still use it. The quick video chat works, chat between users works, and it's easy to invite a colleague with an email request. You can easily ask the AI box questions, which is useful. It's truly an all-in-one build. Worth it, with a responsive, friendly developer.",
    author: "herehere4242here",
    role: "Verified buyer · Reddit",
  },
  {
    quote:
      "Something really sweet if you like to self-host for your team. Chat, tasks, docs, and video meetings, all in one workspace you own. One payment, and it replaces four subscriptions.",
    author: "Terry Carson",
    role: "Self-hosting community",
  },
];

/** Trust signals shown alongside real reviews. */
export const socialProof = {
  signals: [
    { label: "Runs in production", detail: "Same app OneMana ships from" },
    { label: "Live demo", detail: "Kick the tires first" },
    { label: "Open source", detail: "Read the code on GitHub (AGPL-3.0)" },
  ],
};

/**
 * Icons for the hero trust strip.
 *
 * A CLOSED UNION, and the trust points below carry a key from it rather than being looked up by their
 * label. They used to be keyed on the label prose against a `Record<string, ReactNode>`, which type-checks
 * against anything: rewording a label silently produced an empty icon box, and tsc, eslint and next build
 * all passed while three of the four icons disappeared. Caught by rendering the page, which is not a
 * dependable way to catch things.
 *
 * With a union, a new trust point cannot be added without either reusing an icon or adding one, because
 * the Record in PremiumVisuals stops compiling.
 */
export type TrustIconKey = "bounded" | "audited" | "server" | "identity";

export const trustPoints: { icon: TrustIconKey; label: string; detail: string }[] = [
  { icon: "bounded", label: "Agents can't exceed you", detail: "Checked live, every call" },
  { icon: "audited", label: "Audited before it acts", detail: "Refusals recorded too" },
  { icon: "server", label: "Data stays yours", detail: "Runs on your server" },
  { icon: "identity", label: "SSO, SCIM, MFA", detail: "No enterprise tier" },
];

/** What only Cloud's price adds to the licence's, said once for both lists. */
export const CLOUD_HAS_LICENCE = "Includes a self-host licence. Switch anytime";

export const cloudBenefits = [
  // "your own subdomain" read as though the customer had to supply one, and the
  // custom-domain move was never mentioned anywhere before purchase even though
  // the portal has supported it for a while. Both are things a buyer weighs.
  "A free address on onemana.dev, or your own domain set up with our help",
  "Your own server. No database shared with anyone",
  "We handle SSL, monitoring, and uptime",
  "AI teammates with a model on your server: no key needed",
  CLOUD_HAS_LICENCE,
  // No time here: how long is the backend's one estimate (setupEstimate.go),
  // which /buy shows beside this list and which depends on a free machine.
  "We set everything up for you",
];

/**
 * Before you pay: the trust a $259 card from an unknown company has to clear,
 * answered with facts a buyer can check rather than quotes we do not have
 * (buyer review, 4 Oct 2026: "the trust gap is the part that still matters").
 *   Run it first     the free plan is the same app (helpers/seatLimit.go)
 *   Read the code    github.com/OneMana-Soft: the server AGPL-3.0, the web app MIT
 *   Nothing to stop  no licence server: a paid build has no cap stamped in
 *   Who you pay      the registered company, Razorpay, GST invoice
 */
export const beforeYouPay = [
  { title: "Run it first", body: `The free plan is the same app for up to ${FREE_SEATS} people. Pay when you outgrow it.` },
  // Two licences, not one: "every line is public under AGPL-3.0" was wrong
  // about the web app, which is MIT (the FAQ above says so). The link is the
  // organisation, where both repositories are.
  { title: "Read the code", body: "The server is public under AGPL-3.0, and the web app under MIT.", href: "https://github.com/OneMana-Soft", link: "See it on GitHub" },
  { title: "Nothing to switch off", body: "No licence server and no phone-home. A paid build has no cap, so it keeps running if we stop." },
  { title: "Who you pay", body: "OneMana Solutions (OPC) Private Limited, Bangalore. Razorpay takes the card; you get a GST invoice.", href: "mailto:support@onemana.dev", link: "Ask first" },
] as const;

export const lifetimeBenefits = [
  `${PEOPLE.licence}, no per-seat fees`,
  "All modules incl. local AI and agents",
  "SSO, LDAP, SCIM and audit export: the company controls",
  "Commercial licence: no AGPL obligations",
  "Runs on your own Intel or AMD server (x86-64)",
  "Free updates within your major version",
];

/**
 * Each plan in three or four lines, for the home page's cards (site.md H9);
 * /pricing shows the full lists. Facts only, each shipped.
 */
export const planHighlights = {
  free: ["Chat, docs, projects, calls and agents", "Your server, one command", "Updates within your major version"],
  lifetime: [`${PEOPLE.licence}, no per-seat fees`, "SSO, LDAP, SCIM and audit export", "Commercial licence, no AGPL duties", "Email support from the person who builds it"],
  cloud: ["Your own server, no shared database", "SSL and monitoring handled, nightly backups on your server", "A model on your server, no key needed"],
} as const;
