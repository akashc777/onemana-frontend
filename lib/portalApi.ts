// Client for the OneMana customer portal (onemana-backend /onecamp/portal/*).
// Auth is a passwordless email code that mints an httpOnly session cookie, so
// every request is sent with credentials. There is no token in JS.

import type { MoneyBack } from "./moneyBack";
import { NoServerError, refuseExpired } from "./api";
import type { StockAnswer } from "./cloudStock";
import { site } from "./site";
import type { Order, Invoice } from "./adminApi";

export type { Order, Invoice };

export interface PortalCustomer {
  id: string;
  email: string;
  name: string;
  gstin: string;
  phone: string;
  address_line: string;
  city: string;
  state: string;
  state_code: string;
  country: string;
  created_at: string;
}

export interface PortalLicense {
  key: string;
  product_type: string;
  plan_code: string;
  install_cmd: string;
  issued_at: string;
}

export interface PortalSubscription {
  id: string;
  plan_code: string;
  /** The plan in words; falls back to plan_code on older backends. */
  label?: string;
  /** Set on an add-on: the workspace it extends. */
  instance_id?: string;
  /** The plans the customer may change to from here ("monthly", "yearly", "business"); see billingSwitch. */
  switch_options?: string[];
  /** A switch already scheduled for the end of the cycle, in words. */
  pending_label?: string;
  /** A whole sentence sent in place of pending_label, while the store is still finding out whether a change was made. */
  pending_note?: string;
  /** Bought at a live price: another number of people or period is a new quote (ChangeSize), not one of switch_options. */
  can_change_size?: boolean;
  /** What each payment is before GST, for this subscription's own period; null at the plan's own price. */
  price_paise?: number | null;
  /** The country its server stands in now; null while there is none, or it isn't known. */
  server_region?: { code: string; name: string } | null;
  status: string;
  seats: number;
  next_due_date: string | null;
  cancel_at_period_end: boolean;
  can_cancel: boolean;
  /** Offers "Keep my workspace": cancelled, and the workspace still exists. */
  can_keep?: boolean;
  /** Offers a new card or payment method for the next renewal. */
  can_change_card?: boolean;
  created_at: string;
  /** Set while the workspace waits for its server, and once the money went back; see lib/moneyBack. */
  money_back?: MoneyBack;
}

/** What a change of plan or size did, in the store's sentence. */
export interface PlanChange {
  detail: string;
  /** False: it starts now. */
  at_cycle_end?: boolean;
  checkout?: PortalCheckout;
}

/** A managed workspace: the thing a Cloud subscription actually buys. */
export interface PortalInstance {
  id: string;
  address: string;
  state: string;
  /** Customer-facing wording for `state`, from the backend. */
  status: string;
  /** True while the customer still has to choose an address. */
  needs_name: boolean;
  region: string;
  tier: string;
  edition: string;
  has_ai: boolean;
  live_at?: string;
  /** Keep polling while true. */
  working: boolean;
  /** Nothing more will happen. */
  terminal: boolean;
  /** Safe progress text; absent unless there is something useful to say. */
  detail?: string;
  /** People in the workspace at the last daily count; absent until counted. */
  seats_used?: number;
  /** What the plan is sold for. Not enforced by the product; see seatsLine. */
  seats_included: number;
  /** When seats_used was taken. */
  seats_as_of?: string;
  /** Disk used on the machine, 0..100, from the same daily check; absent until measured. */
  disk_used_pct?: number;
  /** True for every running managed workspace; see backupLine. */
  backups_nightly: boolean;
  /** Whether an off-site store is set up at all; false means no copy is promised. */
  offsite_configured: boolean;
  /** When the newest backup was last copied off the machine; absent until the first copy. */
  offsite_backup_at?: string;
  /** Extra storage bought for this workspace and how far attaching it has got; see storageLine. */
  storage_addon_gb: number;
  storage_addon_state: string;
  // What the files bucket holds, from the daily reading; absent before it.
  storage_used_gb?: number;
  /** From the daily reading; see capacityLine. Absent until the first reading. */
  mem_used_pct?: number;
  capacity_verdict?: string;
  capacity_reason?: string;
  /** "team" or "business": what the workspace is sold as and runs on. */
  size?: string;
  /** Set while the workspace is moving between machines; see moveLine. */
  move?: PortalMove;
  /** The address and edition chosen at checkout, for a workspace still waiting
   *  for its name: the form starts filled in with them, and choice_note says
   *  why it is asking (being confirmed, or taken before the payment arrived). */
  chosen_slug?: string;
  chosen_edition?: string;
  choice_note?: string;
  /** Opens the page with the five steps of its set-up; absent from an older store. */
  setup_token?: string;
  /** How long the rest takes, while on its way: the backend's one estimate. */
  estimate?: string;
  /** True while a server is waited for and another country may be chosen for it. */
  country_open?: boolean;
  /** A paid order that waits for its server, and the country asked for ("any" for any). */
  waiting?: { region: { code: string; name: string } };
  /** The countries to choose from beside any; CLOUD_COUNTRIES when it sends none. */
  regions?: { code: string; name: string }[];
  /** A failed step: when it is tried again automatically (absent once the
   *  tries have run out), and how many tries there are; see failedLine. */
  retry_at?: string;
  max_attempts?: number;
}

export type PortalMove = { to_size: string; label: string; when?: string; can_move_now: boolean };

export type PortalCheckout = { subscription_id: string; razorpay_key_id: string; name: string; email: string };

export type PortalBackupLink = { url: string; backup: string; expires_at: string };

/** What became of a request for a new first sign-in link; a refusal is an answer too. */
export interface NewLinkAnswer {
  sent: boolean;
  /** The store's own words, shown as they are. */
  msg: string;
  /** Why it was refused, for what the button does next. */
  code?: string;
  /** Seconds until the store takes another request; 0 when it may be made at once. */
  restFor: number;
}

export interface PortalEdition {
  name: string;
  has_ai: boolean;
  default: boolean;
}

export interface PortalOverview {
  customer: PortalCustomer;
  licenses: PortalLicense[];
  order_count: number;
  invoice_count: number;
  subscriptions: PortalSubscription[];
}

const base = `${site.backendUrl}/onecamp/portal`;

/** Thrown when the portal session is missing or expired (HTTP 401). */
export class PortalAuthError extends Error {
  constructor() {
    super("unauthorized");
    this.name = "PortalAuthError";
  }
}

type Envelope<T> = { data?: T; msg?: string; reason?: string; quote?: unknown };

/** How a request is sent. `signedOut` marks the calls made before there is a
 *  session (asking for a code, verifying it, signing out), where a 401 is the
 *  backend's answer about the code rather than an expired session. */
type SendOptions = RequestInit & { signedOut?: boolean };

/** The one place a portal request is made. Every request carries the session
 *  cookie and, with a body, the JSON header; a 401 on a signed-in call signs
 *  the customer out. */
async function send(path: string, init: SendOptions = {}): Promise<Response> {
  const { signedOut, ...rest } = init;
  const res = await fetch(`${base}${path}`, {
    credentials: "include",
    headers: rest.body ? { "Content-Type": "application/json" } : undefined,
    ...rest,
  });
  if (res.status === 401 && !signedOut) throw new PortalAuthError();
  return res;
}

/** send, then the backend's envelope: its message when it refuses, else
 *  `fallback`, which may name the status. */
async function call<T>(
  path: string,
  init: SendOptions,
  fallback: string | ((status: number) => string),
): Promise<Envelope<T>> {
  const res = await send(path, init);
  const env = (await res.json().catch(() => ({}))) as Envelope<T> & { stock?: StockAnswer };
  refuseExpired(res.status, env);
  if (res.status === 409 && env?.stock) throw new NoServerError(env.msg, env.stock);
  if (!res.ok) throw new Error(env?.msg || (typeof fallback === "string" ? fallback : fallback(res.status)));
  return env;
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const env = await call<T>(path, init ?? {}, (status) => `Request failed (${status})`);
  return env.data as T;
}

/** A JSON body for send. */
const post = (body?: unknown): SendOptions =>
  body === undefined ? { method: "POST" } : { method: "POST", body: JSON.stringify(body) };

export const portalApi = {
  async requestCode(email: string): Promise<string> {
    const env = await call("/request-code", { ...post({ email }), signedOut: true }, "Could not send code");
    return env?.msg || "Code sent.";
  },

  async verify(email: string, code: string): Promise<void> {
    await call("/verify", { ...post({ email, code }), signedOut: true }, "That code is invalid or has expired.");
  },

  // The customer moves the account to a new address: a code goes there first.
  async requestEmailChange(email: string): Promise<void> {
    await req<unknown>("/email/request", { method: "POST", body: JSON.stringify({ email }) });
  },

  async confirmEmailChange(email: string, code: string): Promise<void> {
    await req<unknown>("/email/confirm", { method: "POST", body: JSON.stringify({ email, code }) });
  },

  async logout(): Promise<void> {
    await send("/logout", { ...post(), signedOut: true }).catch(() => {});
  },

  me: () => req<PortalOverview>("/me"),
  orders: () => req<Order[]>("/orders").then((d) => d ?? []),
  invoices: () => req<Invoice[]>("/invoices").then((d) => d ?? []),
  subscriptions: () => req<PortalSubscription[]>("/subscriptions").then((d) => d ?? []),

  /** The managed workspaces behind this customer's subscriptions. req already
   *  returns the envelope's data: unwrapping it again gave [] to everyone, so
   *  no paid Cloud subscription ever showed the form that names its workspace,
   *  and nothing was ever built. */
  instances: () => req<PortalInstance[]>("/instances").then((d) => d ?? []),

  /** The editions a workspace can be built as. Served from the same table the
   *  provisioner builds from, so the choice can never be one that cannot be made. */
  editions: () => req<PortalEdition[]>("/editions").then((d) => d ?? []),

  /** Name a workspace and choose its edition. The single action that turns a paid
   *  subscription into something being built. */
  async setAddress(id: string, slug: string, edition: string): Promise<string> {
    const env = await call(`/instance/${id}/address`, post({ slug, edition }), "Could not set that address.");
    return env?.msg || "Address set.";
  },

  /** Choose another country, or "any", for a server that is waited for. */
  async setCountry(id: string, region: string): Promise<string> {
    const env = await call(`/instance/${id}/country`, post({ region }), "Could not save that country.");
    return env?.msg || "Saved. We look for a server there now.";
  },

  /** Start buying extra storage for a live workspace; the browser then opens checkout. */
  async addStorage(id: string): Promise<PortalCheckout> {
    const failed = "The purchase could not be started.";
    const env = await call<PortalCheckout>(`/instance/${id}/storage`, post(), failed);
    if (!env?.data?.subscription_id) throw new Error(env?.msg || failed);
    return env.data;
  },

  /** Start a move that is ready now, instead of in quiet hours. */
  async moveNow(id: string): Promise<string> {
    const env = await call(`/instance/${id}/move-now`, post(), "The move could not be started.");
    return env?.msg || "Moving now.";
  },

  /** Mails the account a new first sign-in link to a workspace. The store asks
   *  the workspace itself, so the answer can take up to a minute. */
  async newLink(id: string): Promise<NewLinkAnswer> {
    const res = await send(`/instance/${id}/new-link`, post());
    const env = (await res.json()) as Envelope<{ code?: string; retry_after_seconds?: number }>;
    if (!env?.msg) throw new Error("The link could not be sent.");
    return { sent: res.ok, msg: env.msg, code: env.data?.code, restFor: env.data?.retry_after_seconds ?? 0 };
  },

  /** A short-lived download of the newest off-site backup copy. */
  async backupLink(id: string): Promise<PortalBackupLink> {
    const failed = "The download could not be prepared.";
    const env = await call<PortalBackupLink>(`/instance/${id}/backup`, {}, failed);
    if (!env?.data?.url) throw new Error(env?.msg || failed);
    return env.data;
  },

  /** Change a subscription's plan, or its size to the price a quote holds; returns
   *  what was done, and a checkout when the customer must confirm a replacement
   *  (UPI Autopay, eMandate). Throws QuoteExpired when that price is not held any more. */
  async changePlan(id: string, to: string | { quote_id: string }): Promise<PlanChange> {
    const env = await call<{ detail?: string; checkout?: PortalCheckout }>(
      `/subscription/${id}/billing`, post(typeof to === "string" ? { to } : to), "The change could not be made.");
    return { detail: env?.data?.detail || "Plan changed.", checkout: env?.data?.checkout };
  },

  /** A payment window for a subscription that takes over this one: "keep"
   *  takes back a cancellation, "card" moves the renewal to a new card. */
  async replacement(id: string, kind: "keep" | "card"): Promise<PortalCheckout> {
    const failed = "That did not work just now; try again in a minute.";
    const env = await call<PortalCheckout>(`/subscription/${id}/${kind}`, post(), failed);
    if (!env?.data) throw new Error(env?.msg || failed);
    return env.data;
  },

  async cancelSubscription(id: string): Promise<void> {
    await call(`/subscription/${id}/cancel`, post(), "Failed to cancel subscription");
  },

  invoicePdfUrl: (id: string) => `${base}/invoice/${id}/pdf`,

  /** Downloads an invoice PDF using the session cookie. */
  async downloadInvoice(id: string, filename: string): Promise<void> {
    const res = await send(`/invoice/${id}/pdf`);
    if (!res.ok) throw new Error("Download failed");
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
  },
};
