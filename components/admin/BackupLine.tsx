"use client";

import { useEffect, useState } from "react";
import { adminApi, type WorkspaceBackups } from "@/lib/adminApi";
import { bringBackLine } from "@/lib/bringBackLine";
import { sentence } from "@/lib/workspaceAddress";

// What the store holds off-site of each workspace. Read once with the page and
// apart from the list: the store looks into its storage for every workspace, so
// it takes longer, and without it the cards stand as they are.

const NONE: WorkspaceBackups = { states: [], off: "", note: "" };

export function useBackups(): WorkspaceBackups {
  const [backups, setBackups] = useState(NONE);
  useEffect(() => {
    adminApi.workspaceBackups().then(setBackups, (e) => setBackups({ ...NONE, off: e instanceof Error ? e.message : "Could not read the backups." }));
  }, []);
  return backups;
}

/** The store's own word on all of them, once above the cards. */
export function BackupsNote({ backups }: { backups: WorkspaceBackups }) {
  const said = [backups.off, backups.note].filter(Boolean).map(sentence).join(" ");
  if (!said) return null;
  return <p className={`max-w-prose text-sm ${backups.off ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground"}`}>{said}</p>;
}

/** One workspace's line. One the store says nothing of draws nothing. */
export function BackupLine({ backups, slug }: { backups: WorkspaceBackups; slug: string }) {
  const state = backups.states.find((b) => b.workspace === slug);
  if (!state) return null;
  const { lead, more, warn } = bringBackLine(state, new Date());
  return (
    <div className="mt-2 max-w-prose text-sm">
      <p className={warn ? "font-medium text-amber-700 dark:text-amber-300" : "text-foreground"}>{lead}</p>
      {/* What is wrong with a copy stands in here, so it isn't the palest text on the card. */}
      {more && <p className={`mt-0.5 text-xs ${warn ? "text-foreground" : "text-muted-foreground"}`}>{more}</p>}
    </div>
  );
}
