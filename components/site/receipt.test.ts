import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// The receipt reads its query with the app router, which a string render has
// not mounted. A string render is also the one state a test can be sure of:
// the server has no purchase (its snapshot is null), as a tab that made none.
let query = new URLSearchParams();
vi.mock("next/navigation", () => ({ useSearchParams: () => query }));

import SuccessPage from "@/app/buy/success/page";

/**
 * The purchase receipt (/buy/success) in each of its states. It renders only
 * in the browser (it reads this tab's checkout), so these read its source.
 */
const page = readFileSync("app/buy/success/page.tsx", "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/[^\n]*/g, "$1");

describe("the receipt", () => {
  it("claims no payment when this tab made none: opened from a bookmark it says where the receipt is", () => {
    expect(page).toContain('"Your receipt is in your email"');
    expect(page).not.toContain("Payment successful");
  });

  // The checkout leaves the receipt on /buy/success?cloud=1 or ?pending=1, so
  // those are the addresses a bookmark, another tab or a shared link carries.
  // Without this tab's purchase they are direct visits like any other: no
  // thanks, no celebration, and no "Payment received" for a payment never seen.
  it("claims no payment for the checkout's own addresses either, when this tab made no purchase", () => {
    for (const q of ["", "pending=1", "cloud=1", "cloud=1&pending=1"]) {
      query = new URLSearchParams(q);
      const html = renderToString(createElement(SuccessPage));
      const text = html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ");
      expect(text, q).toContain("Your receipt is in your email");
      expect(text, q).not.toMatch(/Welcome to OneCamp Cloud|Payment received|Your licence is ready|Thank you for/);
      expect(html, q).not.toContain("animate-spark-out");
    }
    query = new URLSearchParams();
  });

  it("names each state for what it is, and so does the page that follows a workspace being set up", async () => {
    for (const title of ['"Welcome to OneCamp Cloud"', '"Payment received"', '"Your licence is ready"']) expect(page).toContain(title);

    const { SetupView } = await import("@/components/setup/SetupView");
    const now = new Date(2026, 11, 25, 16, 0);
    const at = (h: number, m = 0, day = 25) => new Date(2026, 11, day, h, m).toISOString();
    const names = ["Payment received", "Your server is ordered", "Your server has arrived", "OneCamp is installed", "Checked and open"];
    type Step = Partial<import("@/lib/setup").SetupStep>;
    // The step that runs, after those done at 14:02 and before those to come.
    const wait = (run: number, step: Step, sentence: string) => ({
      sentence,
      steps: names.map((name, i) => (i < run ? { name, state: "done", at: at(14, 2) } : i > run ? { name, state: "todo" } : { name, state: "now", ...step })),
    });
    const says = (read: unknown, away = false) =>
      renderToString(createElement(SetupView, { read: read as never, away, asked: new Date(2026, 11, 25, 15, 59), now, locale: "en-GB" }))
        .replace(/<!-- -->/g, "").replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();

    const close = "You can close this page: we email you when your workspace is ready.";
    const rows: [string, string, string[], string[]?][] = [
      ["in time", says(wait(2, { name: "Your server is on its way", since: at(14, 6), latest: at(15, 0, 26) }, close)),
        ["Your workspace is being set up", `Step 3 of 5. ${close}`, "Today, 14:02", "Since 14:06.", "We expect it by tomorrow, 15:00. If it isn't done by then, we write to you.", "Last checked at 15:59. This page checks again every 15 seconds."]],
      ["measured", says(wait(3, { since: at(15, 0), latest: at(17, 0), usual_minutes: 38 }, close)),
        ["Usually about 40 minutes. At the latest by today, 17:00."], ["We expect it by"]],
      ["nobody paid yet", says(wait(0, { since: at(15, 50), latest: at(16, 25) }, "Your payment shows here as soon as we hear of it, usually within a minute.")),
        ["Step 1 of 5.", "We expect it by today, 16:25."], ["we write to you"]],
      ["late", says(wait(2, { state: "late", since: at(14, 6, 24), latest: at(15), told: at(15), next: at(15, 0, 26) }, "This takes longer than we said. We wrote to you at {told}, and write again by {next} if it isn't done.")),
        ["We wrote to you at 15:00, and write again by tomorrow, 15:00 if it isn't done.", "Later than we said. Since yesterday, 14:06."], ["We expect it by", "{"]],
      ["late, and the sentence gives no time", says(wait(2, { state: "late", since: at(14, 6), latest: at(15), next: at(15, 0, 28) }, "This takes longer than we said. We are writing to you about it.")),
        ["We are writing to you about it. We write to you again by Mon 28 Dec, 15:00."]],
      ["a time the store left out", says(wait(3, { state: "person" }, "This needs a person now. Our team was told at {told}.")), ["Step 4 of 5. This needs a person now.", "With our team."], ["{", "told at"]],
      ["tried again", says(wait(3, { state: "retry", since: at(15), latest: at(17), again: at(16, 20) }, "One step didn't work the first time. We try it again by ourselves at {again}.")),
        ["We try it again by ourselves at 16:20.", "Being tried again. We expect it by today, 17:00."]],
      ["a person", says(wait(3, { state: "person", told: at(14, 20), next: at(14, 20, 26) }, "This needs a person now. Our team was told at {told}. We write to you again by {next}.")),
        ["Our team was told at 14:20. We write to you again by tomorrow, 14:20."], ["We expect it by"]],
      ["held", says(wait(1, { state: "held" }, "This order is on hold for now. We wrote to the person who placed it.")), ["On hold.", "We wrote to the person who placed it."], ["bank", "dispute", "Since"]],
      ["the address is missing", says(wait(2, { state: "yours", since: at(14, 6) }, "A server is ready for you. Choose your workspace's address on your account page, and we set it up.")), ["Waiting for you.", "Choose your address"]],
      ["ended", says(wait(2, { state: "stopped" }, "This order has ended before the workspace was open.")), ["This order has ended", "Ended here."], ["Step 3 of 5", "checks again", "While you wait"]],
      ["open", says({ steps: names.map((name) => ({ name, state: "done", at: at(15, 40) })), sentence: "Your workspace is open. The link to choose a password is in the mail to the person who bought it." }),
        ["Your workspace is open The link to choose a password is in the mail to the person who bought it.", "Go to your account"], ["checks again", "While you wait"]],
      ["it was open, and has ended", says({ steps: names.map((name) => ({ name, state: "done" })), sentence: "This workspace has ended." }), ["This workspace has ended."], ["is open", "checks again"]],
      ["unknown, mistyped or over", says("gone"), ["This page isn't available", "Sign in"], ["Step"]],
      ["the store away, with an answer", says(wait(2, { since: at(14, 6) }, close), true), ["Step 3 of 5.", "We couldn't check just now. This is from 15:59, and we try again every 15 seconds."]],
      ["the store away from the start", says(null, true), ["We can't read this just now.", "tries again every 15 seconds"], ["Step"]],
    ];
    for (const [state, text, told, not] of rows) {
      for (const words of told) expect(text, state).toContain(words);
      for (const words of not ?? []) expect(text, state).not.toContain(words);
      expect(text, state).not.toMatch(/!|please wait|Invalid Date|undefined/i);
    }
  });

  it("draws its mark from the camp hues, with no emoji and no exclamation marks", () => {
    expect(page).toContain("<Tile hue={mark.hue}");
    expect(page).not.toMatch(/[\u{1F300}-\u{1FAFF}☁✓]/u);
    expect(page).not.toMatch(/[a-z]!\s/i);
  });

  it("holds the window while it loads, so the footer does not jump when it appears", () => {
    expect(page).toContain('<Suspense fallback={<div className="min-h-[calc(100dvh-3.5rem)]"');
  });
});
