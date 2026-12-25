// Client for the OneMana admin API (onemana-backend /onecamp/admin/*).
// Auth is the admin token sent as X-Admin-Token. The token is held only in
// the browser (sessionStorage) for this self-hosted single-admin tool.

import { site } from "./site";
import type { JourneyReport, ServerStock } from "./adminGaps";

const TOKEN_KEY = "onemana_admin_token";

export function getToken(): string {
  if (typeof window === "undefined") return "";
  return window.sessionStorage.getItem(TOKEN_KEY) || "";
}
export function setToken(t: string) {
  window.sessionStorage.setItem(TOKEN_KEY, t);
}
export function clearToken() {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(TOKEN_KEY);
}

/** AdminAuthError: the admin token was refused (401). The admin is signed out. */
export class AdminAuthError extends Error {
  constructor() {
    super("unauthorized");
    this.name = "AdminAuthError";
  }
}

const signedOutListeners = new Set<() => void>();

/** onAdminSignedOut calls fn when a request finds the token refused; returns
 *  the unsubscribe. useAdminAuth uses it to show the sign-in again. */
export function onAdminSignedOut(fn: () => void): () => void {
  signedOutListeners.add(fn);
  return () => {
    signedOutListeners.delete(fn);
  };
}

/** adminFetch is every admin request: the token added, `json` sent as a JSON
 *  body, and a 401 handled here (the token cleared, the page told) for reads
 *  and changes alike. The caller reads the answer as it always did. */
async function adminFetch(path: string, init: { method?: string; json?: unknown; body?: BodyInit } = {}): Promise<Response> {
  const headers: Record<string, string> = { "X-Admin-Token": getToken() };
  let body = init.body;
  if (init.json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(init.json);
  }
  const res = await fetch(`${site.backendUrl}${path}`, { method: init.method ?? "GET", headers, body });
  if (res.status === 401) {
    clearToken();
    signedOutListeners.forEach((fn) => fn());
    throw new AdminAuthError();
  }
  return res;
}

/** adminReq is adminFetch reading the envelope: `data` back, or the backend's
 *  reason (`msg`) thrown. For new code. */
export async function adminReq<T>(path: string, init: { method?: string; json?: unknown; body?: BodyInit } = {}): Promise<T> {
  const res = await adminFetch(path, init);
  const data = (await res.json().catch(() => ({}))) as { data?: T; msg?: string };
  if (!res.ok) throw new Error(data?.msg || `Request failed (${res.status})`);
  return data.data as T;
}

/** Builds a ?from=&to= query string from optional YYYY-MM-DD dates. */
function rangeQuery(from?: string, to?: string): string {
  const p = new URLSearchParams();
  if (from) p.set("from", from);
  if (to) p.set("to", to);
  const s = p.toString();
  return s ? `?${s}` : "";
}

/** A managed workspace as the operator sees it: everything, including the
 *  infrastructure and the failure reason the customer is not shown. */
export interface AdminInstance {
  id: string;
  slug: string;
  custom_domain: string;
  state: string;
  state_detail: string;
  failed_check: string;
  provider: string;
  provider_ref: string;
  server_ip: string;
  tier: string;
  attempts: number;
  next_action_at?: string | null;
  created_at: string;
  updated_at: string;
  live_at?: string | null;
  /** The subscription whose first charge made it; none for a test workspace. */
  subscription_id?: string | null;
  /** Seats found by the daily sweep. null means never counted, which is not the
   *  same as zero, so both states have to survive the trip to the screen. */
  seats_total?: number | null;
  seats_active_30d?: number | null;
  /** "team" or "business". */
  size?: string;
  /** The daily capacity reading as stored (JSON); see capacitySummary. */
  capacity_json?: string | null;
  /** Extra storage bought and how far attaching it has got: "", paid, attached, ending. */
  storage_addon_gb?: number;
  storage_addon_state?: string;
  seats_counted_at?: string | null;
  /** The release this workspace is actually running, read from its own
   *  version.txt. null means unknown, which the updater treats as "do not act"
   *  rather than "old", so the two must stay distinguishable here too. */
  installed_version?: string | null;
  version_checked_at?: string | null;
}

/** A payment a bank asked back, as the store lists it. */
export interface AdminDispute {
  id: string;
  /** When the bank began it, YYYY-MM-DD. */
  day: string;
  sum: string;
  /** "question", "open", "won" or "lost". */
  state: string;
  /** The workspace's address, or the order or payment when there is none. */
  who: string;
  /** Whether it holds its customer now. */
  held: boolean;
  /** The last day to answer the bank, RFC 3339, and whether it is answered. A store may send neither. */
  answer_by?: string;
  answered?: boolean;
}

/** What the store holds off-site of one live workspace. */
export interface WorkspaceBackup {
  /** The workspace's name (its slug). */
  workspace: string;
  /** The newest good copy of the database, named by its time in UTC; empty when there is none. */
  newest: string;
  size_bytes: number;
  keys_sealed?: boolean;
  late: boolean;
  /** The step that failed. */
  problem?: string;
  /** The uploaded files' copy. Absent on an older store, and while its place isn't made. */
  files?: { files: number; size_bytes: number; missing: number; as_of?: string; late: boolean };
}

/** Every live workspace's copies. off: why there are none. note: what the store says about where they stand. */
export interface WorkspaceBackups {
  states: WorkspaceBackup[];
  off: string;
  note: string;
}

/** What would come back of a workspace, and what is known of the machine it stands on. */
export interface BringBackPlan {
  /** The copy of its database, named by its time in UTC. */
  stamp: string;
  bytes: number;
  files_to: string;
  /** Its machine answers, or that isn't known. */
  old_runs: boolean;
  /** Its machine gave no answer on every look that counts. Neither: look again. */
  old_dead: boolean;
  old_said: string;
}

/** The plan, or the store's words why there is none: also that one runs already. */
export type BringBackAnswer = { plan: BringBackPlan } | { refused: string };

/** Where our record and the OVH account disagree. */
/** What one managed-workspace update pass did. */
export interface InstanceUpdateResult {
  considered: number
  updated?: string[]
  skipped?: string[]
  failed?: string[]
}

export interface ServerReconciliation {
  /** Pooled here, gone at OVH. Removed from the pool automatically. */
  vanished: string[];
  /** A workspace's machine, gone at OVH. Never touched automatically. */
  lost: string[];
  /** OneMana provisioned it, the workspace was terminated, and it is still billing.
   *  Worth reading. Still not a list to cancel blindly. */
  unused: string[];
  /** At OVH and nothing to do with OneMana: your other work, including the machine
   *  this service runs on. Shown so the account can be seen whole; never alerted on. */
  foreign: string[];
}

/** One thing that happened to a workspace. */
export interface AdminInstanceEvent {
  id: string;
  instance_id: string;
  from_state: string;
  to_state: string;
  detail: string;
  step: string;
  created_at: string;
}

/** What issuing a reset link produced, mirroring business.ResetLinkResult. */
export interface WorkspaceResetResult {
  email: string;
  address: string;
  link: string;
  /** False when the link was minted but our email did not go: a partial success. */
  emailed: boolean;
  /** True when a password alone will not sign them in, because 2FA is on. */
  needs_second_factor: boolean;
  notes: string;
}

/** What an address change moved, mirroring business.EmailChangeResult. */
export interface EmailChangeResult {
  customer_id: string;
  old_email: string;
  new_email: string;
  workspaces_updated: string[];
  /** Named rather than swallowed: billing already moved, so these need finishing. */
  workspaces_failed: string[];
  old_notified: boolean;
  new_notified: boolean;
}

/** One pass of payment reconciliation, mirroring business.PaymentReconciliation. */
export interface PaymentReconciliation {
  /** False means no payment keys are set, so the sweep is not running at all —
   *  which looks identical to "nothing to do" unless it is said out loud. */
  configured: boolean;
  checked: number;
  /** Orders that were paid and had not been fulfilled. Each is a waiting customer. */
  recovered: string[];
  /** Opened checkout and did not pay. The ordinary case, counted not listed. */
  abandoned: number;
  /** Razorpay would not answer. Retried on the next pass. */
  failed: string[];
}

/** What auto-order would buy for a size now, priced through the real cart and never bought. */
export interface ServerOrderPreview {
  size: string;
  reason?: string;
  offer?: { PlanCode: string; Datacenter: string; Memory: string; Storage: string };
  order?: { PriceText: string; Currency: string; Options?: string[] };
  skipped?: string[];
  /** The machine's monthly cost with tax, and the margin it leaves on the plan. */
  monthly_text?: string;
  margin_pct?: number;
  floor_pct: number;
  target_pct: number;
}

/** Whether Cloud workspaces can be lent OneCamp's email. */
export interface WorkspaceEmailCheck {
  domain: string;
  domain_ok: boolean;
  can_manage_keys: boolean;
  problem?: string;
}

/** A machine auto-order bought, or would have in preview. */
export interface ServerOrderRow {
  id: string;
  plan_code: string;
  size: string;
  datacenter: string;
  price_text: string;
  state: string;
  server_name: string;
  detail: string;
  placed_at: string;
}

async function adminGet<T>(path: string): Promise<T> {
  const res = await adminFetch(path);
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return (await res.json()) as T;
}

/** One of the operator's browsers, left out of every visit report. */
export interface ExcludedBrowser {
  id: string;
  label: string;
  added_at: string;
}

export interface Order {
  id: string;
  email: string;
  amount: number;
  currency: string;
  status: string;
  product_type: string;
  plan_code: string;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  license_id?: string | null;
  created_at: string;
  paid_at?: string | null;
}
export interface Customer {
  id: string;
  email: string;
  name: string;
  gstin: string;
  state: string;
  country: string;
  created_at: string;
}
export interface Subscription {
  id: string;
  customer_id: string;
  razorpay_subscription_id: string;
  plan_code: string;
  seats: number;
  status: string;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  license_id?: string | null;
  /** The customer's email, carried by the admin list. */
  customer_email?: string;
  created_at: string;
  updated_at: string;
}
export interface Invoice {
  id: string;
  invoice_no: string;
  financial_year: string;
  buyer_name: string;
  buyer_email: string;
  buyer_gstin: string;
  place_of_supply: string;
  buyer_country: string;
  currency: string;
  taxable_value: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  gst_rate: number;
  gross_amount: number;
  is_export: boolean;
  issued_at: string;
}

export interface AdminBlogPost {  id: string;
  slug: string;
  title: string;
  excerpt: string;
  cover_image: string;
  content: string;
  author: string;
  tags: string[];
  status: "draft" | "published";
  seo_title: string;
  seo_desc: string;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface BlogPostPayload {
  slug?: string;
  title: string;
  excerpt: string;
  cover_image: string;
  content: string;
  author: string;
  tags: string[];
  status: "draft" | "published";
  seo_title: string;
  seo_desc: string;
}

export interface AdminDoc {
  id: string;
  slug: string;
  title: string;
  category: string;
  content: string;
  order_index: number;
  status: "draft" | "published";
  seo_title: string;
  seo_desc: string;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocPayload {
  slug?: string;
  title: string;
  category: string;
  content: string;
  order_index: number;
  status: "draft" | "published";
  seo_title: string;
  seo_desc: string;
}

export interface VisitDay {
  date: string;
  views: number;
  uniques: number;
}
export interface VisitPath {
  path: string;
  views: number;
}
export interface CountryCount {
  code: string;
  views: number;
  uniques: number;
}
export interface DeviceCount {
  device: string;
  views: number;
  uniques: number;
}
/** How far one group of demo visitors got, and how many of them. */
export interface FunnelStop {
  /** Reads as what they did, e.g. "saw the sign-in page and left". */
  step: string;
  visitors: number;
}

export interface VisitStats {
  total_views: number;
  unique_visitors: number;
  daily: VisitDay[];
  top_paths: VisitPath[];
  by_country: CountryCount[];
  by_device: DeviceCount[];
  /** Distinct people who clicked through to the demo in this window. */
  demo_clicks: number;
  /** Where each of them got to, furthest first. */
  demo_drop_off: FunnelStop[];
  /** Buy page, payment window, and how it ended; distinct visitors per step. */
  checkout_funnel?: FunnelStop[];
  free_funnel?: FunnelStop[];
}

export interface FYEarning {
  financial_year: string;
  gross: number;
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  total_gst: number;
  count: number;
  gst_paid: number;
  gst_outstanding: number;
}
export interface EarningsSummary {
  gross: number;
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  total_gst: number;
  count: number;
  export_count: number;
  refunded_count: number;
  refunded_amount: number;
  total_gst_paid: number;
  by_fy: FYEarning[];
}

export interface TaxPayment {
  id: string;
  financial_year: string;
  amount: number;
  kind: string;
  period: string;
  paid_on: string;
  reference: string;
  note: string;
  created_at: string;
}
export interface TaxPaymentPayload {
  financial_year: string;
  amount: number;
  kind: string;
  period: string;
  paid_on: string;
  reference: string;
  note: string;
}

export interface Announcement {
  id: string;
  title: string;
  preheader: string;
  body: string;
  media_url: string;
  status: string;
  recipient_count: number;
  created_at: string;
  sent_at: string | null;
}
export interface GiftResult {
  email: string;
  license_key: string;
  kind: string;
  months?: number;
}

export interface GSTR1Summary {
  gstin: string;
  period: string;
  fp: string;
  invoice_count: number;
  b2b_count: number;
  b2cl_count: number;
  b2cs_count: number;
  export_count: number;
  credit_note_count: number;
  cdnr_count: number;
  cdnur_count: number;
  exception_count: number;
  taxable_value: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
  credit_taxable: number;
  credit_total: number;
}
export interface GSTR1Exception {
  invoice_no: string;
  reason: string;
}

export interface CreditNote {
  id: string;
  credit_note_no: string;
  financial_year: string;
  invoice_id: string | null;
  order_id: string | null;
  reason: string;
  ntty: string; // "C" credit | "D" debit
  buyer_name: string;
  buyer_gstin: string;
  buyer_state: string;
  buyer_state_code: string;
  buyer_country: string;
  place_of_supply: string;
  original_invoice_no: string;
  original_invoice_date: string | null;
  is_export: boolean;
  gst_rate: number;
  sac_code: string;
  currency: string;
  gross_amount: number;
  taxable_value: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  note_date: string;
  created_at: string;
}
export interface CreditNotePayload {
  invoice_id: string;
  reason: string;
  amount_paise: number; // 0 = full remaining balance
  ntty: "C" | "D";
}

// GSTR-3B: auto outward + admin-entered ITC/RCM/interest (all amounts shown in
// rupees from the backend). The manual inputs are sent in paise.
export interface GSTR3BSummary {
  gstin: string;
  period: string;
  fp: string;
  outward_taxable: number;
  outward_igst: number;
  outward_cgst: number;
  outward_sgst: number;
  zero_rated_value: number;
  zero_rated_igst: number;
  rcm_taxable: number;
  rcm_igst: number;
  rcm_cgst: number;
  rcm_sgst: number;
  inter_unreg_value: number;
  inter_unreg_igst: number;
  output_igst: number;
  output_cgst: number;
  output_sgst: number;
  itc_igst: number;
  itc_cgst: number;
  itc_sgst: number;
  itc_cess: number;
  cash_igst: number;
  cash_cgst: number;
  cash_sgst: number;
  interest: number;
  late_fee: number;
  cash_this_month: number;
}
export interface GSTR3BRecon {
  gstr1_outward_taxable: number;
  gstr3b_outward_taxable: number;
  matches: boolean;
  gstr1_exception_count: number;
  note: string;
}
// Admin-entered figures (rupees in the UI); converted to paise for the request.
export interface GSTR3BManual {
  rcm_taxable?: number;
  rcm_igst?: number;
  rcm_cgst?: number;
  rcm_sgst?: number;
  itc_igst?: number;
  itc_cgst?: number;
  itc_sgst?: number;
  itc_cess?: number;
  interest?: number;
  late_fee?: number;
}

// gstr3bManualQuery turns rupee inputs into a paise query string.
function gstr3bManualQuery(m: GSTR3BManual): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(m)) {
    if (typeof v === "number" && v > 0) p.set(k, String(Math.round(v * 100)));
  }
  const s = p.toString();
  return s ? `&${s}` : "";
}

// GST filing tracker: which returns are due each month and their filed status.
export interface GSTFilingItem {
  return_type: string;
  description: string;
  year: number;
  month: number;
  period: string; // MMYYYY
  due_date: string; // YYYY-MM-DD
  filed: boolean;
  arn: string;
  filed_on: string;
  note: string;
  overdue: boolean;
  nil_eligible: boolean;
  filing_id: string | null;
}
export interface GSTFilingMonth {
  year: number;
  month: number;
  label: string;
  invoice_count: number;
  credit_note_count: number;
  nil_eligible: boolean;
  returns: GSTFilingItem[];
}
export interface MarkFiledPayload {
  return_type: string;
  year: number;
  month: number;
  arn: string;
  filed_on: string; // YYYY-MM-DD ("" = today)
  note: string;
}

/** The whole business in one object. Paid and comped are never added together:
 *  a "customers" number that counts gifts is the easiest way to mislead an
 *  investor, or yourself. */
export interface AdminMetrics {
  revenue: {
    gross_paise: number;
    paid_orders: number;
    comped_orders: number;
    invoices: number;
    invoiced_paise: number;
    mrr_paise: number;
    arr_paise: number;
    avg_order_paise: number;
    first_paid_at: string | null;
    latest_paid_at: string | null;
    active_subscriptions: number;
    cancelling_subscriptions: number;
  };
  customers: {
    paying: number;
    comped: number;
    total: number;
    /** Asked to hear more, has not bought. Never added to customers. */
    leads: number;
    leads_reachable: number;
  };
  funnel: {
    unique_visitors: number;
    pageviews: number;
    buy_page_visitors: number;
    orders_created: number;
    orders_paid: number;
    licences_issued: number;
    /** A floor, not a census: an install that never reached us looks the same
     *  as one that never happened. */
    licences_installed: number;
    paid_licences: number;
    /** Rows issued or installed before the timestamps existed. A range excludes
     *  them because their date is unknown, not because they did not happen. */
    undated_licences: number;
    undated_installs: number;
    /** Visitors who clicked through to the live demo. */
    demo_clicks: number;
    paid_licences_installed: number;
  };
  workspaces: {
    total: number;
    live: number;
    terminated: number;
    seats_total: number;
    seats_active_30d: number;
    bots_total: number;
    workspaces_counted: number;
  };
  /** Where visitors came from. Channels for the mix, sources for who actually
   *  sent them. Our own domains are excluded: self-referral is navigation, not
   *  acquisition. */
  /** What the caller asked for, echoed back. Absent means all time. */
  range: { from: string | null; to: string | null; applied: boolean };
  acquisition: {
    channels: { name: string; visitors: number; views: number }[];
    sources: { name: string; visitors: number; views: number }[];
  };
  months: {
    month: string;
    visitors: number;
    orders: number;
    gross_paise: number;
    new_paying_customers: number;
  }[];
  generated_at: string;
}

/** One person's decision to stop hearing from us. */
export interface AdminOptOut {
  email: string;
  unsubscribed_at?: string | null;
  source?: string;
}

/** pending: never accepted yet. sent: a provider took it. dead: attempts exhausted, needs a person. */
export type OutboxStatus = "pending" | "sent" | "dead";

export interface OutboxEmail {
  id: string;
  to_email: string;
  to_name: string;
  subject: string;
  /** Body and attachments are deliberately not returned: a licence key lives in the HTML. */
  kind: string;
  status: OutboxStatus;
  attempts: number;
  last_error: string;
  next_attempt_at: string;
  created_at: string;
  sent_at?: string | null;
}

export interface BlogImportSource {
  repo: string;
  branch: string;
  dir: string;
}

/** One post in the source repository, as offered for import. */
export interface BlogImportCandidate {
  path: string;
  slug: string;
  title: string;
  excerpt: string;
  author: string;
  tags: string[] | null;
  cover_image: string;
  date: string;
  /** Already present here, so importing it again would be a no-op. */
  imported: boolean;
  /** Why it cannot be imported, when it cannot. */
  problem?: string;
}

export interface BlogImportRequest {
  paths: string[];
  publish: boolean;
  with_images: boolean;
  /**
   * Re-fetch images for posts that are already here, instead of skipping them.
   *
   * Touches the cover and body only. Title, tags, status and publication date
   * are left alone, because by the time anyone needs this a person may have
   * edited them.
   */
  repair_images?: boolean;
}

/** "deferred" means the run hit its time or request budget, not that it failed. */
export type BlogImportStatus = "created" | "repaired" | "skipped" | "failed" | "deferred";

export interface BlogImportOutcome {
  path: string;
  slug?: string;
  status: BlogImportStatus;
  detail?: string;
  post_id?: string;
  cover_ok: boolean;
}

export interface BlogImportResult {
  results: BlogImportOutcome[];
  summary: Partial<Record<BlogImportStatus, number>>;
}

export interface StorageCheck {
  configured: boolean;
  awaiting_approval: boolean;
  /** What the OVH key still lacks for buying and retiring machines, as "METHOD /path". */
  key_missing?: string[];
  project: string;
  region: string;
  endpoint: string;
  visible_projects: string[];
  problems: string[];
}

export interface PlanCheck {
  id: string;
  period: string;
  interval: number;
  amount_paise: number;
  currency: string;
  name: string;
  /** One line, e.g. "Bills yearly: 99990.00 INR". */
  summary: string;
  /** Mismatches between the plan and the page; empty means they agree. */
  problems: string[];
}

/** A paid Cloud order that has no server yet. Sums are paise before GST: rent a month, setup once. */
export interface CloudWait {
  subscription_id: string;
  customer_email?: string;
  people?: number;
  /** The size's code, "s100". */
  size: string;
  /** The country asked for, or "any". */
  country: string;
  paid_at: string;
  /** What is left of the payment, a month. */
  month_paise: number;
  /** What the owner said yes to; null until then. */
  owner_rent_paise: number | null;
  owner_setup_paise: number | null;
  ordered: boolean;
  /** The one that costs least now; null when none is in stock. */
  machine: { region_name: string; plan_code: string; datacenter: string; memory: string; storage: string; rent_paise: number; setup_paise: number } | null;
  /** What that one leaves of the payment. */
  profit: { revenue_paise: number; after_tax_pct: number } | null;
  /** Why the store doesn't buy it by itself; "" when it will. */
  why: string;
}

// refusal is the reason the backend gave for refusing a request (an issued
// invoice is never deleted, say), or fallback when it gave none.
async function refusal(res: Response, fallback: string): Promise<string> {
  const data = (await res.json().catch(() => ({}))) as { msg?: string };
  return data?.msg || fallback;
}

export const adminApi = {
  /** Who asked to stop receiving announcements, newest first. */
  async unsubscribed(): Promise<AdminOptOut[]> {
    const data = await adminGet<{ data?: AdminOptOut[] }>("/onecamp/admin/unsubscribed");
    return data?.data ?? [];
  },

  /** Money, people, and the funnel between them. */
  async metrics(from?: string, to?: string): Promise<AdminMetrics | null> {
    const data = await adminGet<{ data?: AdminMetrics }>(`/onecamp/admin/metrics${rangeQuery(from, to)}`);
    return data?.data ?? null;
  },

  /** Every workspace being provisioned, live, or stuck. */
  async instances(states?: string[]): Promise<AdminInstance[]> {
    const q = (states ?? []).map((s) => `state=${encodeURIComponent(s)}`).join("&");
    const data = await adminGet<{ data?: AdminInstance[] }>(`/onecamp/admin/instances${q ? `?${q}` : ""}`);
    return data?.data ?? [];
  },

  /** What a workspace actually did, newest first. */
  async instanceEvents(id: string): Promise<AdminInstanceEvent[]> {
    const data = await adminGet<{ data?: AdminInstanceEvent[] }>(`/onecamp/admin/instance/${id}/events`);
    return data?.data ?? [];
  },

  /**
   * Ask Razorpay about orders that never reached paid, and fulfil the ones that
   * were. Runs on a timer too; this is for when a customer is asking now.
   */
  async reconcilePayments(): Promise<PaymentReconciliation> {
    const res = await adminFetch(`/onecamp/admin/payments/reconcile`, { method: "POST" });
    const data = (await res.json().catch(() => ({}))) as { msg?: string; data?: PaymentReconciliation };
    if (!res.ok) throw new Error(data?.msg || "Could not reconcile payments");
    if (!data?.data) throw new Error("Reconciliation ran but returned nothing to show");
    return data.data;
  },

  /** Compare the OVH account with what this system thinks it has. */
  /**
   * What the plan behind a setting bills, and whether it matches the page.
   * The mismatch this catches otherwise reaches the first customer in the
   * payment modal.
   */
  /** Ask OVH for a key that also covers Public Cloud; returns the link to approve at OVH. */
  async requestCloudAccess(): Promise<string> {
    const res = await adminFetch(`/onecamp/admin/ovh/cloud-access`, { method: "POST" });
    const data = (await res.json().catch(() => ({}))) as { msg?: string; data?: { validation_url?: string } };
    if (!res.ok || !data?.data?.validation_url) throw new Error(data?.msg || "Could not ask OVH for access");
    return data.data.validation_url;
  },

  /** Whether the OVH token can reach the Public Cloud project that holds extra-storage buckets. */
  async checkStorage(): Promise<StorageCheck> {
    const res = await adminFetch(`/onecamp/admin/storage/check`);
    const data = (await res.json().catch(() => ({}))) as { msg?: string; data?: StorageCheck };
    if (!res.ok || !data?.data) throw new Error(data?.msg || "Could not check");
    return data.data;
  },

  async checkPlan(setting: "cloud_plan_id" | "cloud_plan_id_yearly" | "cloud_plan_id_storage" | "cloud_plan_id_business"): Promise<PlanCheck> {
    const data = await adminGet<{ data?: PlanCheck }>(`/onecamp/admin/plans/check?setting=${setting}`);
    if (!data?.data) throw new Error("no answer from the plan check");
    return data.data;
  },

  async serverOrderPreview(size: "team" | "business"): Promise<ServerOrderPreview> {
    const data = await adminGet<{ data: ServerOrderPreview }>(`/onecamp/admin/servers/order-preview?size=${size}`);
    return data.data;
  },

  /** Whether a server is available for one more customer, by size, and why not, as the store last asked. */
  async serverStock(): Promise<ServerStock> {
    const data = await adminGet<{ data?: ServerStock }>("/onecamp/admin/servers/stock");
    return data?.data ?? {};
  },

  async workspaceEmailCheck(): Promise<WorkspaceEmailCheck> {
    const data = await adminGet<{ data: WorkspaceEmailCheck }>("/onecamp/admin/email/check");
    return data.data;
  },

  async serverOrders(): Promise<ServerOrderRow[]> {
    const data = await adminGet<{ data?: ServerOrderRow[] }>("/onecamp/admin/servers/orders");
    return data?.data ?? [];
  },

  async reconcileServers(): Promise<ServerReconciliation> {
    const data = await adminGet<{ data?: ServerReconciliation }>("/onecamp/admin/servers/reconcile");
    return data?.data ?? { vanished: [], lost: [], unused: [], foreign: [] };
  },

  /** Look for a delivered machine for whoever is waiting. */
  async sweepServers(): Promise<Record<string, unknown>> {
    const res = await adminFetch(`/onecamp/admin/instances/sweep`, { method: "POST" });
    const data = (await res.json().catch(() => ({}))) as { msg?: string; data?: Record<string, unknown> };
    if (!res.ok) throw new Error(data?.msg || "Sweep failed");
    return data?.data ?? {};
  },

  /**
   * Move managed workspaces onto the current release now.
   *
   * Also the correction path: the pass reads what is newest at the moment it
   * runs, so deleting a bad tag and pressing this is how a rollout is walked
   * back. It does not bypass the soak, because that exists so the self-hosted
   * line meets a bad build before customers who chose nothing.
   */
  async updateWorkspaces(): Promise<InstanceUpdateResult> {
    const res = await adminFetch(`/onecamp/admin/instances/update`, { method: "POST" });
    const data = (await res.json().catch(() => ({}))) as { msg?: string; data?: InstanceUpdateResult };
    if (!res.ok) throw new Error(data?.msg || "Update pass failed");
    return data?.data ?? { considered: 0 };
  },

  /**
   * Issue a fresh password reset link for a locked-out workspace admin.
   *
   * NOT a resend. The workspace password is delivered once and never stored, so
   * there is no copy to send again; this mints a new one-time link on the
   * customer's own machine and mails it to the address that pays for it.
   */
  async resetWorkspacePassword(id: string): Promise<WorkspaceResetResult> {
    const res = await adminFetch(`/onecamp/admin/instance/${id}/reset-password`, { method: "POST" });
    const data = (await res.json().catch(() => ({}))) as { msg?: string; data?: WorkspaceResetResult };
    if (!res.ok) throw new Error(data?.msg || "Could not issue a reset link");
    if (!data?.data) throw new Error("The reset succeeded but returned nothing to show");
    return data.data;
  },

  /**
   * Turn off two-factor on a workspace admin account.
   *
   * Separate from the reset on purpose: a reset that also stripped 2FA would make
   * every password recovery a full account takeover for anyone who could ask for one.
   */
  async clearWorkspace2FA(id: string): Promise<string> {
    const res = await adminFetch(`/onecamp/admin/instance/${id}/clear-2fa`, { method: "POST" });
    const data = (await res.json().catch(() => ({}))) as { msg?: string };
    if (!res.ok) throw new Error(data?.msg || "Could not clear two-factor");
    return data?.msg || "Two-factor cleared";
  },

  /** Move a workspace to another machine: same size (off a failing machine) or another size. */
  async startMove(id: string, size: string, reason: string): Promise<void> {
    const res = await adminFetch(`/onecamp/admin/instances/${id}/move`, { method: "POST", json: { size, reason } });
    const data = (await res.json().catch(() => ({}))) as { msg?: string };
    if (!res.ok) throw new Error(data?.msg || "Could not start the move");
  },

  /** The operator's mark on a workspace's extra storage: "attached", or "" to clear an ended add-on. */
  async setStorageAddon(id: string, state: "attached" | ""): Promise<void> {
    const res = await adminFetch(`/onecamp/admin/instances/${id}/storage`, { method: "POST", json: { state } });
    const data = (await res.json().catch(() => ({}))) as { msg?: string };
    if (!res.ok) throw new Error(data?.msg || "Could not update the add-on");
  },

  /** Move one workspace forward by a step, rather than waiting for the timer. */
  async stepInstance(id: string): Promise<void> {
    const res = await adminFetch(`/onecamp/admin/instance/${id}/step`, { method: "POST" });
    const data = (await res.json().catch(() => ({}))) as { msg?: string };
    if (!res.ok) throw new Error(data?.msg || "Step failed");
  },

  // The token check asks /admin/whoami, which reads nothing. A backend from
  // before it answers 404, and is asked the old way (/admin/config).
  // Settles a machine order attempt whose checkout did not answer cleanly:
  // as the OVH order it placed, or ("") as nothing bought.
  resolveServerOrder: (id: string, orderId: string) =>
    adminReq<unknown>(`/onecamp/admin/servers/orders/${encodeURIComponent(id)}/resolve`, { method: "POST", json: { order_id: orderId } }),
  // Paid Cloud orders without a server. A store without live prices has no such
  // address, or sends no such list: none then.
  async cloudWaits(): Promise<CloudWait[]> {
    const res = await adminFetch("/onecamp/admin/cloud/prices");
    if (res.status === 404) return [];
    if (!res.ok) throw new Error(await refusal(res, "Could not read the orders that wait for a server."));
    const waiting = ((await res.json()) as { data?: { waiting?: CloudWait[] } }).data?.waiting;
    return Array.isArray(waiting) ? waiting : [];
  },
  // Says yes to the server shown for one, at exactly these figures; the store buys within them.
  acceptCloudWait: (id: string, rentPaise: number, setupPaise: number) =>
    adminReq<unknown>(`/onecamp/admin/cloud/waiting/${encodeURIComponent(id)}/accept`, { method: "POST", json: { rent_paise: rentPaise, setup_paise: setupPaise } }),
  // The off-site copies of every live workspace. A store without the list: none.
  async workspaceBackups(): Promise<WorkspaceBackups> {
    const res = await adminFetch("/onecamp/admin/backups");
    if (res.status === 404) return { states: [], off: "", note: "" };
    if (!res.ok) throw new Error(await refusal(res, "Could not read the backups."));
    const { data, off, note } = (await res.json()) as { data?: WorkspaceBackup[] | null; off?: string; note?: string };
    return { states: Array.isArray(data) ? data : [], off: off ?? "", note: note ?? "" };
  },
  // What would come back of a workspace. It writes nothing. null: a store that can't bring one back, whose 404 has no words.
  async bringBackPlan(id: string): Promise<BringBackAnswer | null> {
    const res = await adminFetch(`/onecamp/admin/instance/${encodeURIComponent(id)}/bring-back`);
    if (res.ok) return { plan: ((await res.json()) as { data: BringBackPlan }).data };
    const why = await refusal(res, "");
    if (res.status === 404 && !why) return null;
    if (res.status === 400 && why) return { refused: why };
    throw new Error(why || "Could not read what would come back.");
  },
  // Starts it. replace_running: the name once more, while its machine may still run.
  startBringBack: (id: string, json: { slug: string; replace_running: string; machine_broken: boolean }) =>
    adminReq<{ stamp: string; step: string; detail: string }>(`/onecamp/admin/instance/${encodeURIComponent(id)}/bring-back`, { method: "POST", json }),
  // The payments a bank asked back. null: a store that has no such list yet.
  async disputes(): Promise<AdminDispute[] | null> {
    const res = await adminFetch("/onecamp/admin/disputes");
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(await refusal(res, "Could not read the disputes."));
    return ((await res.json()) as { data?: AdminDispute[] | null }).data ?? [];
  },
  // Lets go of the customer a dispute holds. words is what the store did, in full.
  releaseDispute: (id: string) =>
    adminReq<{ who: string; held: boolean; words: string }>(`/onecamp/admin/disputes/${encodeURIComponent(id)}/release`, { method: "POST" }),
  // Re-enters installs a restart left mid-flight.
  recoverInstances: () => adminReq<{ recovered: number }>("/onecamp/admin/instances/recover", { method: "POST" }),
  // The latest walk of the buyer's path, or null.
  lastJourney: () => adminReq<JourneyReport | null>("/onecamp/admin/journey"),
  // Erases a workspace now; confirm is its address, which the backend checks. Back comes what was done, in the backend's words.
  async terminateInstance(id: string, confirm: string): Promise<string> {
    const res = await adminFetch(`/onecamp/admin/instance/${encodeURIComponent(id)}/terminate`, { method: "POST", json: { confirm } });
    const data = (await res.json().catch(() => ({}))) as { msg?: string };
    if (!res.ok) throw new Error(data?.msg || `Request failed (${res.status})`);
    return data?.msg || "Workspace ended.";
  },
  async verify(token: string): Promise<boolean> {
    const res = await fetch(`${site.backendUrl}/onecamp/admin/whoami`, {
      headers: { "X-Admin-Token": token },
    });
    if (res.status !== 404) return res.ok;
    const old = await fetch(`${site.backendUrl}/onecamp/admin/config`, {
      headers: { "X-Admin-Token": token },
    });
    return old.ok;
  },
  // Subscriptions with each customer's email, which the list carries; a
  // backend that does not send it has its customers looked up, as before.
  async subscriptionsWithEmails(): Promise<Subscription[]> {
    const subs = await adminGet<{ data: Subscription[] }>("/onecamp/admin/subscriptions").then((d) => d.data ?? []);
    if (subs.every((s) => s.customer_email)) return subs;
    const custs = await adminGet<{ data: Customer[] }>("/onecamp/admin/customers").then((d) => d.data ?? []);
    const emailById = new Map(custs.map((c) => [c.id, c.email]));
    return subs.map((s) => ({ ...s, customer_email: s.customer_email || emailById.get(s.customer_id) || "" }));
  },
  orders: () => adminGet<{ data: Order[] }>("/onecamp/admin/orders").then((d) => d.data ?? []),
  customers: () => adminGet<{ data: Customer[] }>("/onecamp/admin/customers").then((d) => d.data ?? []),
  subscriptions: () => adminGet<{ data: Subscription[] }>("/onecamp/admin/subscriptions").then((d) => d.data ?? []),
  invoices: () => adminGet<{ data: Invoice[] }>("/onecamp/admin/invoices").then((d) => d.data ?? []),
  config: () => adminGet<{ data: Record<string, string> }>("/onecamp/admin/config").then((d) => d.data ?? {}),
  async setConfig(key: string, value: string): Promise<void> {
    const res = await adminFetch(`/onecamp/admin/config`, { method: "POST", json: { key, value } });
    if (!res.ok) throw new Error(`Failed to save ${key}`);
  },
  invoiceCsvUrl: () => `${site.backendUrl}/onecamp/admin/invoices.csv`,
  invoicePdfUrl: (id: string) => `${site.backendUrl}/onecamp/admin/invoice/${id}/pdf`,

  // ---- GSTR-1 (Path A: GSTN offline JSON for portal upload) ----
  gstr1Summary: (year: number, month: number) =>
    adminGet<{ data: GSTR1Summary; exceptions: GSTR1Exception[] }>(
      `/onecamp/admin/gstr1/summary?year=${year}&month=${month}`,
    ).then((d) => ({ summary: d.data, exceptions: d.exceptions ?? [] })),
  gstr1JsonUrl: (year: number, month: number) =>
    `${site.backendUrl}/onecamp/admin/gstr1.json?year=${year}&month=${month}`,

  // ---- GSTR-3B (monthly summary-and-pay; outward auto, ITC/RCM entered) ----
  gstr3bSummary: (year: number, month: number, manual: GSTR3BManual = {}) =>
    adminGet<{ data: GSTR3BSummary; reconciliation: GSTR3BRecon }>(
      `/onecamp/admin/gstr3b/summary?year=${year}&month=${month}${gstr3bManualQuery(manual)}`,
    ).then((d) => ({ summary: d.data, recon: d.reconciliation })),
  gstr3bJsonUrl: (year: number, month: number, manual: GSTR3BManual = {}) =>
    `${site.backendUrl}/onecamp/admin/gstr3b.json?year=${year}&month=${month}${gstr3bManualQuery(manual)}`,

  // ---- GST filing tracker (due returns + filed acknowledgements) ----
  gstFilings: (fy?: number) =>
    adminGet<{ fy_start: number; data: GSTFilingMonth[] }>(
      `/onecamp/admin/gst-filings${fy ? `?fy=${fy}` : ""}`,
    ).then((d) => ({ fyStart: d.fy_start, months: d.data ?? [] })),
  async markGSTFiled(payload: MarkFiledPayload): Promise<string> {
    const res = await adminFetch(`/onecamp/admin/gst-filings`, { method: "POST", json: payload });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as { msg?: string })?.msg || "Failed to mark filed");
    return (data as { msg?: string })?.msg || "Marked filed";
  },
  async unmarkGSTFiled(returnType: string, year: number, month: number): Promise<void> {
    const res = await adminFetch(`/onecamp/admin/gst-filings?return_type=${encodeURIComponent(returnType)}&year=${year}&month=${month}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Failed to unmark filing");
  },

  // ---- Credit notes (GST CDN: refunds / cancellations / price revisions) ----
  creditNotes: () =>
    adminGet<{ data: CreditNote[] }>("/onecamp/admin/credit-notes").then((d) => d.data ?? []),
  async createCreditNote(payload: CreditNotePayload): Promise<CreditNote> {
    const res = await adminFetch(`/onecamp/admin/credit-note`, { method: "POST", json: payload });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as { msg?: string })?.msg || "Failed to issue credit note");
    return (data as { data: CreditNote }).data;
  },

  // ---- Delete (admin cleanup of test data) ----
  async deleteOrder(id: string): Promise<void> {
    const res = await adminFetch(`/onecamp/admin/order/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error(await refusal(res, "Failed to delete order"));
  },
  // Transactional email that has been attempted, with what happened. Answers
  // "did that customer get their licence key", which before the outbox could
  // only be answered by grepping a log.
  async listEmails(status?: OutboxStatus): Promise<{ emails: OutboxEmail[]; counts: Record<string, number> }> {
    const q = status ? `?status=${encodeURIComponent(status)}` : "";
    const res = await adminFetch(`/onecamp/admin/emails${q}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as { msg?: string })?.msg || "Failed to load emails");
    const d = (data as { data?: { emails?: OutboxEmail[]; counts?: Record<string, number> } })?.data;
    return { emails: d?.emails || [], counts: d?.counts || {} };
  },
  async resendEmail(id: string): Promise<string> {
    const res = await adminFetch(`/onecamp/admin/emails/${id}/resend`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as { msg?: string })?.msg || "Failed to queue the resend");
    return (data as { msg?: string })?.msg || "Queued";
  },
  async refundOrder(id: string): Promise<string> {
    const res = await adminFetch(`/onecamp/admin/order/${id}/refund`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as { msg?: string })?.msg || "Failed to mark refunded");
    return (data as { msg?: string })?.msg || "Marked refunded";
  },
  async revokeOrderLicense(id: string): Promise<void> {
    const res = await adminFetch(`/onecamp/admin/order/${id}/revoke-license`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as { msg?: string })?.msg || "Failed to revoke license");
  },
  async cancelSubscription(id: string): Promise<void> {
    const res = await adminFetch(`/onecamp/admin/subscription/${id}/cancel`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as { msg?: string })?.msg || "Failed to cancel subscription");
  },
  async deleteCustomer(id: string): Promise<void> {
    const res = await adminFetch(`/onecamp/admin/customer/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error(await refusal(res, "Failed to delete customer"));
  },
  async updateCustomerName(id: string, name: string): Promise<Customer> {
    const res = await adminFetch(`/onecamp/admin/customer/${id}`, { method: "PUT", json: { name } });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as { msg?: string })?.msg || "Failed to update customer");
    return (data as { data: Customer }).data;
  },

  /**
   * Move a customer, and every workspace they own, to a new address.
   *
   * The case no reset can reach: on a managed workspace the customer's address is
   * also their admin login, so a lost mailbox loses both at once. `confirmCurrent`
   * is the current address typed out, which guards against acting on the wrong row.
   */
  async changeCustomerEmail(id: string, newEmail: string, confirmCurrent: string): Promise<EmailChangeResult> {
    const res = await adminFetch(`/onecamp/admin/customer/${id}/email`, { method: "PUT", json: { new_email: newEmail, confirm_current: confirmCurrent } });
    const data = (await res.json().catch(() => ({}))) as { msg?: string; data?: EmailChangeResult };
    if (!res.ok) throw new Error(data?.msg || "Could not change the address");
    if (!data?.data) throw new Error("The address changed but the server returned nothing to show");
    return data.data;
  },

  // ---- Analytics + earnings ----
  visitStats: (from?: string, to?: string) =>
    adminGet<{ data: VisitStats }>(`/onecamp/admin/visits${rangeQuery(from, to)}`).then((d) => d.data),
  /** The operator's own browsers, whose visits every report leaves out. */
  excludedBrowsers: () => adminGet<{ data: ExcludedBrowser[] }>("/onecamp/admin/visits/excluded").then((d) => d.data ?? []),
  excludeBrowser: async (visitorId: string, label: string): Promise<ExcludedBrowser[]> => {
    const res = await adminFetch(`/onecamp/admin/visits/excluded`, { method: "POST", json: { visitor_id: visitorId, label } });
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    return ((await res.json()) as { data: ExcludedBrowser[] }).data ?? [];
  },
  includeBrowser: async (visitorId: string): Promise<ExcludedBrowser[]> => {
    const res = await adminFetch(`/onecamp/admin/visits/excluded/${encodeURIComponent(visitorId)}`, { method: "DELETE" });
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    return ((await res.json()) as { data: ExcludedBrowser[] }).data ?? [];
  },
  earnings: (from?: string, to?: string) =>
    adminGet<{ data: EarningsSummary }>(`/onecamp/admin/earnings${rangeQuery(from, to)}`).then((d) => d.data),
  taxPayments: () => adminGet<{ data: TaxPayment[] }>("/onecamp/admin/tax-payments").then((d) => d.data ?? []),
  async createTaxPayment(payload: TaxPaymentPayload): Promise<TaxPayment> {
    const res = await adminFetch(`/onecamp/admin/tax-payments`, { method: "POST", json: payload });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as { msg?: string })?.msg || "Failed to add payment");
    return (data as { data: TaxPayment }).data;
  },
  async deleteTaxPayment(id: string): Promise<void> {
    const res = await adminFetch(`/onecamp/admin/tax-payments/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Failed to delete payment");
  },

  // ---- Blog CMS ----
  blogList: () => adminGet<{ data: AdminBlogPost[] }>("/onecamp/admin/blog").then((d) => d.data ?? []),

  /** Posts the configured Jekyll repository holds, newest first. */
  blogImportAvailable: () =>
    adminGet<{ data: BlogImportCandidate[]; source: BlogImportSource }>("/onecamp/admin/blog/import"),

  /**
   * Import the selected posts.
   *
   * Sends repository PATHS, never URLs: the server composes every outbound
   * request against its own host allowlist, so there is no way for this call to
   * point it somewhere else.
   */
  async blogImportRun(req: BlogImportRequest): Promise<BlogImportResult> {
    const res = await adminFetch(`/onecamp/admin/blog/import`, { method: "POST", json: req });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json?.msg || "Import failed");
    return { results: json.data ?? [], summary: json.summary ?? {} };
  },
  blogGet: (id: string) => adminGet<{ data: AdminBlogPost }>(`/onecamp/admin/blog/${id}`).then((d) => d.data),
  async blogCreate(payload: BlogPostPayload): Promise<AdminBlogPost> {
    const res = await adminFetch(`/onecamp/admin/blog`, { method: "POST", json: payload });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as { msg?: string })?.msg || "Failed to create post");
    return (data as { data: AdminBlogPost }).data;
  },
  async blogUpdate(id: string, payload: BlogPostPayload): Promise<AdminBlogPost> {
    const res = await adminFetch(`/onecamp/admin/blog/${id}`, { method: "PUT", json: payload });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as { msg?: string })?.msg || "Failed to update post");
    return (data as { data: AdminBlogPost }).data;
  },
  async blogDelete(id: string): Promise<void> {
    const res = await adminFetch(`/onecamp/admin/blog/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Failed to delete post");
  },
  async blogUpload(file: File): Promise<{ url: string }> {
    const form = new FormData();
    form.append("file", file);
    const res = await adminFetch(`/onecamp/admin/blog/media`, { method: "POST", body: form });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as { msg?: string })?.msg || "Upload failed");
    return (data as { data: { url: string } }).data;
  },

  // ---- Docs CMS ----
  docList: () => adminGet<{ data: AdminDoc[] }>("/onecamp/admin/docs").then((d) => d.data ?? []),
  docGet: (id: string) => adminGet<{ data: AdminDoc }>(`/onecamp/admin/docs/${id}`).then((d) => d.data),
  async docCreate(payload: DocPayload): Promise<AdminDoc> {
    const res = await adminFetch(`/onecamp/admin/docs`, { method: "POST", json: payload });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as { msg?: string })?.msg || "Failed to create doc");
    return (data as { data: AdminDoc }).data;
  },
  async docUpdate(id: string, payload: DocPayload): Promise<AdminDoc> {
    const res = await adminFetch(`/onecamp/admin/docs/${id}`, { method: "PUT", json: payload });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as { msg?: string })?.msg || "Failed to update doc");
    return (data as { data: AdminDoc }).data;
  },
  async docDelete(id: string): Promise<void> {
    const res = await adminFetch(`/onecamp/admin/docs/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Failed to delete doc");
  },

  // ---- Announcements (broadcast) ----
  announcements: () => adminGet<{ data: Announcement[] }>("/onecamp/admin/announcements").then((d) => d.data ?? []),
  async createAnnouncement(payload: { title: string; preheader: string; body: string; media_url: string }): Promise<Announcement> {
    const res = await adminFetch(`/onecamp/admin/announcements`, { method: "POST", json: payload });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as { msg?: string })?.msg || "Failed to create");
    return (data as { data: Announcement }).data;
  },
  async updateAnnouncement(id: string, payload: { title: string; preheader: string; body: string; media_url: string }): Promise<Announcement> {
    const res = await adminFetch(`/onecamp/admin/announcements/${id}`, { method: "PUT", json: payload });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as { msg?: string })?.msg || "Failed to update");
    return (data as { data: Announcement }).data;
  },
  async sendAnnouncement(id: string): Promise<string> {
    const res = await adminFetch(`/onecamp/admin/announcements/${id}/send`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as { msg?: string })?.msg || "Failed to send");
    return (data as { msg?: string })?.msg || "Broadcast started";
  },
  async testAnnouncement(id: string, email: string): Promise<string> {
    const res = await adminFetch(`/onecamp/admin/announcements/${id}/test`, { method: "POST", json: { email } });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as { msg?: string })?.msg || "Failed to send test");
    return (data as { msg?: string })?.msg || "Test sent";
  },
  async deleteAnnouncement(id: string): Promise<void> {
    const res = await adminFetch(`/onecamp/admin/announcements/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Failed to delete");
  },

  // ---- Gift (comp a license or Cloud months) ----
  async gift(payload: { email: string; name: string; kind: "license" | "subscription"; months?: number }): Promise<GiftResult> {
    const res = await adminFetch(`/onecamp/admin/gift`, { method: "POST", json: payload });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as { msg?: string })?.msg || "Failed to gift");
    return (data as { data: GiftResult }).data;
  },
};

// Helper for authenticated file downloads (CSV/PDF) - fetch with token then
// trigger a blob download (the endpoints require the X-Admin-Token header).
export async function downloadWithToken(url: string, filename: string) {
  const res = await fetch(url, { headers: { "X-Admin-Token": getToken() } });
  if (!res.ok) throw new Error("download failed");
  const blob = await res.blob();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(a.href);
}
