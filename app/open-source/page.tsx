import type { Metadata } from "next";
import Link from "next/link";
import { Parts } from "@/components/site/home/Parts";
import { Box, BoxApart, PageTop } from "@/components/site/objects/parts";
import { ButtonLink } from "@/components/ui/Button";
import { Icon, NewTabMark } from "@/components/ui/icons";
import { SECTION_END } from "@/components/ui/Section";
import { FREE_SEATS } from "@/lib/freePlan";
import { getOpenSource } from "@/lib/github";
import { landingMetadata } from "@/lib/landingMetadata";
import { OPEN_SOURCE_LINKS as L } from "@/lib/openSource";
import { site } from "@/lib/site";
import "@/components/site/box/box.css";
import "@/components/site/home/home.css";

const meta = {
  seoTitle: "Open source, end to end",
  seoDescription:
    "OneCamp's server is open source under AGPL-3.0, and its web, desktop and Omarchy apps under MIT. Read the code, run it on your own server, and see how to contribute.",
};

export const metadata: Metadata = landingMetadata(meta, "/open-source");

/** A link out to GitHub in a new tab, saying so. */
function Out({ href, children, className = "au-link" }: { href: string; children: string; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={className}>
      {children}
      <NewTabMark />
    </a>
  );
}

/** Three ways to help, each a tile that is the link. */
const HELP = [
  { paint: "calls", title: "Found a bug?", line: "Open an issue with what you did, what you expected and what happened.", link: "Open an issue", href: L.issues },
  { paint: "calendar", title: "Have an idea?", line: "Start a discussion first, so the shape is agreed before anyone writes code.", link: "Discussions", href: L.discussions },
  { paint: "tables", title: "Sending code?", line: "Read the contributing guide first. The server's pull requests come with a contributor licence agreement, because it is also offered under a commercial licence.", link: "CONTRIBUTING.md", href: L.contributing },
] as const;

/**
 * What is open, and how to run it: every repository with its stars and its
 * newest release, read from GitHub (lib/github.ts), on the home page's shelf;
 * the two ways to run it; why the server is AGPL-3.0 and the apps MIT, in
 * plain words; and how to help, security problems included, pointing to the
 * repositories' own CONTRIBUTING.md and SECURITY.md rather than describing a
 * process of its own.
 *
 * The shelf shows no number when GitHub is silent; nothing else on the page
 * depends on the read.
 */
export default async function OpenSourcePage() {
  const facts = await getOpenSource();
  return (
    <>
      <PageTop title="OneCamp is open source" lead="The server, the web app, the desktop app and the Omarchy kit are all on GitHub. Read every line, and change what you need." object={<BoxApart />}>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <ButtonLink href={site.serverGithubUrl} external variant="brand" size="xl">
            <Icon name="github" size={16} />
            Star OneCamp on GitHub
            <span className="sr-only"> (opens in a new tab)</span>
          </ButtonLink>
          <ButtonLink href="/free" variant="ghost" size="xl">
            Install free, up to {FREE_SEATS} people
          </ButtonLink>
        </div>
      </PageTop>

      <section aria-label="The repositories" className="hm container-x pt-10 sm:pt-14">
        <Parts facts={facts} />
      </section>

      <section id="run" className="container-x pt-20 sm:pt-28">
        <h2 className="ob-big ob-h2 !max-w-none">Run it yourself, either way</h2>
        <div className="mt-8 grid items-end gap-8 md:grid-cols-2">
          <Box className="h-full" front="sm:!p-9">
            <h3 className="ob-mid text-[28px] leading-8">From source</h3>
            <p className="m-0 mt-4 text-[17px] leading-[27px] text-foreground">
              Clone the server and build it with the script its README names. It runs for any number of people under AGPL-3.0, and you rebuild it to update.
            </p>
            <p className="m-0 mt-5 text-body text-foreground"><Out href={L.readme}>The steps, in the README</Out></p>
          </Box>
          <Box paint="projects" className="h-full" front="sm:!p-9">
            <h3 className="ob-mid text-[28px] leading-8">The official release</h3>
            <p className="m-0 mt-4 text-[17px] leading-[27px]">
              One command on a server with 4 GB of RAM installs it, and one command updates it. It is free for up to {FREE_SEATS} people; a licence removes the limit and adds company sign-in.
            </p>
            <p className="m-0 mt-5 flex flex-wrap gap-x-6 gap-y-2 text-body">
              <Link href="/free" className="au-link">Install free</Link>
              <Link href="/docs/installation" className="au-link">Install guide</Link>
            </p>
          </Box>
        </div>
      </section>

      <section id="licences" className="container-x pt-24 sm:pt-32">
        <h2 className="ob-big ob-h2 !max-w-none">Why two licences</h2>
        <div className="mt-10 max-w-[860px] text-[19px] leading-[30px] text-foreground">
          <p className="m-0">
            <span className="os-stamp">AGPL-3.0</span> The server. Use it, read it and change it, for any purpose and at any size, for free. If you change it and let people outside your organisation use your version over a network, offer them your changes under the same licence. So nobody can take OneCamp private and sell it back as a closed hosted service. If your company cannot accept those terms, <Out href={L.commercialLicence}>the commercial licence</Out> removes them. <Out href={L.serverLicence}>Read the AGPL-3.0</Out>
          </p>
          <p className="m-0 mt-9">
            <span className="os-stamp">MIT</span> The apps, which only talk to a server you run. Reuse them anywhere, open or closed, as long as the copyright notice stays with them: build your own client, change how it looks, or ship it inside something else. <Out href={L.webLicence}>Read the MIT licence</Out>
          </p>
        </div>
      </section>

      <section id="contribute" className={`container-x pt-24 sm:pt-32 ${SECTION_END}`}>
        <h2 className="ob-big ob-h2 !max-w-none">Help build it</h2>
        <ul className="m-0 mt-8 grid list-none gap-3 p-0 md:grid-cols-3">
          {HELP.map((h) => (
            <li key={h.href}>
              <a href={h.href} target="_blank" rel="noreferrer" data-paint={h.paint} className="ob-paint tp-tile">
                <h3 className="ob-mid text-[28px] leading-8">{h.title}</h3>
                <p className="m-0 mt-3 flex-1 text-body">{h.line}</p>
                <p className="m-0 mt-6 text-body font-[640] underline decoration-[1.5px] underline-offset-4">{h.link}<NewTabMark /></p>
              </a>
            </li>
          ))}
        </ul>
        <p className="m-0 mt-8 max-w-[720px] text-[18px] leading-7 text-foreground">
          Found a security problem? Never in a public issue. <Out href={L.privateReport}>Report it privately</Out>, on GitHub or by email, as <Out href={L.security}>SECURITY.md</Out> describes.
        </p>
      </section>
    </>
  );
}
