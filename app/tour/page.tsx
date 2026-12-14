import type { Metadata } from "next";
import { HeroProductVideo } from "@/components/site/HeroProductVideo";
import { PageHeader } from "@/components/site/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { pageMetadata } from "@/lib/pageMetadata";
import { site } from "@/lib/site";
import { SECTION_END } from "@/components/ui/Section";

const DESCRIPTION = "OneCamp's 92-second launch film: an AI agent stopped from overstepping, then chat, docs and tasks on your own server.";

export const metadata: Metadata = pageMetadata({
  title: "Launch film",
  description: DESCRIPTION,
  path: "/tour",
  shareTitle: `${site.name} launch film`,
});

/** The launch film, moved off the home page so the home page can be short. */
export default function TourPage() {
  return (
    <>
      <PageHeader title="The launch film" subtitle="An AI agent stopped from overstepping, then the app: chat, docs and tasks, on your server." />
      {/* The film is narrower than the page, but it starts on the page's
          left edge, under the title, like every other figure: centred, it
          began 112 px to the right of the words above it. */}
      <section className={SECTION_END}>
        <div className="container-x">
          <div className="max-w-4xl">
            <HeroProductVideo />
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href={site.demoStartUrl} external variant="brand" size="lg">
                Try the live demo
              </ButtonLink>
              <ButtonLink href="/free" variant="ghost" size="lg">
                Install free
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
