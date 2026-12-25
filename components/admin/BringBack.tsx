"use client";

import { useState, type FormEvent } from "react";
import { adminApi, type BringBackPlan } from "@/lib/adminApi";
import { terminateConfirmed } from "@/lib/adminGaps";
import { bringBackPlanWords, bringBackRefusal } from "@/lib/bringBackLine";
import { sentence } from "@/lib/workspaceAddress";

// Bringing a workspace back from its off-site copies, on another machine. The
// first press only looks. The second starts it, and waits until the owner has
// typed the workspace's name, and once more while its machine may still run:
// what is written there after the copy is lost.

const BUTTON = "min-h-11 px-4 py-2 text-sm disabled:opacity-40 sm:min-h-9";
const FIELD = "mt-1 block min-h-11 w-full max-w-sm rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground sm:min-h-9";

const reason = (e: unknown) => (e instanceof Error ? bringBackRefusal(e.message).words : "The store did not answer.");

/** What the store last said: what would come back, or in its words why nothing can or that one runs. */
type Known = { plan: BringBackPlan; said?: undefined } | { plan?: undefined; said: { words: string; running: boolean } };

export function BringBack({ id, slug }: { id: string; slug: string }) {
  const [open, setOpen] = useState(false);
  // undefined: not known. null: a store that can't bring a workspace back yet.
  const [known, setKnown] = useState<Known | null | undefined>(undefined);
  const [failed, setFailed] = useState("");
  const [busy, setBusy] = useState<"" | "look" | "start">("");
  const [ran, setRan] = useState(false);
  const [notStarted, setNotStarted] = useState("");
  const [typed, setTyped] = useState("");
  const [again, setAgain] = useState("");
  const [broken, setBroken] = useState(false);

  async function look() {
    setOpen(true);
    setBusy("look");
    setFailed("");
    try {
      const answer = await adminApi.bringBackPlan(id);
      const said = answer && "refused" in answer ? bringBackRefusal(answer.refused) : null;
      if (said?.running) setRan(true);
      setKnown(said ? { said } : answer && "plan" in answer ? answer : null);
    } catch (e) {
      setFailed(reason(e));
    }
    setBusy("");
  }

  // What was typed was for what stood here then; what comes next is read anew.
  function forget() {
    setTyped("");
    setAgain("");
    setBroken(false);
  }

  if (!open) {
    return (
      <button onClick={() => void look()} className="btn-ghost px-3 py-2 text-xs">
        Bring it back…
      </button>
    );
  }

  const plan = known?.plan;
  const words = plan && bringBackPlanWords(plan, new Date());
  // Once one has run here nothing is asked again before Close: a second one
  // would lose what was written since the first.
  const canStart = !ran && plan !== undefined && (plan.old_runs || plan.old_dead);
  const ready = canStart && terminateConfirmed(typed, slug) && (!plan.old_runs || terminateConfirmed(again, slug));

  async function start(e: FormEvent) {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy("start");
    setNotStarted("");
    try {
      const { detail } = await adminApi.startBringBack(id, { slug, replace_running: plan?.old_runs ? slug : "", machine_broken: broken });
      setRan(true);
      setKnown({ said: { words: sentence(detail), running: true } });
    } catch (err) {
      setNotStarted(reason(err));
    }
    forget();
    await look();
  }

  return (
    <form onSubmit={(e) => void start(e)} aria-busy={busy !== ""} className="order-last w-full space-y-3 rounded-md border border-border p-3 text-sm">
      {busy === "look" && known === undefined && <p role="status">Looking at its copies and at its machine. This may take a minute.</p>}
      {failed && (
        <p role="alert">
          {known ? "This stood here before, and could not be read again:" : `Whether ${slug} can be brought back isn’t known just now.`} {failed}
        </p>
      )}
      {known === null && <p role="status">The store can’t bring a workspace back yet.</p>}
      {known?.said && (
        <div role="status" className="space-y-1">
          <p className="font-medium text-foreground">{known.said.running ? `${slug} is being brought back.` : `${slug} can’t be brought back now.`}</p>
          <p>{known.said.words}</p>
          {known.said.running && <p>It goes on by itself, also with this page closed. A mail says how it went.</p>}
        </div>
      )}
      {words && ran && <p role="status">It isn’t being brought back any more. The store’s mail says how it went.</p>}
      {words && !ran && (
        <div className="max-w-prose space-y-1">
          {notStarted && (
            <p role="alert" className="text-rose-700 dark:text-rose-300">
              It was not started. {notStarted}
            </p>
          )}
          <p className="font-medium text-foreground">
            {slug} would come back as of {words.asOf} (India). What was written in it after that is lost.
          </p>
          <p className="text-muted-foreground">
            {words.copies} It gets another machine, and its address goes there by itself. The machine it has now is stopped and kept. People get
            in again before all files are back: copying them back can take a while. Once started, it can’t be stopped here.
          </p>
          <p className={plan?.old_runs ? "font-medium text-amber-700 dark:text-amber-300" : "text-foreground"}>{words.machine}</p>
        </div>
      )}
      {canStart && (
        <>
          <label className="block text-foreground">
            Type <strong>{slug}</strong> to bring it back.
            <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} className={FIELD} />
          </label>
          {plan.old_runs && (
            <>
              <label className="block text-foreground">
                What people still write on the machine it has now is lost too. Type <strong>{slug}</strong> once more.
                <input value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} className={FIELD} />
              </label>
              <label className="flex min-h-11 items-center gap-3 text-foreground sm:min-h-9">
                <input type="checkbox" checked={broken} onChange={(e) => setBroken(e.target.checked)} className="ui-check shrink-0" />
                <span>Tick this if its machine is broken: nobody gets that machine again.</span>
              </label>
            </>
          )}
        </>
      )}
      <div className="flex flex-wrap gap-2">
        {canStart && (
          <button type="submit" disabled={!ready || busy !== ""} className={`btn-brand max-sm:w-full ${BUTTON}`}>
            {busy === "start" ? "Starting…" : `Bring ${slug} back`}
          </button>
        )}
        {known !== null && (
          <button type="button" onClick={() => void look()} disabled={busy !== ""} className={`btn-ghost ${BUTTON}`}>
            {busy === "look" ? "Looking…" : "Look again"}
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            forget();
            setNotStarted("");
            setRan(false);
            setOpen(false);
          }}
          disabled={busy === "start"}
          className={`btn-ghost ${BUTTON}`}
        >
          Close
        </button>
      </div>
    </form>
  );
}
