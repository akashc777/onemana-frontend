import type { BringBackPlan, WorkspaceBackup } from "@/lib/adminApi";
import { sentence } from "@/lib/workspaceAddress";

// Whether a workspace could be brought back from its off-site copies, and from
// when. The database and the files are copied apart, so the older copy leads:
// what is newer than that is only half there. Pure, so each state is tested.

/** A backup's name is its time, in UTC: 20261225T214000Z. */
function stampTime(stamp: string): Date | null {
  const m = /^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/.exec(stamp);
  return m ? new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z`) : null;
}

const dayIn = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);

/** "today, 03:10", by the owner's clock whatever the browser's is. */
function said(d: Date, now: Date): string {
  const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(d);
  const day =
    dayIn(d) === dayIn(now)
      ? "today"
      : dayIn(d) === dayIn(new Date(now.getTime() - 86_400_000))
        ? "yesterday"
        : new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(d);
  return `${day}, ${time}`;
}

function size(bytes: number): string {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(1)} GB`;
  return bytes >= 1e6 ? `${Math.round(bytes / 1e6)} MB` : `${Math.ceil(bytes / 1e3)} KB`;
}

const count = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "file" : "files"}`;

/** lead is the answer, more where it comes from. warn: a person should look. */
export function bringBackLine(b: WorkspaceBackup, now: Date): { lead: string; more: string; warn: boolean } {
  const db = stampTime(b.newest);
  const f = b.files;
  const files = f?.as_of ? new Date(f.as_of) : null;
  const late = [
    ...(db && b.late ? ["The copy of its database is late: a newer one should be there by now."] : []),
    ...(files && f?.late ? ["The copy of its files is late: a newer one should be there by now."] : []),
  ];
  const parts = [
    ...(db ? [`Database: ${said(db, now)}.`] : []),
    ...(f && files ? [`Files: ${said(files, now)} (${count(f.files)}, ${size(f.size_bytes)}).`] : []),
    ...late,
  ].join(" ");
  if (b.problem) return { lead: `Whether it can be brought back isn’t known: the store stopped at “${b.problem}”.`, more: parts, warn: true };
  if (!db) return { lead: "Can’t be brought back yet: there is no off-site copy of its database.", more: parts, warn: true };
  if (b.keys_sealed === false) return { lead: "Can’t be brought back: the copy of its database has no keys beside it.", more: parts, warn: true };
  // An older store sends no files, and so does one whose second place isn't
  // made. The store brings nothing back from the database alone.
  if (!f) return { lead: `Can’t be brought back yet: only its database has a copy elsewhere (${said(db, now)}, India), not its files.`, more: late.join(" "), warn: true };
  if (!files) return { lead: "Can’t be brought back whole yet: its files have no good copy.", more: parts, warn: true };
  const lost = f.missing > 0 ? `, but without ${f.missing.toLocaleString("en-US")} of its ${count(f.files)}: ${f.missing === 1 ? "it has" : "they have"} no good copy` : "";
  return { lead: `Can be brought back as of ${said(db < files ? db : files, now)} (India)${lost}.`, more: parts, warn: late.length > 0 || lost !== "" };
}

/** What would come back, before anything is started. asOf is the older copy's time. */
export function bringBackPlanWords(p: BringBackPlan, now: Date): { asOf: string; copies: string; machine: string } {
  const db = stampTime(p.stamp);
  const files = new Date(p.files_to);
  return {
    asOf: said(db && db < files ? db : files, now),
    copies: `Its database: ${db ? said(db, now) : p.stamp} (${size(p.bytes)}). Its files: ${said(files, now)}.`,
    machine: sentence(p.old_said),
  };
}

/** Why the store won't, in its own words. The store says only so that one runs already. */
export function bringBackRefusal(msg: string): { words: string; running: boolean } {
  const why = msg.replace(/^invalid domain: /, "").replace("in replace_running too", "a second time");
  const now = /^it is being brought back already \((\w+): (.*)\)$/.exec(why);
  return { words: sentence(now ? now[2] || now[1] : why), running: now !== null };
}
