"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { seatsLine } from "@/lib/seatsLine";
import { diskLine } from "@/lib/diskLine";
import { backupLine } from "@/lib/backupLine";
import { capacityLine } from "@/lib/capacityLine";
import { moveLine, sizeLabel } from "@/lib/moveLine";
import { moneyBackLine } from "@/lib/moneyBack";
import { setupHref } from "@/lib/setup";
import { cloudBuyHref, cloudPlanCode } from "@/lib/paymentTerms";
import { NewLink } from "@/components/account/NewLink";
import { StorageAddon } from "@/components/account/StorageAddon";
import {
  portalApi,
  type PortalInstance,
  type PortalEdition,
  type PortalSubscription,
} from "@/lib/portalApi";
import { failedLine, paidWithoutWorkspace, stateTone } from "@/lib/instanceState";
import { StatusDot, glyphs } from "@/components/account/AccountParts";
import { Tile } from "@/components/ui/graphics/Tile";
import { SpotWelcome } from "@/components/ui/graphics/spots";
import { WORKSPACE_ZONE, editionLabel, sentence, slugFromInput } from "@/lib/workspaceAddress";
import { usePoll } from "@/hooks/usePoll";
import { buttonClasses } from "@/components/ui/Button";
import { Icon } from "@/components/ui/icons";
import { Select } from "@/components/ui/Select";
import { CLOUD_COUNTRIES } from "@/lib/cloudPrice";
import { useConfirm } from "./ConfirmSheet";
import { livePricing } from "@/hooks/useDayPricing";

/** The support address, as the footer names it. */
const SUPPORT = "support@onemana.dev";

// The customer's view of the workspace their subscription bought.
//
// THE NAME FORM BELOW IS THE ONLY THING THE WHOLE FLOW WAITS ON. A subscription is
// charged, an instance is created, and nothing else happens until somebody chooses
// an address, and until this existed there was no way to. The endpoint had been
// there for some time with nothing calling it, which is the same as not having it.

const POLL_MS = 15000;


export function WorkspaceSection({
  onReload,
  onUpgrade,
  subscriptions = [],
  initial = null,
}: {
  onReload: () => void;
  /** Opens the subscription tab, where Business is bought; the card links to it past Team's number. */
  onUpgrade?: () => void;
  /** The account's subscriptions, to tell "no workspace" from "not created yet". */
  subscriptions?: PortalSubscription[];
  /** The workspaces as the page read them with the overview: shown at once,
   *  so nothing below them moves when they arrive. */
  initial?: PortalInstance[] | null;
}) {
  const [instances, setInstances] = useState<PortalInstance[] | null>(initial);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    try {
      setInstances(await portalApi.instances());
      setErr("");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not load your workspace.");
    }
  }, []);

  useEffect(() => {
    if (initial === null) void load();
  }, [load, initial]);

  // Paid for, and not created yet: the payment's webhook is on its way, or being
  // recovered from Razorpay. Said, and looked for again, rather than shown as nothing.
  const onItsWay = instances !== null && paidWithoutWorkspace(subscriptions, instances.length);

  // The backend says which instances are still moving, so this never has to guess.
  usePoll((instances ?? []).some((i) => i.working) || onItsWay, POLL_MS, load);

  if (err) {
    return (
      <p role="alert" className="mb-10 text-small text-danger-ink">
        {err}
      </p>
    );
  }
  if (!instances) return <div role="status" aria-label="Loading your workspace…" className="mb-10 h-40 rounded-lg bg-muted" />;
  const waiting = instances.filter((i) => !i.terminal && i.state !== "live");
  // Its day is over and its set-up still runs; a cancelled one is owed its money, whatever else waits.
  const settingUp = (s: PortalSubscription) => !s.money_back?.by && s.status !== "cancelled" && waiting.length > 0;
  const says = (s: PortalSubscription) => moneyBackLine(s.money_back, settingUp(s), subscriptions.length > 1 ? s.created_at : undefined);
  // Paid for and without a server yet: the day the money goes back. None in time: that it has.
  const waits = (s: PortalSubscription) => s.money_back?.state === "due" && (!!s.money_back.by || settingUp(s));
  const due = subscriptions.filter(waits).map(says);
  const back = subscriptions.filter((s) => !waits(s) && says(s));
  // Of several that went back only the newest offers to order again: one button, not one for each.
  const newest = back.reduce((a, s) => (s.created_at > a.created_at ? s : a), back[0]);
  if (onItsWay) {
    return (
      <section className="mb-10 flex items-center gap-5 rounded-2xl bg-card shadow-e1 p-5 sm:p-6">
        <SpotWelcome size={72} className="shrink-0" />
        <div className="min-w-0">
          <h2 className="text-body font-semibold text-foreground">Your workspace is on its way</h2>
          <p className="mt-1 text-small text-muted-foreground">
            Your payment has reached us and we&apos;re setting up your server. We email you when it&apos;s ready, and
            this page checks by itself.
          </p>
          {due[0] && <p className="mt-2 text-small text-foreground">{due[0]}</p>}
        </div>
      </section>
    );
  }
  // Nothing to say to a customer who has no managed workspace, and most do not.
  if (instances.length === 0 && back.length === 0) return null;

  return (
    <section className="mb-10 rounded-2xl bg-card shadow-e1 p-5 sm:p-6">
      <WorkspaceHeading />
      <div className="mt-5 space-y-6">
        {instances.map((inst) => (
          <div key={inst.id} className="space-y-3">
            <Workspace
              inst={inst}
              businessOffered={subscriptions.some((s) => s.switch_options?.includes("business"))}
              onUpgrade={onUpgrade}
              onChanged={() => {
                void load();
                onReload();
              }}
            />
            {waiting.includes(inst) && setupHref(inst.setup_token) && (
              <Link href={setupHref(inst.setup_token)!} className={buttonClasses("ghost", "md", "max-sm:w-full")}>
                See each step
              </Link>
            )}
            {due[waiting.indexOf(inst)] && <p className="text-small text-foreground">{due[waiting.indexOf(inst)]}</p>}
          </div>
        ))}
        {back.map((s) => (
          <div key={s.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <p className="min-w-0 text-small text-foreground sm:flex-1">{says(s)}</p>
            {s === newest && instances.every((i) => i.terminal) && (
              <Link href={cloudBuyHref((["yearly", "business"] as const).find((b) => cloudPlanCode(b) === s.plan_code) ?? "monthly")} className={buttonClasses("brand", "md", "max-sm:w-full")}>
                Order again
              </Link>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

/** The workspace card's heading: its tile (Cloud's lake, as on the overview) and its name. */
function WorkspaceHeading() {
  return (
    <div className="flex items-center gap-3">
      <Tile hue="lake" size="md">
        {glyphs.cloud}
      </Tile>
      <h2 className="text-body font-semibold text-foreground">Your workspace</h2>
    </div>
  );
}

/** Fetches a short-lived link on click and opens it. The link is signed per
 *  request, so nothing about the store is in the page until the owner asks. */
function BackupDownload({ id }: { id: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <>
      <button
        type="button"
        disabled={busy}
        className="link-quiet text-foreground disabled:opacity-60"
        onClick={async () => {
          setBusy(true);
          setErr("");
          try {
            const link = await portalApi.backupLink(id);
            window.location.assign(link.url);
          } catch (e) {
            setErr(e instanceof Error ? e.message : "The download could not be prepared.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Preparing download…" : "Download the copy"}
      </button>
      {err && <span className="ml-2 text-danger-ink">{err}</span>}
    </>
  );
}

/** Starts a ready move at once. The workspace pauses for the copy, so the
 *  owner confirms first. */
function MoveNowButton({ id, onChanged }: { id: string; onChanged: () => void }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [confirm, confirmSheet] = useConfirm();
  return (
    <>
      {confirmSheet}
      <button
        type="button"
        disabled={busy}
        className={buttonClasses("ghost", "sm")}
        onClick={async () => {
          const ask = {
            title: "Move now?",
            body: "Your workspace pauses while the last backup is copied and restored, usually 10 to 30 minutes, then carries on at the same address.",
            yes: "Move now",
          };
          if (!(await confirm(ask))) return;
          setBusy(true);
          try {
            setMsg(await portalApi.moveNow(id));
            window.setTimeout(onChanged, 3000);
          } catch (e) {
            setMsg(e instanceof Error ? e.message : "The move could not be started.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Starting…" : "Move now"}
      </button>
      {msg && <span className="text-small text-muted-foreground">{msg}</span>}
    </>
  );
}

/**
 * Business's size from the page's one pricing answer (livePricing, shared with
 * the subscription tab, so the two never disagree), read only when the card
 * names it. Null until the answer lands: the house default is never drawn.
 */
function useBusinessSeats(wanted: boolean): number | null {
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    if (!wanted) return;
    let alive = true;
    void livePricing().then((p) => {
      if (alive) setN(p.business_seats);
    });
    return () => {
      alive = false;
    };
  }, [wanted]);
  return n;
}

function Workspace({
  inst,
  onChanged,
  businessOffered = false,
  onUpgrade,
}: {
  inst: PortalInstance;
  onChanged: () => void;
  businessOffered?: boolean;
  onUpgrade?: () => void;
}) {
  const line = (business: number) =>
    seatsLine(inst.seats_used, inst.seats_included, inst.seats_as_of, inst.size, businessOffered ? business : 0);
  // Whether some Business size would be the step: only then is the size read.
  const wanted = line(Number.MAX_SAFE_INTEGER).step === "upgrade";
  const business = useBusinessSeats(wanted);
  // Until the size is in, the sentence stops at the plan's own number, with no step drawn.
  const seats = wanted && business === null ? { text: line(0).text } : line(business ?? 0);
  if (inst.needs_name) return <ChooseAddress inst={inst} onChanged={onChanged} />;
  // Nothing is said about backups until there is a server that makes them.
  const backups =
    inst.state === "live" || inst.state === "exporting"
      ? backupLine(inst.backups_nightly, inst.offsite_configured, inst.offsite_backup_at)
      : "";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <StatusDot tone={stateTone(inst.state)}>{inst.status}</StatusDot>
        {inst.edition && (
          <span className="text-caption text-muted-foreground">
            {sizeLabel(inst.size)} · {editionLabel(inst.has_ai)}
          </span>
        )}
      </div>

      {/* A live workspace opens from the card's one primary button; the
          address beside it is words. It was an underlined orange link, one of
          four on the card, with no button to open the workspace. */}
      {inst.state === "live" ? (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <p className="min-w-0 break-all text-body font-medium text-foreground">{inst.address}</p>
          <a
            href={`https://${inst.address}`}
            target="_blank"
            rel="noreferrer"
            className={buttonClasses("brand", "md", "max-sm:w-full")}
          >
            Open workspace
            <Icon name="arrow-up-right" size={14} />
          </a>
        </div>
      ) : (
        <p className="text-body text-foreground/80">{inst.address}</p>
      )}

      <NewLink inst={inst} onSignedOut={onChanged} />

      {/* Only ever what the backend judged safe to show. */}
      {inst.detail && <p className="text-small text-muted-foreground">{inst.detail}</p>}

      {inst.state === "live" && seats.text && (
        <p className="text-small text-muted-foreground">
          {seats.text}
          {seats.step === "upgrade" && (
            <>
              {" "}
              <a
                href="?tab=subscription"
                onClick={(e) => {
                  if (!onUpgrade) return;
                  e.preventDefault();
                  onUpgrade();
                }}
                className="link-quiet text-foreground"
              >
                Upgrade to Business
              </a>
            </>
          )}
          {seats.step === "talk" && (
            <>
              {" "}
              <a href={`mailto:${SUPPORT}`} className="link-quiet text-foreground">
                Get in touch about a larger workspace
              </a>
            </>
          )}
        </p>
      )}

      {inst.state === "live" && diskLine(inst.disk_used_pct) && (
        <p className="text-small text-muted-foreground">{diskLine(inst.disk_used_pct)}</p>
      )}

      {backups && (
        <p className="text-small text-muted-foreground">
          {backups}
          {inst.offsite_backup_at && (
            <>
              {"\u00a0· "}
              <BackupDownload id={inst.id} />
            </>
          )}
        </p>
      )}

      {inst.state === "live" && capacityLine(inst.capacity_verdict, inst.capacity_reason) && (
        <p className="text-small text-warning-ink">{capacityLine(inst.capacity_verdict, inst.capacity_reason)}</p>
      )}

      {moveLine(inst.move) && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-small text-foreground">{moveLine(inst.move)}</p>
          {inst.move?.can_move_now && <MoveNowButton id={inst.id} onChanged={onChanged} />}
        </div>
      )}

      <StorageAddon inst={inst} onChanged={onChanged} />

      {inst.working && (
        <p className="text-caption text-muted-foreground">
          {inst.estimate && `${inst.estimate} `}
          {/* Not twice: for a server a person prepares, the store's own words say it. */}
          {!/\bwe (write|email)\b/i.test(inst.estimate ?? "") && "We will email you when it is ready, and there is nothing for you to do until then."}
        </p>
      )}

      <OtherCountry inst={inst} onChanged={onChanged} />

      {inst.state === "failed" && (
        <p className="text-small text-muted-foreground">{failedLine(inst.retry_at, inst.max_attempts)}</p>
      )}

      {inst.state === "live" && <UseOwnDomain inst={inst} />}
    </div>
  );
}

// Another country for a server that is still waited for. The store says when
// that is open; its answer stays readable after the choice has closed.
function OtherCountry({ inst, onChanged }: { inst: PortalInstance; onChanged: () => void }) {
  const asked = inst.waiting?.region.code ?? "";
  const [region, setRegion] = useState(asked);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<{ text: string; refused: boolean } | null>(null);
  if (!inst.country_open && !said) return null;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setSaid(null);
    try {
      setSaid({ text: await portalApi.setCountry(inst.id, region), refused: false });
    } catch (e2) {
      setSaid({ text: e2 instanceof Error ? e2.message : "Could not save that country.", refused: true });
    } finally {
      setBusy(false);
      onChanged();
    }
  }

  return (
    <form onSubmit={save} className="space-y-3">
      {inst.country_open && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <Select
            className="sm:w-72"
            label="Where your server stands"
            placeholder="Choose a country"
            value={region}
            onChange={setRegion}
            options={(inst.regions ? [CLOUD_COUNTRIES[0], ...inst.regions] : CLOUD_COUNTRIES).map((c) => ({ value: c.code, label: c.name }))}
          />
          <button type="submit" disabled={busy || !region || region === asked} className={buttonClasses("ghost", "md", "max-sm:w-full dark:enabled:bg-line-3")}>
            {busy ? "Saving…" : "Look for a server there"}
          </button>
        </div>
      )}
      {inst.country_open && <p className="text-caption text-muted-foreground">What you paid stays the same.</p>}
      {said && (
        <p role={said.refused ? "alert" : "status"} className={`text-small ${said.refused ? "text-warning-ink" : "text-foreground"}`}>
          {sentence(said.text)}
        </p>
      )}
      {said?.refused && (
        <a href={`mailto:${SUPPORT}`} className="link inline-flex min-h-11 items-center text-small">
          {SUPPORT}
        </a>
      )}
    </form>
  );
}

// Moving a live workspace to a domain the customer already owns.
//
// SET UP WITH A PERSON FOR NOW. The automated move rewrote the server for the
// new name alone and rebuilt the web app for the old one, so a workspace that
// went through it would have answered on neither; it is being replaced, and the
// backend no longer starts it. Until then the panel says how to get it done
// with us, with the request already written.
function UseOwnDomain({ inst }: { inst: PortalInstance }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="link-quiet text-small text-muted-foreground">
        Use my own domain
      </button>
    );
  }
  const current = inst.address;
  const subject = `Own domain for ${current}`;
  const body = `Hello,\n\nPlease move my workspace ${current} to: \n(for example team.yourcompany.com)\n`;
  return (
    <div className="mt-2 space-y-3 rounded-xl bg-muted ring-1 ring-inset ring-border p-4 text-small">
      <p>
        Moving to your own domain is set up with our help for now. Tell us the address you want, for example{" "}
        <span className="font-mono">team.yourcompany.com</span>, and we do it with you.
      </p>
      <p className="text-muted-foreground">Your {current} address keeps working throughout.</p>
      <a
        href={`mailto:${SUPPORT}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}
        className="btn-ghost h-9 px-3.5 py-0"
      >
        Write to {SUPPORT}
      </a>
    </div>
  );
}

// The one decision a subscriber makes.
function ChooseAddress({ inst, onChanged }: { inst: PortalInstance; onChanged: () => void }) {
  // Filled in with what was chosen at checkout, when that could not be given
  // to the workspace as the payment arrived; choice_note says why.
  const [slug, setSlug] = useState(inst.chosen_slug ?? "");
  const [edition, setEdition] = useState("");
  const [editions, setEditions] = useState<PortalEdition[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Offered from the same table the provisioner builds from, so a customer can
    // never pick something that cannot actually be built.
    portalApi
      .editions()
      .then((list) => {
        setEditions(list);
        const chosen = list.find((e) => e.name === inst.chosen_edition);
        setEdition(chosen?.name ?? list.find((e) => e.default)?.name ?? list[0]?.name ?? "");
      })
      .catch(() => setEditions([]));
  }, [inst.chosen_edition]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await portalApi.setAddress(inst.id, slug.trim(), edition);
      onChanged();
    } catch (e2) {
      // The backend's wording is the useful one, because it knows whether the name is
      // taken, reserved, or clashes with another workspace's hostname.
      setErr(e2 instanceof Error ? e2.message : "Could not set that address.");
      inputRef.current?.focus();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <h3 className="text-small font-semibold text-foreground">Choose your workspace address</h3>
        <p className="mt-1 text-small text-muted-foreground">
          One step left. Everything after this is automatic: we build your workspace and
          email you when it is ready.
        </p>
        {inst.choice_note && (
          <p role="status" className="mt-3 rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-small text-warning-ink">
            {inst.choice_note}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="slug" className="mb-1.5 block text-small font-medium text-foreground">
          Address
        </label>
        <div className="flex items-center gap-2">
          <input
            id="slug"
            ref={inputRef}
            value={slug}
            onChange={(e) => setSlug(slugFromInput(e.target.value))}
            placeholder="your-company"
            autoComplete="off"
            spellCheck={false}
            className="ui-field max-w-xs"
          />
          <span className="text-small text-muted-foreground">.{WORKSPACE_ZONE}</span>
        </div>
        <p className="mt-1.5 text-caption text-muted-foreground">
          Letters, numbers and hyphens. You can move to your own domain later, with our help.
        </p>
      </div>

      {editions.length > 1 && (
        <fieldset>
          <legend className="mb-1.5 block text-small font-medium text-foreground">AI features</legend>
          <div className="space-y-2">
            {editions.map((e) => (
              <label key={e.name} className="flex min-h-8 items-center gap-2 text-small">
                <input
                  type="radio"
                  name="edition"
                  value={e.name}
                  checked={edition === e.name}
                  onChange={() => setEdition(e.name)}
                  className="size-4"
                />
                <span className="font-medium">{editionLabel(e.has_ai)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {err && (
        <p role="alert" className="text-small text-danger-ink">
          {err}
        </p>
      )}

      <button type="submit" disabled={busy || slug.trim().length < 3} className="btn-brand h-10 px-4 py-0 disabled:opacity-40">
        {busy ? "Setting up…" : "Create my workspace"}
      </button>
    </form>
  );
}
