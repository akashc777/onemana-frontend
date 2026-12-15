import { TaxText } from "@/components/site/TaxText";
import Link from "next/link";
import { PageHeader } from "@/components/site/PageHeader";
import { SECTION_END } from "@/components/ui/Section";
import { FREE_SEATS } from "@/lib/freePlan";
import { site } from "@/lib/site";

/** 320px: the photo is drawn at 160 CSS px, so a 2x screen needs 320 (it was 256, soft on a laptop). */
const FOUNDER_AVATAR =
  "https://avatars.githubusercontent.com/u/32003795?s=320&v=4";

/**
 * About: who builds OneCamp, and what that means for somebody deciding
 * whether to run their team on it.
 * A buyer reading it is doing due diligence on a one-person company, so the
 * honest answer to "what if he stops" comes in plain words. Each statement is
 * one the site makes elsewhere (lib/content beforeYouPay).
 */
export function AboutView() {
  return (
    <>
      <PageHeader
        title="One person builds OneCamp, in Bengaluru"
        subtitle="OneMana Solutions is a one-person company. This is what that means if you are deciding whether to run your team on what it makes."
      />

      <div className={`container-x ${SECTION_END}`}>
        <ul aria-label="What one person means for you" className="sm-tiles">
          <li data-paint="chat" className="ob-paint">
            I answer support myself, at{" "}
            <a href="mailto:support@onemana.dev" className="au-link">
              support@onemana.dev
            </a>
            .
          </li>
          <li data-paint="projects" className="ob-paint">
            The code is public on{" "}
            <a href={site.githubOrgUrl} target="_blank" rel="noreferrer" className="au-link">
              GitHub
            </a>
            , so your install does not depend on me. A paid build has no licence server and no phone-home: it keeps
            running if OneMana stops.
          </li>
          <li data-paint="calendar" className="ob-paint">OneMana runs its own work on OneCamp, every day.</li>
          <li data-paint="docs" className="ob-paint">
            You pay {site.company}, the registered company, through Razorpay, and get <TaxText kind="invoice" />.
          </li>
        </ul>

        <section className="sm-read mt-20 sm:mt-28">
          <h2 className="ob-big ob-h2 mb-7">Why it exists</h2>
          <p>
            OneCamp started as a fix for my own tabs: chat in one tool, docs in another, tasks in a third, calls in a
            fourth, and a calendar that agreed with none of them.
          </p>
          <p>
            It became one app that runs on your own server, with AI agents that can only do what the person asking can,
            and a record of everything they try.
          </p>
        </section>

        <section id="contact" aria-label="Who writes the code" className="mt-14 flex max-w-[720px] flex-col gap-6 sm:mt-16 sm:flex-row sm:items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={FOUNDER_AVATAR} alt="Akash Hadagali" width={160} height={160} loading="lazy" className="size-[132px] shrink-0 rounded-3xl object-cover sm:size-[160px]" />
          <div>
            <p className="ob-mid text-[28px] leading-8">Akash Hadagali</p>
            <p className="m-0 mt-2 text-[18px] leading-7 text-foreground">
              Founder of OneMana. Writes the code, ships the releases and reads the support email.
            </p>
            <p className="m-0 mt-3 flex flex-wrap gap-x-6 gap-y-1 text-body text-foreground">
              <a href={site.githubOrgUrl} target="_blank" rel="noreferrer" className="au-link tap-target">
                GitHub
              </a>
              <a href={site.twitter} target="_blank" rel="noreferrer" className="au-link tap-target">
                X (Twitter)
              </a>
              <Link href="/blog" className="au-link tap-target">
                The blog
              </Link>
            </p>
          </div>
        </section>

        {/* The next step, for a reader who got this far. */}
        <p className="sm-read mt-14 sm:mt-16">
          Try it before you decide: the{" "}
          <a href={site.demoStartUrl} target="_blank" rel="noreferrer" className="au-link">
            live demo
          </a>{" "}
          needs no account, and the{" "}
          <Link href="/free" className="au-link">
            free install
          </Link>{" "}
          runs on your own server for up to {FREE_SEATS} people.
        </p>
      </div>
    </>
  );
}
