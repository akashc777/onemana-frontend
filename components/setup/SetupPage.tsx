"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { SetupView } from "@/components/setup/SetupView";
import { usePoll } from "@/hooks/usePoll";
import { readPurchase } from "@/lib/purchaseHandoff";
import { readSetup, setupPhase, setupTitle, type SetupRead } from "@/lib/setup";
import { WORKSPACE_ZONE } from "@/lib/workspaceAddress";

// Every 15 seconds; a store that is away, or asked too often, is given a minute.
const EVERY_MS = 15000;
const AWAY_MS = 60000;

const phaseOf = (read: SetupRead | null) => (read && read !== "gone" ? setupPhase(read) : null);
// What the checkout left in this tab doesn't change while the page shows it.
const noUpdates = () => () => {};
const nothingOnServer = () => null;

/** Follows a workspace being set up: asks while it is in view, and keeps the last answer. */
export function SetupPage({ token }: { token: string }) {
  const [at, setAt] = useState<{ read: SetupRead | null; away: boolean; asked: Date | null; now: Date; opened: boolean }>(() => ({
    read: null, away: false, asked: null, now: new Date(), opened: false,
  }));
  const [seen, setSeen] = useState(true);
  const asking = useRef(false);

  const ask = useCallback(async () => {
    if (asking.current) return;
    asking.current = true;
    const got = await readSetup(token);
    asking.current = false;
    const now = new Date();
    setAt((was) =>
      got === "away"
        ? { ...was, away: true, now }
        : { read: got, away: false, asked: now, now, opened: phaseOf(was.read) === "wait" && phaseOf(got) === "open" },
    );
  }, [token]);

  useEffect(() => {
    void ask();
    const look = () => {
      const visible = document.visibilityState === "visible";
      setSeen(visible);
      if (visible) void ask();
    };
    document.addEventListener("visibilitychange", look);
    return () => document.removeEventListener("visibilitychange", look);
  }, [ask]);

  const waits = at.read === null || phaseOf(at.read) === "wait";
  usePoll(waits && seen, at.away ? AWAY_MS : EVERY_MS, ask);

  useEffect(() => {
    document.title = setupTitle(at.read);
  }, [at.read]);

  // The store never sends an address here. The tab that paid knows the one it
  // chose, and shows it beside this very purchase only.
  const bought = useSyncExternalStore(noUpdates, readPurchase, nothingOnServer);
  const address = bought?.slug && bought.setup === token ? `${bought.slug}.${WORKSPACE_ZONE}` : undefined;

  return <SetupView {...at} address={address} />;
}
