import Link from "next/link";
import { Scene } from "@/components/site/showcase/Scene";
import { AUDIENCE_SCENES, type AudienceSceneKind } from "@/components/site/showcase/audience";
import { ButtonLink } from "@/components/ui/Button";
import type { Area } from "@/lib/areas";
import { Cable, LowBox, Questions, type Paint } from "@/components/site/objects/parts";
import { SmallBoxes } from "@/components/site/PlanBoxes";
import { Section } from "@/components/ui/Section";
import { site } from "@/lib/site";
import { FREE_SEATS } from "@/lib/freePlan";
import type { Pricing } from "@/lib/pricing";
import { PLAN } from "@/lib/plans";
import type { Audience, AudiencePoint } from "@/lib/audiences";
import { ALTERNATIVES_CHECKED } from "@/lib/alternatives";
import { RecordRows } from "@/components/site/RecordRows";
import { attemptAndRefusal } from "@/lib/recordExcerpt";

/**
 * The area each page is about: a rival's page takes the paint of the tool it
 * replaces, an audience's the one it leans on most. A page about no one area
 * takes the dark plate.
 */
const RIVAL_AREA: Record<string, Area> = {
  Slack: "chat",
  Notion: "docs",
  Basecamp: "projects",
  ClickUp: "projects",
  Asana: "projects",
  "monday.com": "projects",
  "Toggl Track": "projects",
};
const AUDIENCE_AREA: Record<string, Area> = { agencies: "projects", compliance: "agents" };

/** The surface nearest each page's subject, drawn as the app draws it on a phone. */
function sceneFor(a: Audience): AudienceSceneKind {
  const r = a.rival?.name ?? "";
  if (a.slug === "compliance") return "agents";
  if (/Notion/.test(r)) return "docs";
  if (/Asana|ClickUp|monday|Basecamp|Toggl/.test(r)) return "tasks";
  if (a.slug === "india") return "calendar";
  return "chat";
}

/** What each point is about, as the drawer it is in. */
const POINT_AREA: Record<string, Area> = { chat: "chat", tasks: "projects", board: "projects", calendar: "calendar", docs: "docs", table: "tables", automation: "tables", teams: "calls" };
/** What the app does once an admin turns it on is said as a setting: taking personal data out is off at first. */
const said = (body: string) =>
  body.replace(
    "Personal data is redacted before anything leaves.",
    "A setting takes email addresses, phone numbers and card numbers out before anything goes to a cloud model.",
  );

/** The points the app has a phone screen for, so the screen says it. */
const POINT_SCENE: Record<string, AudienceSceneKind> = { tasks: "tasks", board: "tasks", calendar: "calendar", docs: "docs", chat: "chat", ai: "agents", audit: "agents" };

/** Each point's paint: its own area's, or the next one along when a neighbour on the wall already has it. */
function paints(points: readonly AudiencePoint[], first: Paint): Paint[] {
  const order: Area[] = ["agents", "tables", "calls", "projects", "docs", "chat", "calendar"];
  const out: Paint[] = [first];
  for (const p of points.slice(1)) {
    const own = POINT_AREA[p.icon];
    out.push(own && !out.includes(own) ? own : order.find((a) => !out.includes(a)) ?? "plate");
  }
  return out;
}

/**
 * One page for one kind of buyer, or for people leaving one rival: the claim
 * beside the box with the app's own screen standing in it, the points as a
 * wall of painted tiles (one of them the screen itself), where the rival is
 * better and the packing list for moving, the record on paper for
 * compliance, the three boxes small, and questions.
 */
export function AudienceView({ a, pricing }: { a: Audience; pricing: Pricing }) {
  const area: Area | undefined = a.rival ? RIVAL_AREA[a.rival.name] : AUDIENCE_AREA[a.slug];
  const kind = sceneFor(a);
  const scene = AUDIENCE_SCENES[kind];
  const paint = paints(a.points, area ?? "plate");
  const shown = a.points.findIndex((p, i) => i > 0 && POINT_SCENE[p.icon] && POINT_SCENE[p.icon] !== kind);
  const screen = shown > 0 ? AUDIENCE_SCENES[POINT_SCENE[a.points[shown]!.icon]!] : undefined;
  // The wall: the lead, the tile with the screen beside it, then the rest.
  const wall = [0, ...(shown > 0 ? [shown] : []), ...a.points.map((_, i) => i).filter((i) => i > 0 && i !== shown)];
  return (
    <>
      {/* The box again, with the screen this page is about standing in its slot. */}
      <section className="ob-top">
        <Cable className="ob-run" viewBox="0 0 1280 168" d="M-400 60 C 40 40 120 20 230 46 C 330 70 330 132 270 132 C 210 132 220 62 330 62 C 470 62 520 118 700 112 C 900 106 1000 80 1700 96" />
        <div className="container-x ob-room">
          <div className="ob-words">
            <h1 className="ob-big ob-h1 !text-[clamp(38px,4.6vw,60px)] !leading-none">{a.title}</h1>
            <p className="ob-lead">{a.subtitle}</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
              <ButtonLink href={a.demo ? site.demoUrlTo(a.demo) : site.demoStartUrl} external variant="brand" size="xl">
                Try the live demo
              </ButtonLink>
              <p className="m-0 text-body text-foreground"><Link href="/free" className="tap-target font-[620] underline decoration-2 underline-offset-4">{PLAN.free.cta}</Link>, up to {FREE_SEATS} people</p>
            </div>
          </div>
          <div className="ob-thing au-thing">
            <div data-paint={area ?? "plate"} className="au-slab">
              <div className="au-glass">
                <Scene w={scene.w} h={scene.h} label={scene.label} script={scene.script}>
                  {scene.render()}
                </Scene>
              </div>
            </div>
            <LowBox />
          </div>
        </div>
      </section>

      <section className="pt-16 sm:pt-24">
        <div className="container-x au-wall" data-n={a.points.length}>
          {wall.map((i) => {
            const p = a.points[i]!;
            return (
              <div key={p.title} data-paint={paint[i]} className={`au-tile ob-paint ${i === 0 ? "au-first" : ""} ${i === shown ? "au-seen" : ""}`}>
                <h2 className={i === 0 ? "ob-big" : "ob-mid"}>{p.title}</h2>
                <p>{said(p.body)}</p>
                {i === shown && screen && (
                  <div className="au-glass">
                    <Scene w={screen.w} h={screen.h} label={screen.label}>
                      {screen.render()}
                    </Scene>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Where the rival is better, said large, and the packing list for leaving it. */}
      {(a.rival || a.move) && (
        <section data-paint={area ?? "plate"} className="ob-paint mt-16 sm:mt-24 py-section sm:py-section-lg">
          <div className="container-x au-leave">
            {a.rival && (
              <section aria-labelledby="they-win">
                <h2 id="they-win" className="ob-big ob-h2">Where {a.rival.name} is better</h2>
                <ul className="au-win">
                  {a.rival.theyWin.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
                <p className="m-0 mt-8 max-w-[520px] text-body">
                  <span className="font-[620]">How it&apos;s billed:</span> {a.rival.billing}{" "}
                  <a href={a.rival.source} target="_blank" rel="noopener noreferrer" className="au-link">
                    Their pricing
                  </a>
                  , read {ALTERNATIVES_CHECKED}.
                </p>
              </section>
            )}
            {a.move && (
              <section aria-labelledby="move" className="strip">
                <h2 id="move" className="ob-mid ob-h3">{a.move.title}</h2>
                <ol className="au-pack">
                  {a.move.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
                <p className="m-0 mt-6"><Link href="/docs/import-from-other-tools" className="au-link">Read the import guide</Link></p>
              </section>
            )}
          </div>
        </section>
      )}

      {/* The evidence, on the page that sells it: two rows of a real record, on the paper it prints on. */}
      {a.slug === "compliance" && (
        <section data-paint="plate" className="ob-paint mt-16 sm:mt-24 py-section sm:py-section-lg">
          <div className="container-x">
            <h2 className="ob-big ob-h2">What the record looks like</h2>
            <p className="m-0 mt-5 max-w-[640px] text-[19px] leading-[29px]">
              An auditor gets one file: everything your AI agents did or were stopped from doing, who each was working for, and when.
            </p>
            <div data-record className="strip mt-10 max-w-[860px]">
              <RecordRows
                rows={attemptAndRefusal}
                caption={
                  <>
                    Two rows from the live demo. Each row is tied to the one before it, so a later change shows.{" "}
                    <Link href="/verify" className="au-link">
                      Check a record you were given
                    </Link>
                  </>
                }
              />
            </div>
          </div>
        </section>
      )}

      <SmallBoxes pricing={pricing} note={a.priceNote} />

      <Section>
        <Questions title="Questions" items={a.faqs} />
        {a.proof && (
          <p className="mx-auto mt-10 max-w-[860px] text-body text-foreground">
            More detail:{" "}
            <a href={a.proof.href} className="au-link">
              {a.proof.label}
            </a>
            {a.slug === "compliance" && (
              <>
                {", "}
                <a href="/security" className="au-link">
                  Security
                </a>
              </>
            )}
          </p>
        )}
      </Section>
    </>
  );
}
