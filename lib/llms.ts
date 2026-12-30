import { installerAsks, selfHostNeeds } from "@/lib/content";
import type { DocPage } from "@/lib/docs";
import { FREE_SEATS } from "@/lib/freePlan";
import { OPEN_SOURCE_LINKS, REPO_COPY, repoFile, repoUrl } from "@/lib/openSource";
import { planOptions, type PlanPrice } from "@/lib/plans";
import { currencyNote, fmtINR, type Pricing } from "@/lib/pricing";
import { site } from "@/lib/site";

/**
 * /llms.txt: the site for an AI that is asked about OneCamp or asked to build
 * on it, in the form of llmstxt.org (a title, a short summary, then lists of
 * links with a line each).
 *
 * Only what is true of the release people can install today. Nothing is typed
 * twice: the prices come from planOptions, which draws /pricing's table, the
 * needs from the free page's list, and each guide's title and line from the
 * CMS, so a guide that isn't published has no line here.
 */

type Guide = Pick<DocPage, "slug" | "title" | "seo_desc">;

/** The guides for running it, and the ones for building on it, in reading order. */
export const LLMS_GUIDES = {
  run: ["installation", "dns-subdomains", "scale-self-hosted", "service-reference", "build-from-source"],
  build: ["tables-api", "webhooks-for-calls", "remote-agents"],
} as const;

const SERVER = REPO_COPY[0].repo;

/** The server repository's own guides, which have no page on this site. */
const SERVER_GUIDES = [
  { path: "docs/MCPServer.md", title: "MCP server", line: "Connect an MCP client by URL (`/v1/mcp` on the workspace's API host), signing in with OAuth or a token. Lists the scopes and what an agent can't do. In the edition with AI, and off until an admin turns it on." },
  { path: "docs/Webhooks.md", title: "Webhooks", line: "Post into a channel from another system, or be told when something happens in the workspace, with signed requests." },
  { path: "docs/SlashCommandsAndApps.md", title: "Slash commands and apps", line: "Add a command that calls your own service, with no change to OneCamp's code." },
  { path: "sdk/typescript/README.md", title: "TypeScript client", line: "A small client for the API, as source in the server's repository. It isn't on npm." },
];

const link = (title: string, url: string, line: string) => `- [${title}](${url}): ${line}`;
const page = (path: string) => `${site.url}${path}`;

function price(p: PlanPrice): string {
  if (typeof p === "string") return p;
  return `${p.lead ?? ""}${fmtINR(p.inr)}${(p.per ?? "").replace("/mo", " a month")}${p.beforeGst ? " before GST, which is added for buyers in India" : ""}`;
}

export function llmsText(pricing: Pricing, guides: Guide[]): string {
  const guide = (slug: string) =>
    guides.filter((g) => g.slug === slug).map((g) => link(g.title, page(`/docs/${slug}`), g.seo_desc?.trim() || "A guide."));
  const plans = planOptions(pricing).map((o) => link(o.name, page(o.cta.href), `${o.price === o.name ? "" : `${price(o.price)}. `}${o.summary} Company controls (SSO, LDAP, SCIM, audit export): ${o.controls.toLowerCase()}.`));

  return `# ${site.name}

> ${site.name} is a workspace for a team in one app: chat, documents, projects and tasks, tables, boards, calendars and video calls. A team runs it on its own server, or we run it for them. AI agents can work in it, and an agent reaches no more than the person it works for can.

What to know before answering a question about it:

- Every workspace runs on a server of its own, with its own address. There is no shared ${site.name} service and no shared API address.
- It comes in two editions, one with AI and one with no AI at all. The installer asks which.
- No AI model comes with it. An admin connects one with their own key, or runs one on their own server.
- It isn't sold per person, and there is no trial: the live demo and the free plan are how to try it.
- It is made by ${site.company}, in India.

## What it costs

${currencyNote(pricing)} Outside India no tax is added at checkout.

${plans.join("\n")}
${link("Pricing", page("/pricing"), "The plans side by side, and the answers about currency, tax and refunds.")}

## Install it

- Needs: ${selfHostNeeds[0]}. ${selfHostNeeds[1]}.
- A free key covers up to ${FREE_SEATS} people. One click on ${page("/free")} makes one, with nothing to fill in; it can also come by email.
- The command, run as root on the server: \`/bin/bash -c "$(curl -fsSL ${site.backendUrl}/onecamp/download/YOUR-KEY)"\`
- The installer asks for ${installerAsks}.
${LLMS_GUIDES.run.flatMap(guide).join("\n")}

## Build on it

Use the API, webhooks, commands and MCP before changing the source: they keep working through an update, and a changed copy has to be merged with every new release.

- The API: \`https://<the workspace's API host>/v1\`, with \`Authorization: Bearer <token>\`. A person makes the token under Settings, API tokens; it acts as that person, within the scopes it was given. \`GET /v1/openapi.json\` describes every call.
${SERVER_GUIDES.map((g) => link(g.title, repoFile(SERVER, g.path), g.line)).join("\n")}
${LLMS_GUIDES.build.flatMap(guide).join("\n")}

## Source and licence

${REPO_COPY.map((r) => link(`${r.role} (${r.licence})`, repoUrl(r.repo), r.line)).join("\n")}
${link("Commercial licence", OPEN_SOURCE_LINKS.commercialLicence, "What the paid licence gives in place of the AGPL's duties.")}
${link("Contributing", OPEN_SOURCE_LINKS.contributing, "How to propose a change.")}
${link("Reporting a security problem", OPEN_SOURCE_LINKS.security, "Write privately, not in an issue.")}

## Write to us

- Email: support@onemana.dev
${link("Discussions", OPEN_SOURCE_LINKS.discussions, "Questions and ideas, in public.")}
${link("Issues", OPEN_SOURCE_LINKS.issues, "Faults, in public.")}

## Optional

${link("All guides", page("/docs"), "Every guide, by subject.")}
${link("Comparison", page("/compare"), "What other products do better, then what this one does.")}
${link("Security", page("/security"), "Where data is, who can reach it, and what happens when a plan ends.")}
${link("Templates", page("/templates"), "Projects ready to start from.")}
${link("Changelog", page("/changelog"), "What each release changed.")}
${link("Live demo", site.demoStartUrl, "The real product with sample data.")}
${link("Sitemap", page("/sitemap.xml"), "Every page of this site.")}
`;
}
