"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Celebration } from "@/components/site/Celebration";
import { Button } from "@/components/ui/Button";
import { site } from "@/lib/site";
import { trackEvent } from "@/lib/track";
import { freeClaimPayload } from "@/lib/freePlan";
import { installerAsks } from "@/lib/content";
import { Icon } from "@/components/ui/icons";
import { useCopy } from "@/hooks/useCopy";

/**
 * A URL that may wrap only after a slash of its path, never inside a word or
 * its "https://": on a phone the command broke "down" / "load"
 * (design/site-polish/AUDIT.md, P8).
 */
function BreakAtSlashes({ text }: { text: string }) {
  const at = text.indexOf("://");
  const head = at < 0 ? "" : text.slice(0, at + 3);
  const parts = text.slice(head.length).split("/");
  return (
    <>
      {head}
      {parts.map((p, i) => (
        <span key={i}>
          {p}
          {i < parts.length - 1 && (
            <>
              /<wbr />
            </>
          )}
        </span>
      ))}
    </>
  );
}

/**
 * The part of /free that does something: the command with its key, and the
 * same command by email. The rest of the page is drawn on the server
 * (app/free/page.tsx), so this is the only part that ships JavaScript.
 *
 * ON A PHONE HELD IN THE HAND THE MAIL COMES FIRST. Nobody runs an install
 * from there: what it can do is send the command to the computer that will.
 * Both orders are in the page and the style sheet shows one (.fr-hand,
 * .fr-desk in objects.css), so nothing moves once the script is there and the
 * reading order is the one on screen.
 */

const inputCls =
  "ui-field";

type State = { kind: "idle" } | { kind: "sending" } | { kind: "sent"; email: string } | { kind: "error"; msg: string; ours?: boolean };

interface Instant {
  key: string;
  install_command: string;
  seat_limit: number;
}

/** Why nothing came back, in words for the reader. `answered`: our server said no, so its other way in may still be open. */
class Refused extends Error {
  constructor(message: string, readonly answered: boolean) {
    super(message);
  }
}

/** Longer than a slow mail takes; past it the press must not go on saying "Sending…". */
const PATIENCE = 30_000;

/** Posts to the store and gives its answer, or throws a Refused. */
async function ask(path: string, fallback: string, body?: unknown): Promise<unknown> {
  const stop = new AbortController();
  const timer = window.setTimeout(() => stop.abort(), PATIENCE);
  try {
    const res = await fetch(`${site.backendUrl}/onecamp/${path}`, {
      method: "POST",
      signal: stop.signal,
      ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      trackEvent("free-refused");
      throw new Refused(json?.msg || fallback, true);
    }
    return json?.data;
  } catch (e) {
    if (e instanceof Refused) throw e;
    throw new Refused(
      navigator.onLine === false
        ? "You seem to be offline. Check your connection and try again."
        : "We can't reach our server right now. Try again in a minute, or write to us and we'll send it by hand.",
      false,
    );
  } finally {
    window.clearTimeout(timer);
  }
}

const NO_KEY = "We couldn't make your key just now. Try again in a minute, or have it emailed to you.";

/** A free key and its command. The key is tied to no address, so it always installs the free plan. */
async function makeKey(): Promise<Instant> {
  const made = (await ask("free-license/instant", NO_KEY)) as Instant | undefined;
  if (!made?.install_command) throw new Refused(NO_KEY, true);
  trackEvent("free-instant");
  return made;
}

/**
 * The install command, on the face of the page.
 *
 * The command carries a licence key, and a key is minted per press by the
 * backend (customer and order rows included), so it is not minted on page
 * load for every visitor and crawler. The command's shape is on the page from
 * the start, with the key's place shown, and COPYING MAKES THE KEY: the
 * button, the one in the corner, and the reader's own Ctrl+C. The page used
 * to need a press to fill the key in and a second to copy, and a command
 * copied by hand before the first ran with "your-key" in it and failed on
 * the server.
 *
 * `noServer`: the way on for somebody with nothing to run it on.
 */
export function FreeInstall({ noServer }: { noServer: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [instant, setInstant] = useState<Instant | null>(null);
  const [busy, setBusy] = useState(false);
  const underWay = useRef(false);
  const [refused, setRefused] = useState<Refused | null>(null);
  const [copied, copy] = useCopy(2000);
  // The clipboard said no: said for as long as it is so, not for a moment.
  const [missed, setMissed] = useState(false);
  const [mail, setMail] = useState(false);
  // The key types into its place (site.md S11): 18ms a character, never
  // more than 600ms, and all at once for a reader who asked for less motion.
  const [typed, setTyped] = useState(0);
  useEffect(() => {
    if (!instant) return;
    const n = instant.key.length;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTyped(n);
      return;
    }
    const step = Math.max(1, Math.ceil(n / (600 / 18)));
    const t = window.setInterval(() => setTyped((c) => (c + step >= n ? (window.clearInterval(t), n) : c + step)), 18);
    return () => window.clearInterval(t);
  }, [instant]);

  /** Copies the command, making its key first if there is none. */
  const take = async () => {
    if (underWay.current) return;
    if (instant) {
      setMissed((await copy(instant.install_command)) === "failed");
      return;
    }
    underWay.current = true;
    setBusy(true);
    setRefused(null);
    const made = makeKey();
    // The copy starts inside the press; the browser waits for the key.
    const copying = copy(made.then((m) => m.install_command));
    try {
      setInstant(await made);
      setMissed((await copying) === "failed");
    } catch (e) {
      setRefused(e as Refused);
    } finally {
      underWay.current = false;
      setBusy(false);
    }
  };

  /** To the address field, on whichever of the two forms this screen shows. */
  const toMail = () => {
    setMail(true);
    setRefused(null);
    window.setTimeout(() => {
      const fields = root.current?.querySelectorAll<HTMLInputElement>('input[type="email"]') ?? [];
      [...fields].find((f) => f.getClientRects().length > 0)?.focus();
    });
  };

  return (
    <div ref={root} className="in-lift at-120 mt-8 max-w-[760px]">
      <div className="fr-hand mb-4">
        <p className="mb-4 text-body font-medium text-foreground">Send the command to my computer</p>
        <MailForm hand />
        <p className="mt-9 text-body font-medium text-foreground">Or copy it here</p>
      </div>

      {/* The night terminal (site.md S11): the page's anchor, the same in
          both themes, with the key's place ringed in sun until it is filled
          in, and in moss once it is. */}
      <div className="night overflow-hidden rounded-xl shadow-e3">
        <div className="flex h-9 items-center justify-between gap-3 border-b border-border pl-4 pr-1.5">
          <span className="text-caption text-muted-foreground">Run on your server, as root</span>
          <button
            type="button"
            onClick={() => void take()}
            aria-label={instant || busy ? undefined : "Copy the command"}
            aria-disabled={busy}
            // Drawn 28 px tall in the box's header; its hit area reaches
            // 44 px, inside the header's own padding. The inset counts
            // from inside the 1 px border, hence 9 px for 8 around it.
            className="relative inline-flex h-7 items-center gap-1.5 rounded-md bg-white/[0.08] px-2.5 text-caption font-[510] text-foreground transition-colors after:absolute after:-inset-[9px] after:content-[''] hover:bg-white/[0.12]"
          >
            {copied === "copied" ? (
              <span key="done" className="fx-spring inline-flex items-center gap-1.5 text-camp-moss">
                <Icon name="check" size={14} />
                Copied
              </span>
            ) : copied === "failed" ? (
              "Select it"
            ) : busy ? (
              "Making your key…"
            ) : (
              "Copy"
            )}
          </button>
        </div>
        <span aria-live="polite" className="sr-only">
          {copied === "copied" ? "Copied" : ""}
        </span>
        <pre
          onCopy={(e) => {
            // The reader's own copy, with the key's place in it: give the whole command instead.
            if (instant || !window.getSelection()?.toString().includes(PLACE)) return;
            e.preventDefault();
            void take();
          }}
          className="overflow-x-auto whitespace-pre-wrap p-4 font-mono text-[0.875rem] leading-6 text-foreground [overflow-wrap:anywhere]"
        >
          {instant ? (
            <>
              /bin/bash -c &quot;$(curl -fsSL <BreakAtSlashes text={`${site.backendUrl}/onecamp/download/`} />
              <span className="rounded-[4px] px-1 text-camp-moss ring-1 ring-camp-moss/70 [box-decoration-break:clone]">
                {instant.key.slice(0, typed)}
                <span className="sr-only">{instant.key.slice(typed)}</span>
              </span>
              )&quot;
            </>
          ) : (
            <>
              /bin/bash -c &quot;$(curl -fsSL <BreakAtSlashes text={`${site.backendUrl}/onecamp/download/`} />
              {/* The key's place stays whole: it broke across two lines as
                  "your-" and "key", its ring in two halves. */}
              <span className="whitespace-nowrap">
                <span className="inline-block rounded-[4px] border border-dashed border-line-3 px-1 leading-5 text-muted-foreground">{PLACE}</span>)&quot;
              </span>
            </>
          )}
        </pre>
      </div>

      {/* On a phone the corner's Copy does this, and the mail has the page's one filled button. */}
      <div className="fr-desk mt-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button type="button" variant="brand" size="lg" onClick={() => void take()} aria-disabled={busy} className="w-full shrink-0 sm:w-auto sm:min-w-[184px]">
            {busy ? "Making your key…" : copied === "copied" ? "Copied" : "Copy the command"}
          </Button>
          {!instant && <span className="text-small text-muted-foreground">Your free key goes in as you press. No email, no card.</span>}
        </div>
      </div>

      {refused && (
        <Trouble why={refused.message} className="mt-4">
          {refused.answered ? (
            <button type="button" onClick={toMail} className="link tap-target font-medium">
              Email it to me instead
            </button>
          ) : (
            <WriteToUs />
          )}
        </Trouble>
      )}

      {instant && (
        <div role="status" className="mt-4 flex items-start gap-2 text-small text-muted-foreground">
          {!missed && (
            <Celebration>
              <span className="hue-moss inline-flex size-5 items-center justify-center rounded-full bg-hue text-white">
                <Icon name="check" size={12} />
              </span>
            </Celebration>
          )}
          <span>
            {missed && (
              <strong className="font-medium text-foreground">Your browser didn&apos;t let us copy it: press Copy again, or select the command. </strong>
            )}
            Paste it into your server&apos;s terminal. It asks for {installerAsks}, then installs the whole workspace, web app included, for up
            to {instant.seat_limit} people. Your licence key is{" "}
            <code className="rounded-sm bg-muted px-1 py-0.5 font-mono text-caption text-foreground">{instant.key}</code>; keep it to install
            again.
          </span>
        </div>
      )}

      <p className="m-0 mt-5 text-small text-foreground">{noServer}</p>

      <div className="fr-desk mt-3">
        {mail ? (
          <MailForm />
        ) : refused?.answered ? null : (
          <button type="button" onClick={toMail} className="link tap-target text-small font-medium">
            Or email it to me, to install later
          </button>
        )}
      </div>
    </div>
  );
}

/** What stands where the key goes, until there is one. */
const PLACE = "your-key";

/** What went wrong, and the way on from it. */
function Trouble({ why, className = "", children }: { why: string; className?: string; children?: ReactNode }) {
  return (
    <div className={`text-small ${className}`}>
      <p role="alert" className="mb-1.5 text-danger-ink">
        {why}
      </p>
      {children}
    </div>
  );
}

const WriteToUs = () => (
  <a href="mailto:support@onemana.dev" className="link tap-target font-medium">
    support@onemana.dev
  </a>
);

/** The same command and key by email. `hand`: the phone's form, which asks for the address alone. */
function MailForm({ hand = false }: { hand?: boolean }) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state.kind === "sending") return;
    const payload = freeClaimPayload(email, name);
    if (!payload) {
      setState({ kind: "error", msg: "That does not look like an email address." });
      return;
    }
    setState({ kind: "sending" });
    try {
      await ask("free-license", "We couldn't send it just now. Try again in a minute.", payload);
      trackEvent("free-claimed");
      setState({ kind: "sent", email: payload.email });
    } catch (err) {
      setState({ kind: "error", msg: (err as Refused).message, ours: true });
    }
  };

  if (state.kind === "sent") {
    return (
      <div role="status" className="space-y-2">
        <p className="font-medium text-foreground">Check your inbox</p>
        <p className="text-small text-muted-foreground">
          The install command and your key are on their way to <strong className="text-foreground">{state.email}</strong>. Open that email on
          the computer you reach your server from. Nothing after a few minutes? Look in spam, or{" "}
          <button type="button" onClick={() => setState({ kind: "idle" })} className="link font-medium">
            send it again
          </button>
          : the key stays the same.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="max-w-md space-y-4" noValidate>
      <label className="block">
        <span className="mb-1.5 block text-small font-medium text-foreground">Email</span>
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputCls}
          placeholder="you@company.com"
        />
        <span className="mt-1 block text-caption text-muted-foreground">
          The key is sent here, so use one you can open. See our{" "}
          <a href="/privacy-policy" className="underline underline-offset-2">privacy policy</a>.
        </span>
      </label>
      {!hand && (
        <label className="block">
          <span className="mb-1.5 block text-small font-medium text-foreground">Name or team (optional)</span>
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="organization" className={inputCls} placeholder="Your team's name…" />
        </label>
      )}
      {state.kind === "error" && <Trouble why={state.msg}>{state.ours && <WriteToUs />}</Trouble>}
      <Button type="submit" variant={hand ? "brand" : "ghost"} size={hand ? "lg" : "md"} aria-disabled={state.kind === "sending"} className={hand ? "w-full" : ""}>
        {state.kind === "sending" ? "Sending…" : "Email me the command"}
      </Button>
    </form>
  );
}
