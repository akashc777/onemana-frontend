"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useConfirm } from "@/components/account/ConfirmSheet";
import { adminApi, type CloudWait } from "@/lib/adminApi";
import { CLOUD_COUNTRIES } from "@/lib/cloudPrice";
import { formatDateTime, formatINR, timeAgo } from "@/lib/format";
import { sentence } from "@/lib/workspaceAddress";

// Cloud orders that are paid and have no server yet. The store buys within what
// was paid for; when nothing in stock fits that, a person decides here. The
// button buys nothing: it says yes to the figures shown, and the store buys
// within them at its next pass.

function useWaits() {
  const [waits, setWaits] = useState<CloudWait[]>([]);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try {
      setWaits(await adminApi.cloudWaits());
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read the orders that wait for a server.");
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  return { waits, error, load };
}

/** "up to 100 people" of "s100", for a store that doesn't send the number. */
function peopleOf(w: CloudWait): string {
  if (w.people) return `${w.people.toLocaleString("en-US")} ${w.people === 1 ? "person" : "people"}`;
  return /^s\d+$/.test(w.size) ? `up to ${w.size.slice(1)} people` : w.size;
}

function countryOf(w: CloudWait): string {
  return w.country === "any" ? "any country" : (CLOUD_COUNTRIES.find((c) => c.code === w.country)?.name ?? w.country);
}

function profitOf(p: NonNullable<CloudWait["profit"]>): string {
  return `${p.after_tax_pct.toFixed(1)}%, about ${formatINR(Math.round((p.revenue_paise * p.after_tax_pct) / 10000) * 100)} a month`;
}

function Fact({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{name}</dt>
      <dd className="text-sm tabular-nums text-foreground">{children}</dd>
    </div>
  );
}

function WaitingRow({ w, onChanged }: { w: CloudWait; onChanged: () => Promise<void> }) {
  const m = w.machine;
  const figures = m ? `${formatINR(m.rent_paise)} a month and ${formatINR(m.setup_paise)} setup` : "";
  const [busy, setBusy] = useState(false);
  // The figures last said yes to: they are never offered twice, also when the list can't be read again.
  const [taken, setTaken] = useState("");
  const [refused, setRefused] = useState("");
  const pressed = useRef(false);
  const [confirm, confirmSheet] = useConfirm();
  const accepted = (w.owner_rent_paise !== null && !w.why) || (taken !== "" && taken === figures);

  async function accept() {
    if (!m || pressed.current) return;
    pressed.current = true;
    const ask = {
      title: "Order this server?",
      body: `For ${w.customer_email || `subscription ${w.subscription_id}`}: ${peopleOf(w)}, ${countryOf(w)}. The server: ${m.plan_code} in ${m.region_name}, ${figures}, before GST. They pay ${formatINR(w.month_paise)} a month before GST.${w.profit ? ` Your profit after every cost and tax: ${profitOf(w.profit)}.` : ""} An order can't be taken back.`,
      yes: "Order it",
    };
    if (!(await confirm(ask))) {
      pressed.current = false;
      return;
    }
    setBusy(true);
    setRefused("");
    try {
      await adminApi.acceptCloudWait(w.subscription_id, m.rent_paise, m.setup_paise);
      setTaken(figures);
    } catch (e) {
      setRefused(e instanceof Error ? e.message : "Could not save that.");
    }
    // The button comes back only over the figures as they are now.
    await onChanged();
    pressed.current = false;
    setBusy(false);
  }

  return (
    <li className="card space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="min-w-0 break-words text-sm font-semibold text-foreground">{w.customer_email || `Subscription ${w.subscription_id}`}</span>
        <span className="text-sm text-muted-foreground" title={formatDateTime(w.paid_at)}>
          Paid {timeAgo(w.paid_at)}
        </span>
      </div>
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Fact name="Bought for">
          {peopleOf(w)}, {countryOf(w)}
        </Fact>
        <Fact name="They pay, before GST">{formatINR(w.month_paise)} a month</Fact>
        <Fact name="Cheapest server now">
          {m ? (
            <>
              {figures}, before GST
              <span className="block text-xs text-muted-foreground">
                {m.plan_code} · {m.memory.replace(/^ram-/, "")} · {m.storage} in {m.region_name} ({m.datacenter.toUpperCase()})
              </span>
            </>
          ) : (
            "None in stock that fits"
          )}
        </Fact>
        {w.profit && (
          <Fact name="Your profit after every cost and tax">
            <span className={w.profit.after_tax_pct < 0 ? "text-rose-700 dark:text-rose-300" : undefined}>
              {profitOf(w.profit)}
            </span>
          </Fact>
        )}
      </dl>
      {w.ordered ? (
        <p className="text-sm text-foreground">Ordered. We wait for the supplier to deliver it.</p>
      ) : accepted ? (
        <p className="text-sm text-foreground">Accepted, bought at the next pass.</p>
      ) : !w.why ? (
        <p className="text-sm text-foreground">Bought by itself at the next pass.</p>
      ) : (
        <>
          <p className="text-sm text-amber-700 dark:text-amber-300">Not bought by itself: {w.why}.</p>
          {m && (
            <button onClick={() => void accept()} disabled={busy} className="btn-brand h-auto min-h-11 whitespace-normal px-4 py-2 text-sm disabled:opacity-40 max-sm:w-full sm:min-h-9">
              {busy ? "Saving…" : `Order it at ${figures}`}
            </button>
          )}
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

/** The list, above the machines. A store that sends none draws nothing. */
export function WaitingServers() {
  const { waits, error, load } = useWaits();
  if (error && waits.length === 0) return <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>;
  if (waits.length === 0) return null;
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold text-foreground">Paid, and waiting for a server</h2>
      <ul className="space-y-3">
        {waits.map((w) => (
          <WaitingRow key={w.subscription_id} w={w} onChanged={load} />
        ))}
      </ul>
    </section>
  );
}

/** One line on the admin's first page, while there is such an order. */
export function WaitingServersLine() {
  const { waits } = useWaits();
  if (waits.length === 0) return null;
  const person = waits.filter((w) => !w.ordered && w.why).length;
  return (
    <p className={`rounded-md border p-3 text-sm text-foreground ${person > 0 ? "border-amber-400" : "border-border"}`}>
      {waits.length === 1 ? "1 paid Cloud order waits" : `${waits.length} paid Cloud orders wait`} for a server.
      {person > 0 && (person === 1 ? " 1 isn't bought by itself." : ` ${person} aren't bought by themselves.`)} See Workspaces.
    </p>
  );
}
