import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AccountDashboard } from "@/components/account/AccountDashboard";
import { AccountLogin } from "@/components/account/AccountLogin";
import { WorkspaceSection } from "@/components/account/WorkspaceSection";
import { PEOPLE } from "@/lib/freePlan";
import { defaultPricing } from "@/lib/pricing";
import type { PortalInstance, PortalOverview, PortalSubscription } from "@/lib/portalApi";

const overview: PortalOverview = {
  customer: {
    id: "c", email: "meera@example.com", name: "Meera Iyer", gstin: "", phone: "", address_line: "", city: "",
    state: "", state_code: "", country: "India", created_at: "2026-07-14T09:12:00Z",
  },
  licenses: [{ key: "3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b", product_type: "license", plan_code: "onecamp_lifetime", install_cmd: "/bin/bash -c x", issued_at: "2026-07-14T09:20:00Z" }],
  order_count: 1,
  invoice_count: 1,
  subscriptions: [],
};

const source = (f: string) => readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/[^\n]*/g, "$1");

describe("the account page", () => {
  it("arrives in one piece: the frame holds the window while the overview and the workspaces load together", () => {
    const page = source("app/account/page.tsx");
    expect(page).toContain("min-h-[calc(100dvh-3.5rem)]");
    // The workspaces are asked for before the overview is awaited, not after it has drawn.
    expect(page.indexOf("portalApi.instances()")).toBeGreaterThan(-1);
    expect(page.indexOf("portalApi.instances()")).toBeLessThan(page.indexOf("await portalApi.me()"));
    expect(page).toContain("instances={state.instances}");
  });

  it("has real tabs, kept in the address", () => {
    const html = renderToString(<AccountDashboard overview={overview} instances={[]} onLogout={() => {}} onReload={() => {}} />);
    expect(html).toContain('role="tablist"');
    expect(html.match(/role="tab"/g)).toHaveLength(4);
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain('role="tabpanel"');
    expect(source("components/account/AccountDashboard.tsx")).toContain('url.searchParams.set("tab", next)');
  });

  it("opens on three hued tiles: licences, invoices and Cloud", () => {
    const html = renderToString(<AccountDashboard overview={overview} instances={[]} onLogout={() => {}} onReload={() => {}} />);
    for (const hue of ["hue-sun", "hue-sky", "hue-lake"]) expect(html).toContain(hue);
    expect(html).toContain("1 licence");
    expect(html).toContain("Not subscribed");

    // Whose order is a workspace waits for no licence key; whose payment hasn't reached us may.
    const bought = (subscriptions: PortalSubscription[]) =>
      renderToString(<AccountDashboard overview={{ ...overview, licenses: [], subscriptions }} instances={[]} onLogout={() => {}} onReload={() => {}} />);
    const cloud = { id: "s", plan_code: "onecamp_cloud_team", label: "Team, monthly", status: "active" } as PortalSubscription;
    expect(bought([])).toContain("No licences yet");
    expect(bought([cloud])).not.toMatch(/No licences yet|Your licences|once a payment is processed/);
    expect(bought([cloud])).toContain("1 invoice");
  });

  it("shows a licence key in the text colour, not the accent, which marks only what can be pressed", () => {
    const html = renderToString(<AccountDashboard overview={overview} instances={[]} onLogout={() => {}} onReload={() => {}} />);
    const key = html.slice(html.lastIndexOf("<code", html.indexOf("3f2b8c1e")), html.indexOf("3f2b8c1e"));
    expect(key).not.toContain("brand");
  });

  it("says what went wrong beside it, never in a browser alert, and shows a status as a dot and its word", () => {
    const dir = "components/account";
    for (const f of readdirSync(dir).filter((n) => n.endsWith(".tsx") && !n.includes(".test."))) {
      const src = source(join(dir, f));
      expect(src, f).not.toContain("window.alert");
      // Pills are gone: rounded-full is for the status dot alone.
      for (const m of src.matchAll(/className=\{?[`"][^`"]*rounded-full[^`"]*[`"]/g)) expect(m[0], f).toContain("size-2");
    }
  });

  it("lets the sign-in button be pressed with an empty field, and puts the cursor in it only on a computer", () => {
    const html = renderToString(<AccountLogin onSignedIn={() => {}} />);
    expect(html).not.toContain("autofocus");
    expect(html).not.toMatch(/<button[^>]*disabled=""[^>]*>Email me a code/);
    expect(source("components/account/AccountLogin.tsx")).toContain('matchMedia("(pointer: fine)")');
  });

  // On a wide screen the form had the page to itself, a small card in the
  // top left and the rest empty; the welcome spot sits opposite, as the error
  // spot does on the 404. On a phone "Use a different email" was a 20 px line.
  // Design v3 (site.md AC1): a centred auth card on a soft camp canvas,
  // so the page round the form is a designed ground, not empty space.
  it("sets the form in an auth card on a soft canvas, and keeps its links in reach on a phone", () => {
    const html = renderToString(<AccountLogin onSignedIn={() => {}} />);
    expect(html).toMatch(/class="camp-canvas[^"]*"[^>]*data-soft=""/);
    expect(html).toMatch(/max-w-\[440px\] rounded-2xl bg-card p-6 shadow-e2/);
    expect(html).not.toMatch(/create account|sign up/i);
    expect(source("components/account/AccountLogin.tsx")).toContain('className="min-h-11 w-full text-center text-small');
    // The nav marks Sign in as the page you are on, there as in the phone menu.
    expect(source("components/site/Nav.tsx")).toContain('<NavLink href="/account">Sign in</NavLink>');
  });
});

it("keeps the invoices table's scroll box a containing block, so its hidden header label cannot widen the page", () => {
  // The "Download" column's sr-only label is absolutely positioned; without a
  // positioned ancestor inside the scroll box it escaped it and made the page
  // 429 px wide on a 390 px phone.
  expect(source("components/account/AccountDashboard.tsx")).toContain('className="relative hidden overflow-x-auto rounded-2xl bg-card shadow-e1 sm:block"');
});

it("lists invoices on a phone with each one's download in reach, and keeps the table for wider screens", () => {
  // In the table, a 390 px phone showed three lines a row and the download
  // button off the right edge of the screen.
  const tab = source("components/account/AccountDashboard.tsx");
  const body = tab.slice(tab.indexOf("function InvoicesTab"), tab.indexOf("function planCodeFor"));
  const list = body.slice(body.indexOf("<ul"), body.indexOf("</ul>"));
  expect(list).toContain("sm:hidden");
  for (const piece of ["{inv.invoice_no}", "formatDate(inv.issued_at)", "gst(inv)", "formatINR(inv.gross_amount)", "downloadButton(inv)", "failed(inv)"]) {
    expect(list).toContain(piece);
  }
  // "GST" stays with its figure when the line wraps on a 360 px phone.
  expect(list).toContain('{"\\u00a0· GST\\u00a0"}{gst(inv)}');
  expect(body).toMatch(/className="relative hidden [^"]*sm:block"[\s\S]*<table/);
});

describe("the workspace card past the number its plan is sized for", () => {
  const sub = (plan_code: string, switch_options: string[]): PortalSubscription => ({
    id: "s1", plan_code, switch_options, status: "active", seats: 0, next_due_date: null, cancel_at_period_end: false,
    can_cancel: true, created_at: "2026-09-01T00:00:00Z",
  });
  const live = (size: string, included: number, used: number): PortalInstance => ({
    id: "i1", address: "camp.example.com", state: "live", status: "Live", needs_name: false, region: "in", tier: size,
    edition: "", has_ai: false, working: false, terminal: false, seats_used: used, seats_included: included, size,
    backups_nightly: false, offsite_configured: false, storage_addon_gb: 0, storage_addon_state: "",
  });
  const card = (subs: PortalSubscription[], inst: PortalInstance) =>
    renderToString(<WorkspaceSection onReload={() => {}} subscriptions={subs} initial={[inst]} />).replace(/<!-- -->/g, "");
  const { cloud_seats: team, business_seats: business } = defaultPricing;

  it("on Team, the first paint stops at the plan's own number: no Business size or link before the pricing answer, never a dead-end \"get in touch\"", () => {
    // The answer arriving, and the link it brings, is the jsdom case in confirmSheet.test.tsx.
    const html = card([sub("onecamp_cloud_team", ["business"])], live("team", team, team + 2));
    expect(html).toContain(`Your plan is ${PEOPLE.cloud(team)}.`);
    expect(html).not.toContain("Business is");
    expect(html).not.toContain('href="?tab=subscription"');
    expect(html.toLowerCase()).not.toContain("get in touch");
  });

  it("on Business, says get in touch as a link to the support address the footer names; any plan says when its money goes back", () => {
    const html = card([sub("onecamp_cloud_business", ["monthly"])], live("business", business, business + 2));
    expect(html).toMatch(/<a [^>]*href="mailto:support@onemana\.dev[^"]*"[^>]*>Get in touch about a larger workspace<\/a>/);
    expect(source("components/site/Footer.tsx")).toContain("mailto:support@onemana.dev");

    // No server yet: the day the money goes back; none in time: that it has, and a way to order again.
    const waiting = { ...live("team", team, 0), state: "awaiting_hardware", status: "Waiting for a server", working: true };
    const ended = { ...waiting, state: "terminated", status: "Ended", working: false, terminal: true };
    const says = (money_back: PortalSubscription["money_back"], inst: PortalInstance, plan = "onecamp_cloud_team") =>
      card([{ ...sub(plan, []), status: inst.terminal ? "cancelled" : "active", money_back }], inst).replace(/&#x27;/g, "'");
    const back = { sum: 999900, currency: "INR", by: "2027-01-01T06:30:00Z" };
    const after = "Your bank usually shows it within 5 to 7 working days. The subscription for that order has ended and nothing more is charged for it.";
    const due = says({ ...back, state: "due" }, waiting);
    expect(due).toContain("If your server isn't ready by 1 Jan 2027, we send back everything you paid. You don't have to ask.");
    expect(due).not.toMatch(/Order again|Your order of/);
    // The day is over and its set-up still runs: the policy's one more day, until the store says how it went.
    const lastDay = "e're setting up your server right now. If it isn't ready within one more day, we send back everything you paid.";
    expect(says({ state: "due" }, waiting)).toContain(`W${lastDay}`);
    // The day is over and it has been ended, but the money hasn't left yet.
    expect(says({ state: "due" }, ended)).toContain("No working server came in time, so we're sending back everything you paid. You don't have to ask.");
    const sent = says({ ...back, state: "sent" }, ended, "onecamp_cloud_team_yearly");
    expect(sent).toContain(`No working server came in time, so we've sent your money back (₹9,999). ${after}`);
    expect(sent).toMatch(/<a [^>]*href="\/buy\?plan=cloud&amp;billing=yearly"[^>]*>Order again<\/a>/);
    expect(says({ ...back, sum: 10950, currency: "USD", state: "done", at: "2027-01-01T06:30:00Z" }, ended)).toContain(`No working server came in time, so we sent your money back ($109.50) on 1 Jan 2027. ${after}`);
    expect(says({ ...back, state: "sent", at: "2027-01-01T06:30:00Z" }, ended)).toContain(`so we sent your money back (₹9,999) on 1 Jan 2027. ${after}`);
    // Two that both went back: each has its line, and only the newest the way to order again.
    const twice = [["onecamp_cloud_team", "2026-12-01T09:00:00Z"], ["onecamp_cloud_business", "2026-12-20T09:00:00Z"], ["onecamp_cloud_team_yearly", "2026-12-10T09:00:00Z"]].map(
      ([plan, created_at], i): PortalSubscription => ({ ...sub(plan, []), id: `s${i}`, created_at, status: "cancelled", money_back: { ...back, state: "done" } }));
    expect(card(twice, ended).match(/sent your money back \(₹9,999\)/g)).toHaveLength(3);
    expect(card(twice, ended).match(/<a [^>]*>Order again/g)).toEqual([expect.stringMatching(/(?=.*size=business")(?=.*ui-btn-primary)/)]);
    // More than one order: each sentence begins with its own order's day, beside a workspace that runs or waits too.
    for (const day of ["1 Dec 2026", "20 Dec 2026", "10 Dec 2026"]) expect(card(twice, ended)).toContain(`Your order of ${day}: no working server came in time`);
    const next: PortalSubscription = { ...sub("onecamp_cloud_team", []), id: "s9", created_at: "2026-12-25T09:00:00Z" };
    const running = card([next, twice[0]], live("team", team, 1)).replace(/&#x27;/g, "'");
    expect(running).toContain(`Your order of 1 Dec 2026: no working server came in time, so we've sent your money back (₹9,999). ${after}`);
    expect(running).not.toMatch(/Order again|Your order of 25 Dec/);
    const both = card([{ ...next, money_back: { state: "due" } }, { ...twice[0], money_back: { state: "due" } }], waiting).replace(/&#x27;/g, "'");
    expect(both).toContain(`Your order of 25 Dec 2026: w${lastDay}`);
    expect(both).toContain("Your order of 1 Dec 2026: no working server came in time, so we're sending back everything you paid.");
    for (const [m, inst] of [[undefined, waiting], [undefined, ended], [{ ...back, state: "later" }, ended], [{ ...back, state: "later" }, waiting]] as const) {
      expect(says(m, inst)).not.toMatch(/sen(d|t|ding) (your money )?back|Order again/);
    }
  });
});
