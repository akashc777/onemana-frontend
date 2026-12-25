import { site } from "@/lib/site";

/**
 * The page on which a customer follows their workspace being set up: what the
 * store answers for a link's token, and the page's words for it.
 *
 * THE TOKEN IS A KEY: whoever has it can open the page. So it goes to the store
 * and nowhere else: not into the visitor statistics (lib/track), not into a
 * referrer, not into a log line, and an error is never printed here.
 */

const TOKEN = /^[a-z2-7]{32}$/;

/** Whether a text can be a token at all; what can't is never asked for. */
export const isSetupToken = (v: unknown): v is string => typeof v === "string" && TOKEN.test(v);

/** The page behind a token the store gave us, or null when it gave none. */
export const setupHref = (token: unknown): string | null => (isSetupToken(token) ? `/setup/${token}` : null);

export interface SetupStep {
  name: string;
  /** done, todo, or how the one that runs is doing; an unknown one runs. */
  state: string;
  /** When it was done, and when it began. */
  at?: string;
  since?: string;
  /** From when the store writes by itself if it isn't done. */
  latest?: string;
  usual_minutes?: number;
  told?: string;
  next?: string;
  again?: string;
}

export interface SetupAnswer {
  /** waiting, open or ended. Only this says which; the sentence is never read for it. */
  state: string;
  /** Always five, in the order they are drawn in, whatever their times are. */
  steps: SetupStep[];
  /** Shown word for word; {latest}, {told}, {next} and {again} are the running step's times. */
  sentence: string;
}

/** "gone" is any link that opens nothing; "away" is no answer this time. */
export type SetupRead = SetupAnswer | "gone";

export async function readSetup(token: string): Promise<SetupRead | "away"> {
  if (!isSetupToken(token)) return "gone";
  try {
    const res = await fetch(`${site.backendUrl}/onecamp/setup/${token}`, {
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(12000),
    });
    if (res.status === 404) return "gone";
    const body = res.ok ? ((await res.json()) as Partial<SetupAnswer> | null) : null;
    if (!Array.isArray(body?.steps) || body.steps.length === 0) return "away";
    return { state: String(body.state), steps: body.steps, sentence: typeof body.sentence === "string" ? body.sentence : "" };
  } catch {
    return "away";
  }
}

/** The step that runs: neither done nor to come. -1 when all are done. */
export const runningStep = (page: SetupAnswer): number => page.steps.findIndex((s) => s.state !== "done" && s.state !== "todo");

/** Where it stands. An answer that says nothing we know is waited on, and never called open. */
export const setupPhase = ({ state }: SetupAnswer): "wait" | "open" | "ended" => (state === "open" || state === "ended" ? state : "wait");

/** The one state in which the set-up waits for its reader, and what it asks of them. */
export const asksAddress = (page: SetupAnswer): boolean => setupPhase(page) === "wait" && page.steps[runningStep(page)]?.state === "yours";
export const CHOOSE = "Choose your address";

/** The tab's title, so a tab in the back says how far it is, or what is asked. */
export function setupTitle(read: SetupRead | null): string {
  if (read === "gone") return `Page not available · ${site.name}`;
  const says = read && { wait: asksAddress(read) ? CHOOSE : stepOf(read), open: "Ready", ended: "Ended" }[setupPhase(read)];
  return `${says || "Your workspace"} · ${site.name}`;
}

/** "Step 3 of 5", or nothing when none runs. */
export function stepOf(page: SetupAnswer): string {
  const run = runningStep(page);
  return run < 0 ? "" : `Step ${run + 1} of ${page.steps.length}`;
}

// ---- Times, as a person says them, in the reader's own zone ----

const read = (iso: string | undefined): Date | null => {
  const t = iso ? new Date(iso) : null;
  return t && !Number.isNaN(t.getTime()) ? t : null;
};

/** Its "pm" never stands alone on the next line. */
export const clock = (t: Date, locale?: string): string =>
  t.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" }).replace(/\s/g, "\u00a0");

/** "today", "yesterday", "tomorrow", else "Mon 28 Dec". */
function day(t: Date, now: Date): string {
  const at = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const days = Math.round((at(t) - at(now)) / 86400000);
  if (Math.abs(days) <= 1) return ["yesterday", "today", "tomorrow"][days + 1];
  return t.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "");
}

/** After "at", "by" and "since": "15:00 today", "15:00 tomorrow", "15:00 on Mon 28 Dec". */
function when(t: Date, now: Date, locale?: string): string {
  const d = day(t, now);
  return `${clock(t, locale)} ${/^[a-z]/.test(d) ? d : `on ${d}`}`;
}

/** "about 40 minutes", "about 3 hours", "about 2 days". */
function about(minutes: number): string {
  const many = (n: number, one: string) => `about ${n} ${one}${n === 1 ? "" : "s"}`;
  if (minutes < 58) return many(Math.max(5, Math.round(minutes / 5) * 5), "minute");
  if (minutes < 1440) return many(Math.round(minutes / 30) / 2, "hour");
  return many(Math.round(minutes / 1440), "day");
}

/**
 * The store's sentence, word for word, with the running step's times written
 * in. A part whose time is missing is left out: the reader never sees a brace.
 */
export function setupSentence(page: SetupAnswer, now: Date, locale?: string): string {
  const { latest, told, next, again }: Partial<SetupStep> = page.steps[runningStep(page)] ?? {};
  const times: Record<string, string | undefined> = { latest, told, next, again };
  return page.sentence
    .replace(/\{(\w+)\}/g, (brace, name: string) => {
      const t = read(times[name]);
      return t ? when(t, now, locale) : brace;
    })
    .replace(/[^.]*\{\w*\}[^.]*(\.\s*|$)/g, "")
    .trim();
}

/** How the step that runs is doing, when it is more than "it runs". */
export const DOING: Record<string, string> = {
  waiting: "Waiting for a server.",
  late: "Later than we said.",
  retry: "Being tried again.",
  held: "On hold.",
  yours: "Waiting for you.",
  person: "With our team.",
};

/** The line under a step's name: when it was done, or since when it runs and when we write if it isn't done. */
export function stepLine(step: SetupStep, index: number, now: Date, locale?: string): string {
  if (step.state === "todo") return "";
  if (step.state === "done") {
    const at = read(step.at);
    if (!at) return "Done";
    const d = day(at, now);
    return `${d.charAt(0).toUpperCase()}${d.slice(1)}, ${clock(at, locale)}`;
  }
  const since = read(step.since);
  const latest = read(step.latest);
  return [
    since && `Since ${when(since, now, locale)}.`,
    DOING[step.state],
    step.usual_minutes && `Usually ${about(step.usual_minutes)}.`,
    // The first step is a payment nobody has made yet, perhaps: there is
    // nobody to write to.
    index > 0 && latest && latest > now && `If it isn't done by ${when(latest, now, locale)}, we write to you.`,
  ].filter(Boolean).join(" ");
}
