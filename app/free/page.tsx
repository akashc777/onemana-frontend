import { Box, KeyInBox, PageTop } from "@/components/site/objects/parts";
import { Drawers } from "@/components/site/objects/Drawers";
import { ButtonLink } from "@/components/ui/Button";
import { SECTION_END } from "@/components/ui/Section";
import { AREA, AREAS } from "@/lib/areas";
import { site } from "@/lib/site";
import { FREE_SEATS, freeIncludes } from "@/lib/freePlan";
import { selfHostNeeds } from "@/lib/content";
import { cloudBuyHref } from "@/lib/paymentTerms";
import { FreeCommand, FreeEmailKey } from "./FreeInstall";

/**
 * The free plan, with the install command on the face of the page.
 *
 * Drawn on the server; the command's key button, the email form and the
 * drawers are the client parts.
 */
export default function FreePage() {
  return (
    <>
      <PageTop title={`Free, for up to ${FREE_SEATS} people`} lead="Chat, docs, projects, calls and AI teammates on your own server. Paste one command into it. No email, no card." object={<KeyInBox />}>
        {/* THE COMMAND, ON THE FACE OF THE PAGE. */}
        <FreeCommand />
      </PageTop>

      {/* What it takes: three things, each plugged into its port. */}
      <section className="container-x pt-16 sm:pt-24">
        <h2 className="ob-big ob-h2">What you need</h2>
        <Box className="mt-8" front="!p-7 sm:!p-11">
          <ul className="st">
            {selfHostNeeds.map((need) => (
              <li key={need}>
                <span aria-hidden="true" className="port-hole block" />
                <span>{need}</span>
              </li>
            ))}
          </ul>
        </Box>
        <p className="m-0 mt-9 text-body text-foreground">
          No server? <a href={cloudBuyHref("monthly")} className="au-link">OneCamp Cloud</a> runs it for you.{" "}
          <a href="/docs/installation" className="au-link">Read the install guide</a>
        </p>
        <FreeEmailKey />
      </section>

      {/* What is in it: all seven drawers, to open. */}
      <section className="container-x pt-20 sm:pt-28">
        <h2 className="ob-big ob-h2 !max-w-none">What the free plan includes</h2>
        <div className="mt-8">
          <Drawers
            tall
            level={3}
            cols={[7, 4, 2]}
            first="chat"
            items={AREAS.map((a) => ({ key: a, name: AREA[a].label, paint: a, inside: <p className="m-0 max-w-[720px] text-[21px] font-[560] leading-[31px] first-letter:uppercase">{AREA[a].covers}.</p> }))}
          />
        </div>
        <ul className="m-0 mt-8 grid list-none gap-x-12 gap-y-3 p-0 text-[18px] leading-7 text-foreground sm:grid-cols-2">
          {freeIncludes.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      {/* Past the limit: the licence's own yellow. */}
      <section className={`container-x pt-20 sm:pt-28 ${SECTION_END}`}>
        <div data-paint="calendar" className="ob-paint rounded-3xl px-6 py-9 sm:px-12 sm:py-12">
          <h2 className="ob-big ob-h2">Past {FREE_SEATS} people?</h2>
          <p className="m-0 mt-5 max-w-[640px] text-[19px] leading-[29px]">
            A licence removes the limit, and the workspace you already run keeps working: re-run the install with the
            key from your purchase email.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
            <a href="/pricing" className="ob-plate-btn !bg-[#16171b] !text-white">See paid plans</a>
            <ButtonLink href={site.demoStartUrl} external variant="ghost" size="xl">
              Try the live demo first
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
