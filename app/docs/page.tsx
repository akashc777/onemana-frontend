import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/pageMetadata";
import { listPublishedDocs, groupDocs } from "@/lib/docs";
import { site } from "@/lib/site";
import { Drawers } from "@/components/site/objects/Drawers";
import { ManualInDrawer, PageTop, type Paint } from "@/components/site/objects/parts";
import { ButtonLink } from "@/components/ui/Button";
import { DocsSearch } from "@/components/docs/DocsSearch";
import { AREAS, areaHue } from "@/lib/areas";
import { docsGroupStyle } from "@/lib/docsGroups";

export const metadata: Metadata = pageMetadata({
  title: "Docs: install, run and use OneCamp",
  description: "Guides to install and run your OneCamp workspace, and to use its chat, calls, projects, tables and AI.",
  path: "/docs",
  shareTitle: `${site.name} Docs`,
  shareDescription: "Install, run and use OneCamp: chat, calls, projects, tables, AI and the admin settings.",
});

export const dynamic = "force-dynamic";

/** Where most readers start: one line, above the drawers. */
const START_HERE = [
  { slug: "installation", title: "Install it" },
  { slug: "scale-self-hosted", title: "Scale it" },
  { slug: "slack-bridge", title: "Move from Slack" },
] as const;

/** A group's paint: its area's (lib/docsGroups), the cable's orange to start with, and the dark plate for running the server. */
function groupPaint(category: string): Paint {
  if (/start/i.test(category)) return "orange";
  const { hue } = docsGroupStyle(category);
  return AREAS.find((a) => areaHue(a) === hue) ?? "plate";
}

export default async function DocsIndexPage() {
  let docs = [] as Awaited<ReturnType<typeof listPublishedDocs>>;
  try {
    docs = await listPublishedDocs({ fresh: true });
  } catch {
    docs = [];
  }
  const groups = groupDocs(docs);

  return (
    <>
      <PageTop title="The manual" lead="Install OneCamp on your server, keep it running, and use what is in it." object={<ManualInDrawer />}>
        {docs.length > 0 && (
          <div id="search">
            <DocsSearch className="mt-7 max-w-[480px]" />
          </div>
        )}
      </PageTop>

      {/* The index IS the navigation: a drawer a group, each holding its
          guides, every one with what it says of itself in the CMS. */}
      <div className="container-x pb-20 pt-10 sm:pt-14">
        {docs.length === 0 ? (
          <div className="max-w-md py-10">
            <h2 className="ob-mid text-[28px] leading-8">The guides could not be loaded</h2>
            <p className="mt-2 text-small text-muted-foreground">
              Try again in a minute. Your licence email has the install command, and support@onemana.dev answers
              anything in the meantime.
            </p>
            <ButtonLink href="/free" variant="ghost" className="mt-5">
              Install free
            </ButtonLink>
          </div>
        ) : (
          <>
            <p className="m-0 mb-6 flex flex-wrap items-center gap-x-6 gap-y-1 text-[18px] leading-7 text-foreground">
              New here?
              {START_HERE.map((c) => (
                <Link key={c.slug} href={`/docs/${c.slug}`} className="au-link tap-target">
                  {c.title}
                </Link>
              ))}
            </p>
            <Drawers
              cols={[4, 3, 2]}
              tall
              first={groups[0]?.category}
              items={groups.map((g) => ({
                key: g.category,
                name: g.category,
                note: `${g.items.length} ${g.items.length === 1 ? "guide" : "guides"}`,
                paint: groupPaint(g.category),
                inside: (
                  <ul className="dr-links">
                    {g.items.map((item) => (
                      <li key={item.slug}>
                        <Link href={`/docs/${item.slug}`}>
                          <b>{item.title}</b>
                          {item.summary}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ),
              }))}
            />
          </>
        )}
      </div>

      <p className="container-x pb-16 text-body text-foreground">
        Need help beyond the docs? Email{" "}
        <a href="mailto:support@onemana.dev" className="au-link">
          support@onemana.dev
        </a>
        .
      </p>
    </>
  );
}
