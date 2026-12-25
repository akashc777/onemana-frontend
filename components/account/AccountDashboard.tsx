"use client";

import { ChangeEmail } from "@/components/account/ChangeEmail";
import { FREE_PLAN_CODE, FREE_SEATS, PEOPLE } from "@/lib/freePlan";
import { PLAN } from "@/lib/plans";
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import Script from "next/script";
import { usePriceWords } from "@/components/site/HeldPrice";
import { changesNow, paidBy, switchConfirm, switchLabel } from "@/lib/billingSwitch";
import { QuoteExpired } from "@/lib/api";
import { cloudLive, inCountry } from "@/lib/cloudPrice";
import { openSubscriptionCheckout } from "@/lib/razorpayCheckout";
import { cloudCheckoutDescription, cloudPlanCode } from "@/lib/paymentTerms";
import { defaultPricing, type Pricing } from "@/lib/pricing";
import { NoServerError } from "@/lib/api";
import { useCloudStock } from "@/hooks/useCloudStock";
import { livePricing } from "@/hooks/useDayPricing";
import { shut } from "@/lib/cloudStock";
import { StockLine } from "@/components/site/CloudStock";
import { portalApi, type PlanChange, type PortalInstance, type PortalOverview, type PortalSubscription, type Invoice } from "@/lib/portalApi";
import { useVisitorRegion } from "@/hooks/useVisitorRegion";
import { formatINR, formatDate, formatDay } from "@/lib/format";
import { subscriptionTone } from "@/lib/instanceState";
import { WorkspaceSection } from "./WorkspaceSection";
import { ChangeSize, type SizeOrder } from "./ChangeSize";
import { useConfirm } from "./ConfirmSheet";
import { CopyField, StatusDot, SummaryTile, glyphs } from "./AccountParts";
import { SpotWelcome } from "@/components/ui/graphics/spots";
import { buttonClasses } from "@/components/ui/Button";

type Tab = "overview" | "invoices" | "subscription" | "billing";

const TABS: { key: Tab; label: string }[] = [
  { key: "overview", label: "Overview" },
  { key: "invoices", label: "Invoices" },
  { key: "subscription", label: "Subscription" },
  { key: "billing", label: "Billing" },
];

const isTab = (v: string | null): v is Tab => TABS.some((t) => t.key === v);

/** A subscription status in words: Razorpay's "authenticated" means authorised, first charge still to come. */
function statusLabel(status: string): string {
  const word = status === "authenticated" ? "scheduled" : status;
  return word.charAt(0).toUpperCase() + word.slice(1);
}

// Invoices, read once per visit: the Invoices tab asks for them when it is
// pointed at, so they are usually there by the time it opens.
//
// KEPT FOR ONE CUSTOMER. The read outlives the dashboard (it is module state),
// and signing out does not reload the page: whoever signed in next in the tab,
// after a sign-out or an expired session, was shown the invoices read for the
// account before. A read is reused only for the customer it was made for.
let invoiceRequest: { customer: string; request: Promise<Invoice[]> } | null = null;
export function loadInvoices(customer: string, fresh = false): Promise<Invoice[]> {
  if (fresh || !invoiceRequest || invoiceRequest.customer !== customer) {
    const request: Promise<Invoice[]> = portalApi.invoices().catch((e) => {
      if (invoiceRequest?.request === request) invoiceRequest = null;
      throw e;
    });
    invoiceRequest = { customer, request };
  }
  return invoiceRequest.request;
}

export function AccountDashboard({
  overview,
  instances,
  onLogout,
  onReload,
}: {
  overview: PortalOverview;
  /** The workspaces, read with the overview so the page arrives whole (see app/account/page.tsx). */
  instances?: PortalInstance[] | null;
  onLogout: () => void;
  onReload: () => void;
}) {
  const [tab, setTab] = useState<Tab>("overview");
  const c = overview.customer;
  const id = useId();
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ overview: null, invoices: null, subscription: null, billing: null });

  // The tab is in the address (?tab=invoices), so it can be linked to and
  // survives a reload; switching replaces the entry rather than adding one.
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get("tab");
    if (isTab(asked)) setTab(asked);
  }, []);
  const choose = useCallback((next: Tab) => {
    setTab(next);
    const url = new URL(window.location.href);
    if (next === "overview") url.searchParams.delete("tab");
    else url.searchParams.set("tab", next);
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }, []);

  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const at = TABS.findIndex((t) => t.key === tab);
    let next = -1;
    if (e.key === "ArrowRight") next = (at + 1) % TABS.length;
    else if (e.key === "ArrowLeft") next = (at - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = TABS.length - 1;
    if (next < 0) return;
    e.preventDefault();
    choose(TABS[next].key);
    tabRefs.current[TABS[next].key]?.focus();
  };

  return (
    <div className="container-x pb-24 pt-10 sm:pt-14">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-title-read text-foreground">
            {c.name ? `Hi, ${c.name.split(" ")[0]}` : "Your account"}
          </h1>
          <p className="mt-1 truncate text-small text-muted-foreground">{c.email}</p>
        </div>
        <button onClick={onLogout} className="btn-ghost h-9 px-3.5 py-0">
          Sign out
        </button>
      </div>

      <div role="tablist" aria-label="Your account" onKeyDown={onTabKey} className="-mx-4 mb-8 mt-8 flex gap-4 overflow-x-auto border-b [scrollbar-width:none] [&::-webkit-scrollbar]:hidden border-border px-4 sm:mx-0 sm:gap-6 sm:px-0">
        {TABS.map((t) => {
          const selected = tab === t.key;
          return (
            <button
              key={t.key}
              ref={(el) => {
                tabRefs.current[t.key] = el;
              }}
              role="tab"
              id={`${id}-tab-${t.key}`}
              aria-selected={selected}
              aria-controls={`${id}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => choose(t.key)}
              onPointerEnter={t.key === "invoices" ? () => void loadInvoices(c.id).catch(() => {}) : undefined}
              onFocus={t.key === "invoices" ? () => void loadInvoices(c.id).catch(() => {}) : undefined}
              className={`-mb-px shrink-0 whitespace-nowrap border-b-2 py-2.5 text-small max-md:min-h-11 font-medium transition-colors ${
                selected ? "border-brand text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${tab}`} tabIndex={-1} className="outline-none">
        {/* First on the overview, because when a workspace still needs a name this is
            the only thing on the page that matters. Everything else is a record of
            what has already happened. */}
        {tab === "overview" && <WorkspaceSection onReload={onReload} onUpgrade={() => choose("subscription")} subscriptions={overview.subscriptions} initial={instances} />}
        {tab === "overview" && <OverviewTab overview={overview} onOpen={choose} />}
        {tab === "invoices" && <InvoicesTab customer={c.id} />}
        {tab === "subscription" && <SubscriptionTab initial={overview.subscriptions} email={c.email} onChanged={onReload} />}
        {tab === "billing" && <BillingTab overview={overview} onChanged={onReload} />}
      </div>
    </div>
  );
}

function licenceKind(l: PortalOverview["licenses"][number]): string {
  if (l.product_type === "saas_subscription") return "Cloud, includes self-hosting";
  if (l.plan_code === FREE_PLAN_CODE) return `${PLAN.free.name} (self-hosted), up to ${FREE_SEATS} people`;
  return `${PLAN.licence.name} (self-hosted)`;
}

function OverviewTab({ overview, onOpen }: { overview: PortalOverview; onOpen: (tab: Tab) => void }) {
  const nextSub = overview.subscriptions.find((s) => s.status === "active" || s.status === "created");
  const tileLink = "text-small font-medium text-brand-ink underline decoration-brand-ink/35 underline-offset-[3px] transition-colors hover:decoration-brand-ink";
  const licences = overview.licenses.length;
  const invoices = overview.invoice_count;
  // Whose order is a workspace waits for no licence key, so nothing here
  // promises one; when there is one, it is shown like any other.
  const keys = licences > 0 || overview.subscriptions.length === 0;
  // Signed in with an address that has bought nothing yet (or whose payment
  // has not reached us): say so, with the one thing to do next, instead of
  // three tiles that each say "none".
  if (licences === 0 && overview.subscriptions.length === 0 && invoices === 0) {
    return (
      <div className="flex flex-col items-start gap-6 rounded-2xl bg-card shadow-e1 p-6 sm:flex-row sm:items-center sm:p-8">
        <SpotWelcome size={96} className="shrink-0" />
        <div className="min-w-0">
          <h2 className="text-h3 font-semibold text-foreground">Nothing here yet</h2>
          <p className="mt-2 max-w-md text-small text-muted-foreground">
            Your licences, invoices and workspace appear here once you buy OneCamp or claim a free licence, under
            this address. Paid a minute ago? Your key is on its way by email, and this page shows it on your next visit.
          </p>
          {/* A plain link: next/link (via ButtonLink) would add 26 KB of
              script to every account visit for a state few people see. */}
          <a href="/free" className="btn-brand mt-5 h-10 px-4 py-0">
            Install free
          </a>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-10">
      <div className={`grid gap-3 ${keys ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
        {keys && (
          <SummaryTile
            hue="sun"
            icon={glyphs.key}
            label="Licences"
            value={licences === 0 ? "None yet" : `${licences} ${licences === 1 ? "licence" : "licences"}`}
            detail={licences === 0 ? "A key appears here once a payment is processed." : "Keys and install commands are below."}
            action={
              licences > 0 ? (
                <a href="#licences" className={tileLink}>
                  See your keys
                </a>
              ) : null
            }
          />
        )}
        <SummaryTile
          hue="sky"
          icon={glyphs.receipt}
          label="Invoices"
          value={invoices === 0 ? "None yet" : `${invoices} ${invoices === 1 ? "invoice" : "invoices"}`}
          detail="GST invoices, as PDFs."
          action={
            invoices > 0 ? (
              <button type="button" onClick={() => onOpen("invoices")} onPointerEnter={() => void loadInvoices(overview.customer.id).catch(() => {})} className={tileLink}>
                Download invoices
              </button>
            ) : null
          }
        />
        <SummaryTile
          hue="lake"
          icon={glyphs.cloud}
          label="OneCamp Cloud"
          value={nextSub ? (nextSub.label || "Subscribed") : "Not subscribed"}
          detail={
            nextSub
              ? nextSub.cancel_at_period_end
                ? `Cancels on ${nextSub.next_due_date ? formatDay(nextSub.next_due_date) : "the period end"}.`
                : nextSub.next_due_date
                  ? `Renews on ${formatDay(nextSub.next_due_date)}.`
                  : "Active."
              : "The licence has nothing to renew."
          }
          action={
            nextSub ? (
              <button type="button" onClick={() => onOpen("subscription")} className={tileLink}>
                Manage the subscription
              </button>
            ) : null
          }
        />
      </div>

      {keys && (
        <section id="licences" className="scroll-mt-24">
          <h2 className="text-body font-semibold text-foreground">Your licences</h2>
          {overview.licenses.length === 0 ? (
            <p className="mt-3 text-small text-muted-foreground">
              No licences yet. Once your payment is processed, your licence key appears here.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {overview.licenses.map((l) => (
                <li key={l.key} className="rounded-2xl bg-card shadow-e1 p-4 sm:p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <p className="text-small font-medium text-foreground">{licenceKind(l)}</p>
                    <p className="text-caption text-muted-foreground">Issued {formatDay(l.issued_at)}</p>
                  </div>
                  <p className="mb-1.5 mt-4 text-caption text-muted-foreground">Licence key</p>
                  <CopyField value={l.key} label="licence key" />
                  <p className="mb-1.5 mt-4 text-caption text-muted-foreground">Install on your server</p>
                  <CopyField value={l.install_cmd} label="install command" wrap />
                  <p className="mt-3 text-caption text-muted-foreground">
                    Includes both editions. The installer asks which to set up: the edition with AI teammates, or the one with no AI at all. Moving to the AI edition later uses this same key.
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

function Loading({ label }: { label: string }) {
  // The shape of what is coming: three rows where the table will be.
  return (
    <div role="status" aria-label={label} className="space-y-2">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-12 rounded-md bg-muted" />
      ))}
    </div>
  );
}

function ErrorState({ msg, onRetry }: { msg: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-2xl bg-card shadow-e1 p-5">
      <p className="text-small font-medium text-foreground">This did not load</p>
      <p className="mt-1 text-small text-muted-foreground">{msg}</p>
      <button onClick={onRetry} className="btn-ghost mt-4 h-9 px-3.5 py-0">
        Try again
      </button>
    </div>
  );
}

function InvoicesTab({ customer }: { customer: string }) {
  const [invoices, setInvoices] = useState<Invoice[] | null>(null);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState<string | null>(null);
  const [rowError, setRowError] = useState<Record<string, string>>({});

  const load = useCallback((fresh = false) => {
    setError("");
    loadInvoices(customer, fresh)
      .then(setInvoices)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"));
  }, [customer]);

  useEffect(() => {
    load();
  }, [load]);

  async function download(inv: Invoice) {
    setDownloading(inv.id);
    setRowError((r) => ({ ...r, [inv.id]: "" }));
    try {
      await portalApi.downloadInvoice(inv.id, `${inv.invoice_no.replace(/\//g, "-")}.pdf`);
    } catch (e) {
      // Said on the row, not in a browser alert.
      setRowError((r) => ({ ...r, [inv.id]: e instanceof Error ? e.message : "Download failed" }));
    } finally {
      setDownloading(null);
    }
  }

  if (error) return <ErrorState msg={error} onRetry={() => load(true)} />;
  if (!invoices) return <Loading label="Loading your invoices…" />;
  if (invoices.length === 0)
    return <p className="text-small text-muted-foreground">No invoices yet. Each payment&apos;s GST invoice appears here.</p>;

  const gst = (inv: Invoice) => (inv.is_export ? "Export, 0%" : formatINR(inv.cgst_amount + inv.sgst_amount + inv.igst_amount));
  const downloadButton = (inv: Invoice) => (
    <button
      onClick={() => download(inv)}
      disabled={downloading === inv.id}
      className={buttonClasses("ghost", "sm", "whitespace-nowrap")}
    >
      {downloading === inv.id ? "Downloading…" : "Download PDF"}
    </button>
  );
  const failed = (inv: Invoice) =>
    rowError[inv.id] ? (
      <p role="alert" className="mt-1 text-caption text-danger-ink">
        {rowError[inv.id]}
      </p>
    ) : null;

  return (
    <>
      {/* A phone gets a list: in the table, three lines a row and the download
          button off the right edge of the screen. */}
      <ul className="divide-y divide-border rounded-2xl bg-card shadow-e1 tabular-nums sm:hidden">
        {invoices.map((inv) => (
          <li key={inv.id} className="px-4 py-3">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-small font-medium text-foreground">{inv.invoice_no}</p>
                <p className="mt-0.5 text-caption text-muted-foreground">
                  {formatDate(inv.issued_at)}{"\u00a0· GST\u00a0"}{gst(inv)}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                <p className="text-small font-medium text-foreground">{formatINR(inv.gross_amount)}</p>
                {downloadButton(inv)}
              </div>
            </div>
            {failed(inv)}
          </li>
        ))}
      </ul>
      {/* relative: the header's screen-reader label is absolutely positioned, and
          without a containing block inside the scroll box it escaped it and
          widened the page by 39 px on a phone. */}
      <div className="relative hidden overflow-x-auto rounded-2xl bg-card shadow-e1 sm:block">
        <table className="w-full min-w-[34rem] text-left text-small">
          <thead className="border-b border-border text-caption text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5 font-medium">Invoice</th>
              <th className="px-4 py-2.5 font-medium">Date</th>
              <th className="px-4 py-2.5 text-right font-medium">Amount</th>
              <th className="px-4 py-2.5 text-right font-medium">GST</th>
              <th className="px-4 py-2.5">
                <span className="sr-only">Download</span>
              </th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {invoices.map((inv) => (
              <tr key={inv.id} className="border-t border-border first:border-t-0">
                <td className="px-4 py-3 font-medium text-foreground">{inv.invoice_no}</td>
                <td className="px-4 py-3 text-muted-foreground">{formatDate(inv.issued_at)}</td>
                <td className="px-4 py-3 text-right text-foreground">{formatINR(inv.gross_amount)}</td>
                <td className="px-4 py-3 text-right text-muted-foreground">{gst(inv)}</td>
                <td className="px-4 py-3 text-right">
                  {downloadButton(inv)}
                  {failed(inv)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** The plan code behind a change target, for the checkout window's words. */
function planCodeFor(to: string): string | undefined {
  return cloudPlanCode(to === "business" ? "business" : to === "yearly" ? "yearly" : "monthly");
}

function SubscriptionTab({ initial, email, onChanged }: { initial: PortalSubscription[]; email: string; onChanged: () => void }) {
  const [subs, setSubs] = useState<PortalSubscription[]>(initial);
  // The one action running on the page, and on which subscription. Its own
  // button says so; every other money button, on every subscription, waits,
  // disabled, with its own words: two money actions never run at once, and
  // one ending never frees another's buttons mid-way. One flag a subscription
  // once relabelled Cancel "Cancelling…" while the customer paid for a switch.
  const [busy, setBusyNow] = useState<{ id: string; action: string } | null>(null);
  const setBusy = (id: string | null, action = "") => setBusyNow(id ? { id, action } : null);
  const waiting = busy !== null;
  const running = (s: PortalSubscription, action: string) => busy?.id === s.id && busy.action === action;
  // What is told on a subscription. `none`: a payment was refused for want of
  // a server; those words take the stock line's place while none can be had.
  const [note, setNote] = useState<Record<string, { text: string; none?: boolean }>>({});
  const say = (s: PortalSubscription, text: string, none = false) => setNote((n) => ({ ...n, [s.id]: { text, none } }));
  // The change last made here on each. One that started now has no later date, and one whose answer stands on the card has named its own.
  const [made, setMade] = useState<Record<string, PlanChange>>({});
  const answered = (s: PortalSubscription) => !!made[s.id] && (made[s.id].at_cycle_end === false || note[s.id]?.text === made[s.id].detail);
  const [pricing, setPricing] = useState<Pricing>(defaultPricing);
  // Moving up to Business now is charged now, on a larger machine: not while none can be had.
  const { stock, ask: askStock, refuse } = useCloudStock(undefined);
  const told = (s: PortalSubscription) => (note[s.id]?.none && !shut(stock?.business) ? undefined : note[s.id]);
  /** A payment the store refused: its words, and with no server to be had its answer about that too. */
  const refused = (s: PortalSubscription, e: unknown, otherwise: string) => {
    const none = e instanceof NoServerError && shut(e.stock);
    if (none) refuse("business", e.stock);
    say(s, e instanceof Error ? e.message : otherwise, none);
    setBusy(null);
  };
  const needsServer = (to: string, s: PortalSubscription) => to === "business" && changesNow(to, s.plan_code);
  const region = useVisitorRegion();
  const { say: inMoney } = usePriceWords(pricing);
  /** Another number of people is offered only while a price can be had for one. */
  const priced = !!cloudLive(pricing)?.sizes.length;
  /** What the customer pays, before the day of the next payment: beside today's live prices a card must say its own. */
  const pays = (s: PortalSubscription) =>
    s.price_paise ? `You pay ${inMoney(s.price_paise, paidBy(s.plan_code))}. ` : s.price_paise === null && cloudLive(pricing) ? "You keep the price you bought at. " : "";
  const [confirm, confirmSheet] = useConfirm();
  // The subscription whose number of people is being changed.
  const [sizing, setSizing] = useState("");
  const sizeId = useId();
  useEffect(() => {
    let alive = true;
    livePricing().then((p) => { if (alive) setPricing(p); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  async function changePlan(s: PortalSubscription, to: string) {
    const ask = {
      title: switchLabel(to, s.plan_code, pricing),
      body: switchConfirm(to, s.plan_code, pricing, region),
      yes: changesNow(to, s.plan_code) ? "Go ahead" : "Schedule it",
    };
    if (!(await confirm(ask))) return;
    await change(s, `switch:${to}`, async () => {
      // Asked anew before anything is charged; the line under the buttons then says why nothing was.
      if (needsServer(to, s) && shut((await askStock())?.business)) return null;
      return portalApi.changePlan(s.id, to);
    }, cloudCheckoutDescription(planCodeFor(to)));
  }

  /** To the price a quote holds. A refused quote goes through once more only as the same deal; else the new price is on the card to accept. */
  function changeSize(s: PortalSubscription, order: SizeOrder) {
    const at = (quote_id: string) => portalApi.changePlan(s.id, { quote_id });
    return change(s, "size", () => at(order.quote_id).catch(async (err: unknown) => {
      if (!(err instanceof QuoteExpired)) throw err;
      const id = await order.renew(err.quote);
      return id ? at(id) : null;
    }), order.description);
  }

  /** Makes a change and says what the store did. Null: nothing was changed, and the page says why already. */
  async function change(s: PortalSubscription, action: string, send: () => Promise<PlanChange | null>, buying: string) {
    setBusy(s.id, action);
    const done = async (detail: string, by: PlanChange) => {
      say(s, detail);
      setMade((n) => ({ ...n, [s.id]: by }));
      setSizing("");
      setSubs(await portalApi.subscriptions());
      onChanged();
    };
    try {
      const res = await send();
      if (!res?.checkout) {
        if (res) await done(res.detail, res);
        setBusy(null);
        return;
      }
      // A UPI or eMandate subscription cannot change in place: the customer
      // confirms the new plan in Razorpay's window.
      say(s, res.detail);
      openSubscriptionCheckout(res.checkout, buying, {
        paid: () => {
          setBusy(null);
          window.setTimeout(() => void done("Thank you. The new plan takes over as described; this page updates within a minute.", res), 8000);
        },
        closed: () => setBusy(null),
        failed: (msg) => {
          setBusy(null);
          say(s, msg);
        },
      });
    } catch (e) {
      refused(s, e, "The change could not be made.");
    }
  }

  /** Keep a cancelled workspace, or move the renewal to a new card: both are
   *  a new subscription the customer authorises in Razorpay's window. */
  async function replace(s: PortalSubscription, kind: "keep" | "card") {
    setBusy(s.id, kind);
    try {
      const checkout = await portalApi.replacement(s.id, kind);
      openSubscriptionCheckout(checkout, cloudCheckoutDescription(s.plan_code), {
        paid: () => {
          setBusy(null);
          say(s, kind === "keep"
            ? "Thank you. Your workspace carries on; this page updates within a minute."
            : "Thank you. The next renewal is charged to the new card; this page updates within a minute.");
          window.setTimeout(() => {
            void portalApi.subscriptions().then(setSubs).then(onChanged).catch(() => {});
          }, 8000);
        },
        closed: () => setBusy(null),
        failed: (msg) => {
          setBusy(null);
          say(s, msg);
        },
      });
    } catch (e) {
      // A bigger plan asked for earlier and still unpaid is what this would pay for, so it can need a server too.
      refused(s, e, "That did not work just now.");
    }
  }

  async function cancel(s: PortalSubscription) {
    const ask = {
      title: "Cancel this subscription?",
      body: "It stays active until the current period ends, then will not renew. You can keep it from this page until then.",
      yes: "Cancel subscription",
      no: "Keep subscription",
      danger: true,
    };
    if (!(await confirm(ask))) return;
    setBusy(s.id, "cancel");
    try {
      await portalApi.cancelSubscription(s.id);
      const fresh = await portalApi.subscriptions();
      setSubs(fresh);
      onChanged();
    } catch (e) {
      // Said beside the subscription, where the button was, not in a browser alert.
      say(s, e instanceof Error ? e.message : "Failed to cancel");
    } finally {
      setBusy(null);
    }
  }

  if (subs.length === 0)
    return (
      <p className="text-small text-muted-foreground">
        You don&apos;t have any subscriptions. The licence is a one-time purchase with nothing to manage here.
      </p>
    );

  const secondary =
    buttonClasses("ghost", "md");

  return (
    <div className="space-y-4">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      {confirmSheet}
      {subs.map((s) => (
        <div key={s.id} className="rounded-2xl bg-card shadow-e1 p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <div className="min-w-0">
              <p className="text-body font-semibold text-foreground">{s.label || "OneCamp Cloud"}</p>
              <p className="mt-0.5 text-caption text-muted-foreground">{s.seats > 0 ? `A machine ${PEOPLE.cloud(s.seats)}${s.server_region ? `, ${inCountry(s.server_region.name)}` : ""}` : s.plan_code}</p>
            </div>
            <StatusDot tone={subscriptionTone(s.status)}>{statusLabel(s.status)}</StatusDot>
          </div>
          <p className="mt-3 text-small text-foreground/80">
            {s.status === "paused"
              ? "Paused. No charges are made while it is paused."
              : s.status === "cancelled" || s.status === "completed" || s.status === "expired"
                ? s.can_keep
                  ? "Ended. Your workspace is still online for you to export or keep."
                  : "Ended. No further charges."
              : s.status === "authenticated"
                ? "Authorised. Takes over at your next renewal, so no day is charged twice."
              : s.status === "halted"
                ? "A payment did not go through. Once it ends you can keep your workspace from here with another card."
              : s.cancel_at_period_end
                ? `Cancels on ${s.next_due_date ? formatDay(s.next_due_date) : "period end"}. No further charges.`
                : `${pays(s)}${s.next_due_date ? `Next payment on ${formatDay(s.next_due_date)}.` : "Active."}`}
          </p>
          {s.pending_note ? (
            // The store's whole sentence, unless the answer just given below says it already.
            !note[s.id]?.text.includes(s.pending_note) && <p className="mt-1 text-caption text-muted-foreground">{s.pending_note}</p>
          ) : s.pending_label && !answered(s) && (
            <p className="mt-1 text-caption text-muted-foreground">
              Switches to {s.pending_label.toLowerCase()} on {s.next_due_date ? formatDay(s.next_due_date) : "the next renewal"}.
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {s.can_cancel &&
              (s.switch_options ?? []).map((to) => (
                <button
                  key={to}
                  onClick={() => changePlan(s, to)}
                  disabled={waiting || (needsServer(to, s) && shut(stock?.business))}
                  aria-describedby={needsServer(to, s) && shut(stock?.business) ? `stock-${s.id}` : undefined}
                  aria-busy={running(s, `switch:${to}`) || undefined}
                  className={`${secondary} ${held(running(s, `switch:${to}`))}`}
                >
                  <BusyWords on={running(s, `switch:${to}`)} busy="Working…">{switchLabel(to, s.plan_code, pricing)}</BusyWords>
                </button>
              ))}
            {s.can_change_size && priced && (
              <button
                onClick={() => setSizing(sizing === s.id ? "" : s.id)}
                disabled={waiting}
                aria-expanded={sizing === s.id}
                aria-controls={sizing === s.id ? sizeId : undefined}
                aria-busy={running(s, "size") || undefined}
                className={`${secondary} ${held(running(s, "size"))}`}
              >
                <BusyWords on={running(s, "size")} busy="Working…">Change the number of people</BusyWords>
              </button>
            )}
            {s.can_cancel ? (
              <button
                onClick={() => cancel(s)}
                disabled={waiting}
                aria-busy={running(s, "cancel") || undefined}
                className={`h-9 rounded-md px-3.5 text-small font-medium text-danger-ink transition-colors hover:bg-danger/10 ${running(s, "cancel") ? held(true) : "disabled:opacity-60"}`}
              >
                <BusyWords on={running(s, "cancel")} busy="Cancelling…">Cancel subscription</BusyWords>
              </button>
            ) : s.can_keep ? (
              <button
                onClick={() => replace(s, "keep")}
                disabled={waiting}
                aria-busy={running(s, "keep") || undefined}
                className={`btn-brand h-9 px-3.5 py-0 ${held(running(s, "keep"))}`}
              >
                <BusyWords on={running(s, "keep")} busy="Working…">Keep my workspace</BusyWords>
              </button>
            ) : s.cancel_at_period_end ? (
              <span className="text-caption text-muted-foreground">Cancellation scheduled</span>
            ) : null}
          </div>

          {s.can_change_size && sizing === s.id && priced && (
            <ChangeSize id={sizeId} sub={s} email={email} pricing={pricing} onFixed={(p) => { setPricing(p); say(s, "The price you saw is no longer on offer. Nothing was changed and nothing was charged."); }} disabled={waiting} confirm={confirm} onOrder={(order) => changeSize(s, order)} />
          )}

          {s.can_cancel && s.switch_options?.some((to) => needsServer(to, s)) && !told(s)?.none && (
            <StockLine id={`stock-${s.id}`} stock={stock} size="business" pricing={pricing} customer className="mt-3 !min-h-10 !text-small" />
          )}
          {told(s) && (
            <p role="status" id={told(s)!.none ? `stock-${s.id}` : undefined} className={`mt-3 text-small ${told(s)!.none ? "min-h-10 text-foreground" : "text-foreground/80"}`}>
              {told(s)!.text}
            </p>
          )}
          {s.can_keep && (
            <p className="mt-2 text-caption text-muted-foreground">
              Changed your mind? Keeping it starts a new subscription on the same plan
              {s.status === "cancelled" || s.status === "completed" ? " today" : " when this one ends, so no day is charged twice"}.
            </p>
          )}
          {s.can_change_card && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-caption text-muted-foreground">
              <span>The next renewal is charged to the card or UPI mandate you paid with.</span>
              <button
                onClick={() => replace(s, "card")}
                disabled={waiting}
                aria-busy={running(s, "card") || undefined}
                className={`${secondary} h-8 px-3 text-caption ${held(running(s, "card"))}`}
              >
                <BusyWords on={running(s, "card")} busy="Working…">Use a different card</BusyWords>
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/** The running button stays at full strength while its waiting neighbours
 *  fade as disabled buttons do. */
function held(on: boolean): string {
  return on ? "disabled:opacity-100" : "";
}

/** A button's words: while its action runs, the busy word over its own
 *  words, made invisible, so the button keeps its width and nothing slides
 *  under the pointer that pressed it. */
function BusyWords({ on, busy, children }: { on: boolean; busy: string; children: string }) {
  if (!on) return <>{children}</>;
  return (
    <span className="inline-grid justify-items-center [&>*]:col-start-1 [&>*]:row-start-1">
      <span aria-hidden="true" className="invisible">{children}</span>
      <span>{busy}</span>
    </span>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 border-b border-border py-3 text-small last:border-b-0 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-foreground">{value || "-"}</dd>
    </div>
  );
}

function BillingTab({ overview, onChanged }: { overview: PortalOverview; onChanged: () => void }) {
  const c = overview.customer;
  const address = [c.address_line, c.city, c.state, c.country].filter(Boolean).join(", ");
  return (
    <div className="max-w-2xl">
      <p className="text-small text-muted-foreground">These appear on your GST invoices. To change the others, reply to your invoice email.</p>
      <dl className="mt-4 rounded-2xl bg-card shadow-e1 px-4 sm:px-5">
        <Row label="Name" value={c.name} />
        <div className="grid gap-1 border-b border-border py-3 text-small sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
          <dt className="text-muted-foreground">Email</dt>
          <dd className="min-w-0 text-foreground">
            <span className="break-all">{c.email}</span>
            <span className="ml-3">
              <ChangeEmail current={c.email} onChanged={onChanged} />
            </span>
          </dd>
        </div>
        <Row label="GSTIN" value={c.gstin} />
        <Row label="Phone" value={c.phone} />
        <Row label="Address" value={address} />
        <Row label="Customer since" value={formatDay(c.created_at)} />
      </dl>
    </div>
  );
}
