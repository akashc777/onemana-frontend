"use client";

import { useCallback, useEffect, useState } from "react";
import { useConfirm } from "@/components/account/ConfirmSheet";
import { adminApi, type AdminDispute } from "@/lib/adminApi";
import { formatDay } from "@/lib/format";
import { sentence } from "@/lib/workspaceAddress";
import { AsyncState } from "./ui";

// The payments a bank asked back. The bank is answered in Razorpay's Dashboard,
// never here; the one thing done here is to let go of a customer whom
// a dispute holds, and that is asked first.

const STATES: Record<string, { words: string; tone: string }> = {
  question: { words: "The bank asks a question.", tone: "text-amber-700 dark:text-amber-300" },
  open: { words: "The bank has taken the money for now.", tone: "text-amber-700 dark:text-amber-300" },
  won: { words: "Won: the money stays with us", tone: "text-emerald-700 dark:text-emerald-300" },
  lost: { words: "Lost: the bank has sent the money back", tone: "text-rose-700 dark:text-rose-300" },
};

/** Over: nothing is left to answer. A state we don't know is never over. */
const isOver = (d: AdminDispute) => d.state === "won" || d.state === "lost";

/** What the owner has to do about one that isn't over, or that it is done: no answer in time counts as lost. */
function toAnswer(d: AdminDispute): string {
  if (d.state !== "question" && d.state !== "open") return "";
  if (d.answered) return " Answered. The bank decides now; a mail says how it ends.";
  const by = d.answer_by ? new Date(d.answer_by) : null;
  if (!by || Number.isNaN(by.getTime())) return " Answer it if you haven’t yet: the mail names the last day.";
  // The day in India, where the owner and the bank are, whatever the browser's zone is.
  return ` Answer by ${new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(by)}.`;
}

function DisputeRow({ d, onReleased }: { d: AdminDispute; onReleased: (words: string) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState("");
  const [confirm, confirmSheet] = useConfirm();
  const state = STATES[d.state] ?? { words: `The store says “${d.state}”, which this page has no words for yet`, tone: "text-foreground" };

  async function release() {
    const ask = {
      title: `Let ${d.who} go on?`,
      body: `They can order again and get a server, and a workspace that runs goes on. Collecting doesn’t start again by itself: if the subscription is paused, you resume it in Razorpay Dashboard > Subscriptions.${
        isOver(d) ? "" : " The bank goes on deciding about this payment."
      } This can’t be taken back here.`,
      yes: "Let them go on",
      no: "Not now",
    };
    if (!(await confirm(ask))) return;
    setBusy(true);
    setRefused("");
    try {
      await onReleased((await adminApi.releaseDispute(d.id)).words);
    } catch (e) {
      setRefused(e instanceof Error ? e.message : "Could not let go of the customer.");
    }
    setBusy(false);
  }

  return (
    <li className="card space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="min-w-0 break-words text-sm font-semibold text-foreground">{d.who}</span>
        <span className="text-sm tabular-nums text-muted-foreground">
          {d.sum} · asked back on {formatDay(d.day)}
        </span>
      </div>
      <p className={`text-sm font-medium ${state.tone}`}>
        {state.words}
        {toAnswer(d)}
      </p>
      {d.held && (
        <>
          <p className="text-sm text-foreground">This customer is stopped: no new order and no new server until you let them go on.</p>
          <button onClick={() => void release()} disabled={busy} className="btn-ghost min-h-11 px-4 py-2 text-sm disabled:opacity-40 max-sm:w-full sm:min-h-9">
            {busy ? "Letting go…" : "Let this customer go on"}
          </button>
        </>
      )}
      {confirmSheet}
      {refused && (
        <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">
          {sentence(refused)}
        </p>
      )}
    </li>
  );
}

export function DisputesPanel() {
  // undefined: not read yet. null: a store that has no such list.
  const [rows, setRows] = useState<AdminDispute[] | null | undefined>(undefined);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const load = useCallback(async () => {
    try {
      setRows(await adminApi.disputes());
      setError("");
    } catch (e) {
      setError(sentence(e instanceof Error ? e.message : "Could not read the disputes."));
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const released = async (words: string) => {
    setDone(words);
    await load();
  };

  if (rows === null)
    return <p className="py-8 text-center text-sm text-muted-foreground">The store can’t list disputes yet. That comes with its next version.</p>;
  if (!rows) return <AsyncState loading={!error} error={error} onRetry={load} />;
  if (rows.length === 0) return <p className="py-8 text-center text-sm text-muted-foreground">No bank has asked for a payment back.</p>;
  const stopped = rows.filter((d) => d.held).length;
  return (
    <section className="space-y-4">
      <p className="max-w-prose text-sm text-foreground">
        {rows.every(isOver)
          ? `Nothing to answer today: no bank is asking or deciding.${
              stopped === 0 ? "" : stopped === 1 ? " One customer is still stopped, see below." : ` ${stopped} customers are still stopped, see below.`
            }`
          : "If a bank still waits for your answer, give it in Razorpay Dashboard > Disputes, within the days its mail names: no answer in time counts as lost."}
      </p>
      {done && (
        <p role="status" className="max-w-prose rounded-md border border-border p-3 text-sm text-foreground">
          {done}
        </p>
      )}
      {error && <p className="text-sm text-rose-700 dark:text-rose-300">{error}</p>}
      <ul className="space-y-3">
        {rows.map((d) => (
          <DisputeRow key={d.id} d={d} onReleased={released} />
        ))}
      </ul>
    </section>
  );
}
