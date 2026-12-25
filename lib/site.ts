import { ALTERNATIVE_INDEX } from "@/lib/alternativeIndex";
// Central site configuration. Values that differ per environment come from
// NEXT_PUBLIC_* env vars with sensible production defaults.

/**
 * The places a demo link can name (start_demo), as the demo knows them: its
 * lib/demoDestination.ts in the web app. A value the demo doesn't know still
 * starts the demo, on its home screen.
 */
export const DEMO_PLACES = [
  "drill", "templates", "projects", "workload", "goals", "reports",
  "engineering", "client", "board", "time", "docs",
] as const;
export type DemoPlace = (typeof DEMO_PLACES)[number];

export const site = {
  name: "OneCamp",
  company: "OneMana Solutions (OPC) Private Limited",
  // Leads with governance rather than "one workspace", which described the category and not the reason
  // to choose this one. See the header of lib/content.ts for the argument.
  tagline: "Like Slack, Notion and Zoom in one app. Free for up to 25 people.",
  description:
    "OneCamp is your team's chat, docs, tasks and video calls in one app that runs on your own server, like Slack, Notion and Zoom together. Its AI agents can only do what you are allowed to do, and everything they do is logged. Open source, free for up to 25 people, pay once for more.",
  url: "https://onemana.dev",
  backendUrl:
    process.env.NEXT_PUBLIC_BACKEND_URL?.replace(/\/$/, "") || "https://backend.onemana.dev",
  demoUrl: process.env.NEXT_PUBLIC_DEMO_URL || "https://onecamp.onemana.dev",
  // Where a "try the demo" link should actually point.
  //
  // The demo host answers on demoUrl with a SIGN-IN page, where the demo is the
  // last option under Google, GitHub, email and LDAP. Somebody who just clicked
  // "try the demo" has already answered the question that page asks. This
  // parameter tells the demo host to start the demo instead of asking again;
  // the host ignores it unless its own server reports demo login available, so
  // it does nothing on a customer's install.
  //
  // Derived rather than folded into demoUrl so the canonical address stays clean
  // for display, an operator overriding NEXT_PUBLIC_DEMO_URL cannot drop the
  // parameter by forgetting it, and the click tracker's startsWith(demoUrl)
  // match keeps working.
  get demoStartUrl() {
    return this.demoUrlTo("1");
  },
  /** The demo, signed in and landing where `to` names (the demo app's allow-list). */
  demoUrlTo(to: string): string {
    return `${this.demoUrl}${this.demoUrl.includes("?") ? "&" : "?"}start_demo=${encodeURIComponent(to)}`;
  },
  /**
   * A demo link that names where it is going.
   *
   * `start_demo=1` signs a visitor in and leaves them on the home screen. That
   * is right for a link labelled "live demo" and wrong for one labelled "run
   * the drill", which is what the compare page has: the button named an action
   * and performed a login. The demo reads this value as a destination and lands
   * on the drill, running it once.
   */
  demoDrillUrl(): string {
    return this.demoUrlTo("drill");
  },
  githubUrl: process.env.NEXT_PUBLIC_GITHUB_URL || "https://github.com/OneMana-Soft/OneCamp-fe",
  /** The open-source server (AGPL-3.0). */
  serverGithubUrl: "https://github.com/OneMana-Soft/OneCamp",
  githubRepo: process.env.NEXT_PUBLIC_GITHUB_REPO || "OneMana-Soft/OneCamp-fe",
  /** Every public OneCamp repository, in the order the site shows them. The
   *  star count in the nav adds up these four and links to the organisation,
   *  so the number and the place it sends people agree. An allowlist: the
   *  organisation holds other products too, and their stars are not ours to
   *  show (lib/github.ts). */
  githubOrgUrl: "https://github.com/OneMana-Soft",
  githubRepos: ["OneMana-Soft/OneCamp", "OneMana-Soft/OneCamp-fe", "OneMana-Soft/OneCamp-desktop", "OneMana-Soft/onemana-omarchy"] as const,
  docsPath: "/docs",
  // Rupee fallbacks for anything rendered without the backend. There are no
  // dollar constants: dollars are the rupee price at the day's rate, from
  // /onecamp/pricing (see lib/pricing.ts). Charges are always in INR.
  priceInr: 24999,
  cloudPriceInr: 9999,
  cloudSeats: 30,
  demoVideoId: "FvLeilbRKOo", // the launch film (92 s), recorded in the live demo
  version: "2",
  twitter: "https://twitter.com/akashc777",
};

// Five links and no more. "Live demo" and "Install free" sit at the right of
// the nav on their own (components/site/Nav.tsx); the nav no longer sends a
// cold visitor to checkout, which 46 of 48 September visitors abandoned.
export const navLinks = [
  { label: "Product", href: "/#product" },
  // "Safe AI" (was "Governance", 3 Oct 2026): a first-time visitor knows what
  // safe AI means; "governance" needs explaining.
  { label: "Safe AI", href: "/#governance" },
  { label: "Pricing", href: "/pricing" },
  { label: "Compare", href: "/compare" },
  { label: "Docs", href: "/docs" },
];

export const footerLinks = {
  Product: [
    { label: "Live demo", href: site.demoStartUrl, external: true },
    { label: "Install free", href: "/free" },
    { label: "Pricing", href: "/pricing" },
    // The homepage stopped arguing "replaces Slack, Notion, Asana, Zoom" on
    // purpose. /compare is where that argument moved.
    { label: "Compare", href: "/compare" },
    { label: "Launch film", href: "/tour" },
    { label: "Project templates", href: "/templates" },
    { label: "Docs", href: "/docs" },
    { label: "What's new", href: "/changelog" },
    { label: "Blog", href: "/blog" },
    // What is open and how to run it, then the code itself: the four
    // repositories live in the organisation.
    { label: "Open source", href: "/open-source" },
    { label: "GitHub", href: site.githubOrgUrl, external: true },
  ],
  "Made for": [
    { label: "Agencies", href: "/for/agencies" },
    { label: "Regulated teams", href: "/for/compliance" },
    { label: "Teams in India", href: "/for/india" },
  ],
  // One link per "alternative to" page, from the pages' own data.
  "Switch from": ALTERNATIVE_INDEX.map((a) => ({ label: a.label, href: `/alternatives/${a.slug}` })),
  // Who sells it, and the policies a buyer reads before paying. One group:
  // six footer columns was a link farm (design/audit/storefront.md).
  Company: [
    { label: "About", href: "/about" },
    { label: "Your account", href: "/account" },
    { label: "Terms of service", href: "/terms-of-service" },
    { label: "Privacy policy", href: "/privacy-policy" },
    { label: "Security", href: "/security" },
    { label: "Refund policy", href: "/refund-policy" },
    { label: "Account ownership policy", href: "/account-ownership-policy" },
    { label: "Tax and invoices", href: "/taxes-on-services" },
  ],
};
