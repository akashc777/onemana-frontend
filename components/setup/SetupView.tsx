import { ButtonLink } from "@/components/ui/Button";
import { Tile } from "@/components/ui/graphics/Tile";
import { Arrow, CampCanvas } from "@/components/ui/v3";
import { Celebration } from "@/components/site/Celebration";
import { glyphs } from "@/components/account/AccountParts";
import { asksAddress, CHOOSE, clock, DOING, runningStep, setupPhase, setupSentence, stepLine, stepOf, type SetupAnswer, type SetupRead, type SetupStep } from "@/lib/setup";
import { site } from "@/lib/site";

/** Everything the page can show, as it is told: what asks the store is SetupPage. */
export interface SetupViewProps {
  /** The last answer; null before the first one. */
  read: SetupRead | null;
  /** The last try brought no answer. */
  away?: boolean;
  /** When the last answer came, and the time it is. */
  asked: Date | null;
  now: Date;
  locale?: string;
  /** The address chosen at checkout: only in the tab that paid for this one. */
  address?: string;
  /** It opened while this page watched. */
  opened?: boolean;
}

/** Its rows before the first answer: five numbers, nothing said. */
const NOT_YET: SetupStep[] = Array.from({ length: 5 }, () => ({ name: "", state: "todo" }));

const TITLES = {
  loading: "Your workspace",
  gone: "This page isn't available",
  wait: "Your workspace is being set up",
  open: "Your workspace is ready",
  ended: "This order has ended",
};

/** Where it stands, in the largest words. Nothing is being set up before the payment, nor while the order is held. */
function titleOf(page: SetupAnswer): string {
  const phase = setupPhase(page);
  const run = runningStep(page);
  if (phase === "ended" && page.steps.every((s) => s.state === "done")) return "Your workspace has ended";
  if (phase !== "wait") return TITLES[phase];
  if (asksAddress(page)) return CHOOSE;
  if (page.steps[run]?.state === "held") return "Your order is on hold";
  return run > 0 ? TITLES.wait : run === 0 ? "Waiting for your payment" : TITLES.loading;
}

/** How a step stands when somebody may want to ask us about it. */
const TO_ASK = ["late", "held", "person"];

const MARKS = {
  loading: { hue: "lake", glyph: glyphs.cloud },
  gone: { hue: "sky", glyph: glyphs.key },
  wait: { hue: "lake", glyph: glyphs.cloud },
  open: { hue: "moss", glyph: glyphs.check },
  ended: { hue: "ink", glyph: glyphs.receipt },
} as const;

export function SetupView({ read, away = false, asked, now, locale, address, opened = false }: SetupViewProps) {
  const page = read && read !== "gone" ? read : null;
  const phase = page ? setupPhase(page) : read === "gone" ? "gone" : "loading";
  const waits = phase === "wait";
  const step = page && waits ? stepOf(page) : "";
  const said = page ? setupSentence(page, now, locale) : "";
  const running = page?.steps[runningStep(page)];
  const title = page ? titleOf(page) : TITLES[phase];
  const mark = <Tile hue={MARKS[phase].hue} size="lg">{MARKS[phase].glyph}</Tile>;
  // After its end only what happened: the step it stopped at never did.
  const steps = page ? page.steps.filter((s) => phase !== "ended" || s.state === "done") : NOT_YET;
  const yours = page !== null && asksAddress(page);
  const account = phase === "gone" ? "Sign in" : phase === "open" ? "Go to your account" : yours ? CHOOSE : "";
  const help = page && (phase === "ended" || (waits && TO_ASK.includes(running?.state ?? ""))) && (
    <p className="mt-4 text-small text-muted-foreground">
      Something not right?{" "}
      <a href="mailto:support@onemana.dev" className="link tap-target">Write to support@onemana.dev</a>.
    </p>
  );

  let lead = "Looking up your workspace.";
  if (page) lead = `${step && `${step}. `}${said}`;
  else if (phase === "gone") lead = "The link may be mistyped, or its time is over. If you bought OneCamp Cloud, sign in to see your workspace.";
  else if (away) lead = "We can't look up your workspace just now. This page tries again in a minute.";

  return (
    <section className="container-x min-h-[calc(100dvh-3.5rem)] pb-24 pt-6 sm:pt-10">
      <CampCanvas rings="quiet" className="flex min-h-[176px] flex-col justify-end rounded-[20px] p-6 sm:min-h-[280px] sm:rounded-4xl sm:p-10">
        {opened ? <Celebration>{mark}</Celebration> : mark}
        <h1 className="mt-5 max-w-2xl text-balance text-page text-foreground">{title}</h1>
      </CampCanvas>

      <div className="mt-8 max-w-2xl sm:mt-10">
        <p className="text-body-lg text-foreground">{lead}</p>
        {address && page && (
          <p className="mt-2 text-body text-muted-foreground">
            The address you chose: <span className="inline-block max-w-full break-words font-medium text-foreground">{address}</span>
          </p>
        )}
        {/* Their account is one step away in every state, and the main thing in few. */}
        <div className="mt-6 flex max-sm:flex-col">
          {account ? (
            <ButtonLink href="/account" variant="brand">{account}</ButtonLink>
          ) : (
            <a href="/account" className="go tap-target self-start">
              Go to your account <Arrow />
            </a>
          )}
        </div>
        {phase === "open" && (
          <p className="mt-3 text-small text-muted-foreground">No mail? You can ask for a new link on your account page.</p>
        )}
        {steps.length === 0 && help}
      </div>

      {steps.length > 0 && (page || (phase === "loading" && !away)) && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <div className="rounded-2xl bg-card px-5 py-3 shadow-e1 sm:px-6 sm:py-4">
              <ol aria-label="The steps of your set-up" aria-hidden={!page}>
                {steps.map((s, i) => (
                  <Step key={i} step={s} index={i} last={i === steps.length - 1} line={stepLine(s, i, now, locale)} />
                ))}
              </ol>
            </div>
            {waits && asked && (
              <p className="mt-4 text-small text-muted-foreground">
                {away
                  ? `We couldn't check just now. This is from ${clock(asked, locale)}, and we try again in a minute.`
                  : `Last checked at ${clock(asked, locale)}. This page checks again every 15 seconds.`}
              </p>
            )}
            {help}
          </div>
          {/* It promises a workspace, so not while the order is held; and nothing stands beside an address to choose. */}
          {waits && !yours && running?.state !== "held" && <WhileYouWait />}
        </div>
      )}

      {/* A change of step, its end, or what is asked is said once, politely; the time of the last check is not. */}
      <p aria-live="polite" className="sr-only">
        {page && `${title}. ${step && !yours ? `${step}: ${running?.name}` : said}`}
      </p>
    </section>
  );
}

function Step({ step, index, last, line }: { step: SetupStep; index: number; last: boolean; line: string }) {
  const { state } = step;
  const todo = state === "todo";
  const done = state === "done";
  return (
    <li aria-current={todo || done ? undefined : "step"} className="relative flex min-h-14 gap-4 py-3">
      {/* The thin line from this mark to the next one. */}
      {!last && <span aria-hidden className="pointer-events-none absolute -bottom-3 left-4 top-11 w-px -translate-x-1/2 bg-border" />}
      {todo ? (
        <span aria-hidden className="relative inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-card text-small tabular-nums text-muted-foreground ring-1 ring-inset ring-line-2">
          {index + 1}
        </span>
      ) : (
        <Tile hue={done ? "moss" : DOING[state] ? "sun" : "lake"} size="md" shape="round" className="relative">
          {done ? glyphs.check : glyphs.clock}
        </Tile>
      )}
      <div className="min-w-0 flex-1 pt-1">
        <p className={todo ? "text-body text-muted-foreground" : "text-body font-medium text-foreground"}>
          {done && <span className="sr-only">Done: </span>}
          {step.name}
          {todo && <span className="sr-only">, still to come</span>}
        </p>
        {line && <p className="mt-0.5 text-small text-muted-foreground">{line}</p>}
      </div>
    </li>
  );
}

function WhileYouWait() {
  return (
    <aside className="lg:col-span-5 lg:pt-4" aria-labelledby="while-you-wait">
      <h2 id="while-you-wait" className="text-body font-semibold text-foreground">While you wait</h2>
      <p className="mt-2 text-small text-muted-foreground">
        The live demo is a whole workspace to look round in. Yours will have the same rooms, and be empty.
      </p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row lg:flex-col lg:items-start">
        <ButtonLink href={site.demoStartUrl} external variant="ghost">Open the live demo</ButtonLink>
        <ButtonLink href="/docs/cloud" variant="ghost">How OneCamp Cloud works</ButtonLink>
      </div>
    </aside>
  );
}
