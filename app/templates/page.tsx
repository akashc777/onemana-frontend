import type { Metadata } from "next";
import Link from "next/link";
import { PageTop, PlansInDrawer } from "@/components/site/objects/parts";
import { TemplateTile } from "@/components/site/TemplateTile";
import { AREAS, areaHue } from "@/lib/areas";
import { hueFor } from "@/lib/campHue";
import { ButtonLink } from "@/components/ui/Button";
import { gallerySpans } from "@/components/site/gallery";
import { landingMetadata } from "@/lib/landingMetadata";
import { taskCount, templates, weeksLong } from "@/lib/templates";
import { FREE_SEATS } from "@/lib/freePlan";
import { site } from "@/lib/site";
import { SECTION_END } from "@/components/ui/Section";

const meta = {
  seoTitle: "Free project templates: client project, launch, onboarding and more",
  seoDescription:
    "Project plans you can start from in OneCamp: every task with what done looks like, its priority and its date, counted from the day you start. Free, self-hosted, open source.",
};

export const metadata: Metadata = landingMetadata(meta, "/templates");

/** Each week's share of the plan's tasks, 0 to 1 against the busiest week. */
function weekShares(t: Parameters<typeof taskCount>[0]): number[] {
  const weeks = Math.max(1, weeksLong(t));
  const counts = Array.from({ length: Math.min(weeks, 8) }, () => 0);
  for (const task of t.tasks) for (const d of [task.due_day ?? 0, ...(task.subtasks ?? []).map((x) => x.due_day ?? 0)]) counts[Math.min(counts.length - 1, Math.floor(d / 7))]! += 1;
  const most = Math.max(1, ...counts);
  return counts.map((c) => c / most);
}

export default function TemplatesPage() {
  return (
    <>
      {/* The two ways in sit under the words they answer, 32 px down as on
          every other page; outside the header they were 72 px down. */}
      <PageTop
        small
        object={<PlansInDrawer />}
        title="Start a project with its plan already in it"
        lead={`Each template is a whole plan: the tasks in order, what done looks like for each, and dates that count from the day you start. They're built into OneCamp, free for up to ${FREE_SEATS} people on your own server.`}
      >
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <ButtonLink href={site.demoUrlTo("templates")} external variant="brand" size="xl">
            Try them in the live demo
          </ButtonLink>
          <ButtonLink href="/free" variant="ghost" size="xl">Start free, up to {FREE_SEATS} people</ButtonLink>
        </div>
      </PageTop>
      <section className={`pt-14 ${SECTION_END}`}>
        <div className="container-x">
          {/* Each template in its own paint, as its project has a colour in the app. */}
          <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-12">
            {templates.map((t, i) => (
              <li key={t.id} className={gallerySpans(templates.length)[i]}>
                <Link href={`/templates/${t.id}`} data-paint={AREAS.find((x) => areaHue(x) === hueFor(t.id))} className="ob-paint tp-tile">
                  <TemplateTile id={t.id} />
                  <h2 className="ob-mid mt-5 text-[25px] leading-[29px]">{t.name}</h2>
                  <p className="m-0 mt-2 flex-1 text-balance text-body">{t.description}</p>
                  {/* A bar a week, as tall as that week's share of the plan's tasks; they stand up under the pointer. */}
                  <span aria-hidden="true" className="tp-weeks">
                    {weekShares(t).map((w, i) => (
                      <i key={i} style={{ "--w": 0.22 + 0.78 * w } as React.CSSProperties} />
                    ))}
                  </span>
                  <p className="m-0 mt-3 text-small font-[600] tabular-nums">
                    {taskCount(t)} tasks · {weeksLong(t)} {weeksLong(t) === 1 ? "week" : "weeks"}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-10 max-w-2xl text-small text-muted-foreground">
            Run a project your team repeats? Save it as a template in OneCamp and everyone starts from it next time.{" "}
            <Link href="/docs/project-templates" className="link">
              How templates work
            </Link>
            .
          </p>
        </div>
      </section>
    </>
  );
}
