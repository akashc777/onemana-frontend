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
  steps: SetupStep[];
  /** One sentence or two; {told}, {next} and {again} are the running step's times. */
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
    return { steps: body.steps, sentence: typeof body.sentence === "string" ? body.sentence : "" };
  } catch {
    return "away";
  }
}

/** The step that runs: neither done nor to come. -1 when all are done. */
export const runningStep = (page: SetupAnswer): number => page.steps.findIndex((s) => s.state !== "done" && s.state !== "todo");

/**
 * Where a wait stands: it runs; the workspace is open; the order ended before
 * it was; or it was open and is no more. The last one has all its steps done
 * too, so only the sentence tells it from an open one, and a sentence we don't
 * know claims nothing.
 */
export function setupPhase(page: SetupAnswer): "wait" | "open" | "ended" | "over" {
  const run = runningStep(page);
  if (run >= 0) return page.steps[run].state === "stopped" ? "ended" : "wait";
  if (!page.steps.every((s) => s.state === "done")) return "wait";
  return page.sentence.startsWith("Your workspace is open") ? "open" : "over";
}

/** The tab's title, so a tab in the back says how far it is. */
export function setupTitle(read: SetupRead | null): string {
  if (read === "gone") return `Page not available · ${site.name}`;
  if (!read) return `Your workspace · ${site.name}`;
  const phase = setupPhase(read);
  if (phase === "open") return `Ready · ${site.name}`;
  if (phase === "ended") return `Order ended · ${site.name}`;
  return `${(phase === "wait" && stepOf(read)) || "Your workspace"} · ${site.name}`;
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

export const clock = (t: Date, locale?: string): string => t.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });

/** "today", "yesterday", "tomorrow", else "Mon 28 Dec". */
function day(t: Date, now: Date): string {
  const at = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const days = Math.round((at(t) - at(now)) / 86400000);
  if (Math.abs(days) <= 1) return ["yesterday", "today", "tomorrow"][days + 1];
  return t.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "");
}

/** After "by": "tomorrow, 15:00". */
const dayTime = (t: Date, now: Date, locale?: string) => `${day(t, now)}, ${clock(t, locale)}`;

/** After "at": "15:00", "15:00 yesterday", "15:00 on Mon 28 Dec". */
function atTime(t: Date, now: Date, locale?: string): string {
  const d = day(t, now);
  return clock(t, locale) + (d === "today" ? "" : /^[a-z]/.test(d) ? ` ${d}` : ` on ${d}`);
}

/** "about 40 minutes", "about 3 hours", "about 2 days". */
function about(minutes: number): string {
  const many = (n: number, one: string) => `about ${n} ${one}${n === 1 ? "" : "s"}`;
  if (minutes < 58) return many(Math.max(5, Math.round(minutes / 5) * 5), "minute");
  if (minutes < 1440) return many(Math.round(minutes / 30) / 2, "hour");
  return many(Math.round(minutes / 1440), "day");
}

/**
 * The store's sentence with its times written in. A part whose time is missing
 * is left out: the reader never sees a brace. When we have promised to write
 * again and the sentence doesn't say when, the page does.
 */
export function setupSentence(page: SetupAnswer, now: Date, locale?: string): string {
  const step = page.steps[runningStep(page)];
  const next = read(step?.next);
  const times: Record<string, string | null> = {
    told: ((t) => t && atTime(t, now, locale))(read(step?.told)),
    again: ((t) => t && atTime(t, now, locale))(read(step?.again)),
    next: next && dayTime(next, now, locale),
  };
  const said = page.sentence
    .replace(/\{(\w+)\}/g, (brace, name: string) => times[name] ?? brace)
    .replace(/[^.]*\{\w*\}[^.]*(\.\s*|$)/g, "")
    .trim();
  const silent = times.next && !page.sentence.includes("{next}");
  return silent ? `${said} We write to you again by ${times.next}.`.trim() : said;
}

/** How a step that runs is doing, when it is more than "it runs". */
const DOING: Record<string, string> = {
  late: "Later than we said.",
  retry: "Being tried again.",
  held: "On hold.",
  yours: "Waiting for you.",
  person: "With our team.",
  stopped: "Ended here.",
};

/** The line under a step's name: when it was done, or since when it runs and by when we expect it. */
export function stepLine(step: SetupStep, index: number, now: Date, locale?: string): string {
  if (step.state === "todo") return "";
  if (step.state === "done") {
    const at = read(step.at);
    if (!at) return "Done";
    const s = dayTime(at, now, locale);
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  const out = DOING[step.state] ? [DOING[step.state]] : [];
  const since = read(step.since);
  if (since && step.state !== "retry") out.push(`Since ${day(since, now) === "today" ? clock(since, locale) : dayTime(since, now, locale)}.`);
  const latest = read(step.latest);
  if (latest && (step.state === "now" || step.state === "retry")) {
    const by = dayTime(latest, now, locale);
    out.push(step.usual_minutes ? `Usually ${about(step.usual_minutes)}. At the latest by ${by}.` : `We expect it by ${by}.`);
    // The first step is a payment nobody has made yet, perhaps: there is
    // nobody to write to.
    if (index > 0) out.push("If it isn't done by then, we write to you.");
  }
  return out.join(" ");
}
