"use client";

import { useEffect, useState } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { PortalAuthError, portalApi, type NewLinkAnswer, type PortalInstance } from "@/lib/portalApi";

/** Said when the request was lost on the way, or something other than the store answered it. */
const UNREACHED = "We couldn't reach the store. Check your connection and try again.";

/** Answers after which a first link is of no use, so the button goes until the page is read again. */
const OVER = ["signed_in", "not_running"];

const wait = (seconds: number) => (seconds > 60 ? `${Math.ceil(seconds / 60)} minutes` : "1 minute");

/**
 * The way in for somebody who has not signed in to their new workspace: the
 * first link is mailed once and runs out, and the workspace's own sign-in page
 * is of no help to somebody who has no password yet. It stands under Open
 * workspace, where they look for the way in, and is quiet beside it.
 *
 * The page can't tell whether anybody has signed in; the store asks the
 * workspace itself, which can take up to a minute. More than one person in it
 * means somebody has, so nothing is drawn then.
 */
export function NewLink({ inst, onSignedOut }: { inst: PortalInstance; onSignedOut: () => void }) {
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<NewLinkAnswer | null>(null);
  const [resting, setResting] = useState(false);

  // The store takes one request in a few minutes and says how long the wait
  // is; the button waits as long, counted from the answer.
  const take = (a: NewLinkAnswer) => {
    setAnswer(a);
    setResting(a.restFor > 0);
  };
  useEffect(() => {
    if (!answer?.restFor) return;
    const t = window.setTimeout(() => setResting(false), answer.restFor * 1000);
    return () => window.clearTimeout(t);
  }, [answer]);

  if (inst.state !== "live" || (inst.seats_used ?? 0) > 1) return null;

  const over = OVER.includes(answer?.code ?? "");
  const refused = answer && !answer.sent && !over;

  const ask = async () => {
    setBusy(true);
    try {
      take(await portalApi.newLink(inst.id));
    } catch (e) {
      if (e instanceof PortalAuthError) onSignedOut();
      else take({ sent: false, msg: UNREACHED, restFor: 0 });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-new-link="" className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <div className="min-w-0 max-w-prose space-y-1 text-small text-muted-foreground sm:pt-1.5">
        {refused ? (
          <p role="alert" className={answer.code === "too_soon" ? "text-foreground" : "text-danger-ink"}>
            {answer.msg}
          </p>
        ) : (
          <p role="status" className={answer ? "text-foreground" : ""}>
            {answer?.msg ?? "Not signed in yet, or has your link run out?"}
          </p>
        )}
        {answer?.sent && (
          <>
            <p>
              Nothing there after a few minutes? Look in your spam folder.
              {resting && ` You can ask for another in ${wait(answer.restFor)}.`}
            </p>
            <p>Your earlier link works until it runs out. Once you choose a password, the others stop working.</p>
          </>
        )}
      </div>
      {!over && (
        <button
          type="button"
          onClick={() => void ask()}
          disabled={busy || resting}
          aria-busy={busy || undefined}
          className={buttonClasses("ghost", "sm", `shrink-0 whitespace-nowrap max-md:min-h-11 max-sm:w-full ${busy ? "disabled:opacity-100" : ""}`)}
        >
          {busy ? "Sending your link…" : answer?.sent && !resting ? "Send another link" : "Send me a new link"}
        </button>
      )}
    </div>
  );
}
