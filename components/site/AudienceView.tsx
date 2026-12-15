import Link from "next/link";
import { ProductName } from "@/components/site/ProductName";
import { Scene } from "@/components/site/showcase/Scene";
import { AUDIENCE_SCENES, type AudienceSceneKind } from "@/components/site/showcase/audience";
import { ButtonLink } from "@/components/ui/Button";
import { AREA, type Area } from "@/lib/areas";
import { SpotImported } from "@/components/ui/graphics/spots";
import { productHue } from "@/components/site/productHues";
import { Cable, LowBox, Questions } from "@/components/site/objects/parts";
import { Section } from "@/components/ui/Section";
import { Arrow, Dot } from "@/components/ui/v3";
import { site } from "@/lib/site";
import { FREE_SEATS, PEOPLE } from "@/lib/freePlan";
import type { Pricing } from "@/lib/pricing";
import { PlanPrice } from "@/components/site/PlanPrice";
import { MoneyRule } from "@/components/site/MoneyRule";
import { PLAN } from "@/lib/plans";
import type { Audience } from "@/lib/audiences";
import type { CampHue } from "@/lib/campHue";
import { ALTERNATIVES_CHECKED } from "@/lib/alternatives";
import { RecordRows } from "@/components/site/RecordRows";
import { attemptAndRefusal } from "@/lib/recordExcerpt";

/** The audiences' own hues (site.md §9): agencies berry, compliance dusk, India sun. */
/**
 * The area each page is about (design v3.1): a rival's page takes the area
 * of the tool it replaces, an audience's the area it leans on most. The
 * canvas's glow and the band take that area's hue; a page about agents has
 * the agents' indigo glow and a neutral ground (a band is a camp hue), and
 * a page about no one area is neutral throughout. The rival keeps its own
 * square in every comparison (productHues.ts).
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

/**
 * One page for one kind of buyer, or for people leaving one rival (site.md
 * §9): the page's camp canvas with the claim and the product beside it (the
 * app's own phone scene for the subject, components/site/showcase), the
 * points as a specification with a tile in each feature's hue, where the
 * rival is better and how to move (on the rival's own band, in two raised
 * cards), the record on a night card for compliance, the price as two mini
 * plan cards, and questions as accordions. The page hue is the rival's
 * identity colour or the audience's; the canvas's glow takes it.
 */
export function AudienceView({ a, pricing }: { a: Audience; pricing: Pricing }) {
  const area: Area | undefined = a.rival ? RIVAL_AREA[a.rival.name] : AUDIENCE_AREA[a.slug];
  const areaHue = area ? AREA[area].hue : undefined;
  const hue: CampHue | undefined = areaHue && areaHue !== "agent" ? areaHue : undefined;
  const scene = AUDIENCE_SCENES[sceneFor(a)];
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

      {/* The points: the first on the page's own paint, the rest plain and large. */}
      <section className="pt-16 sm:pt-24">
        <div className="container-x au-points">
          {a.points.map((p, i) => (
            <div key={p.title} data-paint={i === 0 ? (area ?? "plate") : undefined} className={i === 0 ? "au-lead ob-paint" : ""}>
              <h2 className={i === 0 ? "ob-big text-[34px] leading-9 sm:text-[46px] sm:leading-[48px]" : "ob-mid text-[25px] leading-[30px]"}>{p.title}</h2>
              <p className={i === 0 ? "m-0 mt-5 text-[19px] leading-[29px]" : "m-0 mt-3 text-body text-muted-foreground"}>{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* AU3: where the rival is better and how to move from it, two raised
          cards on the rival's own band; the spot for a finished import heads
          the moving card, where it used to float alone above both. */}
      {(a.rival || a.move) && (
        <Section band={hue} tone="muted">
          <div className="grid gap-4 grid-cols-1 lg:grid-cols-12 lg:gap-x-6">
            {a.rival && (
              <section aria-labelledby="they-win" className="reveal rounded-2xl bg-card p-6 shadow-e1 lg:col-span-6">
                <h2 id="they-win" className="text-h3 text-foreground">
                  <ProductName name={a.rival.name}>Where {a.rival.name} is better</ProductName>
                </h2>
                <ul className="m-0 mt-5 list-none border-t border-border p-0">
                  {a.rival.theyWin.map((w, i) => (
                    <li key={w} className="flex items-start justify-between gap-3 border-b border-border py-3 text-small text-foreground last:border-0">
                      <span>{w}</span>
                      {i === 0 && <span className="inline-flex h-[22px] shrink-0 items-center rounded-md bg-hover px-2 text-[12px] font-[510] text-muted-foreground shadow-[inset_0_0_0_1px_var(--line-c)]">We lose this one</span>}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-small text-muted-foreground">
                  <span className="font-[510] text-foreground">How it&apos;s billed:</span> {a.rival.billing}{" "}
                  <a href={a.rival.source} target="_blank" rel="noopener noreferrer" className="link">
                    Their pricing
                  </a>
                  , read {ALTERNATIVES_CHECKED}.
                </p>
              </section>
            )}
            {a.move && (
              <section aria-labelledby="move" className="reveal rounded-2xl bg-card p-6 shadow-e1 lg:col-span-6">
                <div className="flex items-start justify-between gap-4">
                  <h2 id="move" className="text-h3 text-foreground">
                    {a.move.title}
                  </h2>
                  <SpotImported size={64} hue={hue} className="-my-3 -mr-1 shrink-0" />
                </div>
                <ol className="m-0 mt-5 list-none space-y-4 border-t border-border p-0 pt-5">
                  {a.move.steps.map((step, i) => (
                    <li key={step} className="grid grid-cols-[28px_1fr] gap-3 text-small text-foreground">
                      <span className="ob-mid text-[22px] leading-8">{i + 1}</span>
                      <span className="pt-1">{step}</span>
                    </li>
                  ))}
                </ol>
                <Link href="/docs/import-from-other-tools" className="go tap-target mt-5">
                  Import guide <Arrow size={14} />
                </Link>
              </section>
            )}
          </div>
        </Section>
      )}

      {/* AU4: the evidence, on the page that sells it, as a compact night card. */}
      {a.slug === "compliance" && (
        <Section>
          <div data-record className="night grid gap-8 rounded-2xl p-6 shadow-e3 sm:p-8 md:grid-cols-12 md:gap-x-8">
            <h2 className="text-h3 text-foreground md:col-span-4 md:pr-6">What the record looks like</h2>
            <div className="min-w-0 md:col-span-8">
              <RecordRows
                tone="night"
                rows={attemptAndRefusal}
                caption={
                  <>
                    Two rows from the live demo. The second carries the first one&apos;s hash.{" "}
                    <Link href="/verify" className="link">
                      Check the file yourself
                    </Link>
                  </>
                }
              />
            </div>
          </div>
        </Section>
      )}

      <Section>
        {/* AU5: the price as two mini plan cards, neutral (a plan is no area, v3.1). */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
          <div className="rounded-xl bg-card p-5 shadow-e1 lg:col-span-5">
            <p className="m-0 flex items-center gap-2 text-body font-[590] text-foreground">
              <Dot hue="ink" />
              {PLAN.licence.name}
            </p>
            {/* The price at 28/32 in the reader's money, the rupee charge
                under it (site.md AU5; components/site/PlanPrice). */}
            <PlanPrice pricing={pricing} inr={pricing.lifetime_inr} cadence="one-time" licence size="mini" why="/pricing#currency" className="mt-3" />
            <p className="mt-2 text-small text-muted-foreground">Everyone on your server, for good.</p>
            <ButtonLink href={PLAN.licence.href} variant="ghost" size="md" className="mt-4">
              {PLAN.licence.cta}
            </ButtonLink>
          </div>
          {pricing.cloud_configured && (
            <div className="rounded-xl bg-card p-5 shadow-e1 lg:col-span-5">
              <p className="m-0 flex items-center gap-2 text-body font-[590] text-foreground">
                <Dot hue="ink" />
                {PLAN.cloud.name}
              </p>
              <PlanPrice pricing={pricing} inr={pricing.cloud_inr} cadence="/mo" size="mini" why="/pricing#currency" className="mt-3" />
              <p className="mt-2 text-small text-muted-foreground">We run it for you, on a machine {PEOPLE.cloud(pricing.cloud_seats)}.</p>
              <ButtonLink href={PLAN.cloud.href} variant="ghost" size="md" className="mt-4">
                {PLAN.cloud.cta}
              </ButtonLink>
            </div>
          )}
          <div className="flex items-end sm:col-span-2 lg:col-span-2 lg:justify-end">
            <Link href="/pricing" className="go tap-target">
              See every plan <Arrow size={14} />
            </Link>
          </div>
        </div>
        <p className="mt-5 text-caption text-muted-foreground">
          {a.priceNote} <MoneyRule />
        </p>

        {/* AU6: questions as accordions, the plus in the page hue. */}
        <div className="mt-28"><Questions title="Questions" items={a.faqs} open={[0]} /></div>

        {a.proof && (
          <p className="mt-10 text-small text-muted-foreground">
            More detail:{" "}
            <a href={a.proof.href} className="link">
              {a.proof.label}
            </a>
          </p>
        )}
      </Section>
    </>
  );
}
