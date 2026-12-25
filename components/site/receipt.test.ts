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
    const wait = (run: number, step: Step, sentence: string, state = "waiting") => ({
      state,
      sentence,
      steps: names.map((name, i) => (i < run ? { name, state: "done", at: at(14, 2) } : i > run ? { name, state: "todo" } : { name, state: "now", ...step })),
    });
    const says = (read: unknown, away = false) =>
      renderToString(createElement(SetupView, { read: read as never, away, asked: new Date(2026, 11, 25, 15, 59), now, locale: "en-GB" }))
        .replace(/<!-- -->/g, "").replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();

    const close = "You can close this page: we email you when your workspace is ready.";
    const help = "Something not right? Write to support@onemana.dev";
    const rows: [string, string, string[], string[]?][] = [
      ["in time", says(wait(2, { name: "Your server is on its way", since: at(14, 6), latest: at(15, 0, 26) }, close)),
        ["Your workspace is being set up", `Step 3 of 5. ${close}`, "Today, 14:02", "Since 14:06 today. If it isn't done by 15:00 tomorrow, we write to you.", "While you wait", "Go to your account", "Last checked at 15:59. This page checks again every 15 seconds."], [help]],
      ["in time, with the day it arrives by", says(wait(2, { since: at(14, 6), latest: at(15, 0, 28) }, `${close} Your server arrives by {latest} at the latest.`)),
        [`Step 3 of 5. ${close} Your server arrives by 15:00 on Mon 28 Dec at the latest.`], ["{"]],
      ["the last step, with the day it is ready by", says(wait(4, { since: at(15, 30), latest: at(9, 0, 26) }, `${close} Your workspace is ready by {latest} at the latest.`)),
        [`Step 5 of 5. ${close} Your workspace is ready by 9:00 tomorrow at the latest.`], ["{"]],
      ["a last day the store left out", says(wait(2, { since: at(14, 6) }, `${close} Your server arrives by {latest} at the latest.`)), [`Step 3 of 5. ${close} Go to`], ["{", "at the latest"]],
      ["measured", says(wait(3, { since: at(15, 0), latest: at(17, 0), usual_minutes: 38 }, close)),
        ["Usually about 40 minutes. If it isn't done by 17:00 today, we write to you."]],
      ["nobody paid yet", says(wait(0, { since: at(15, 50), latest: at(16, 25) }, "Your payment shows here as soon as we hear of it, usually within a minute.")),
        ["Waiting for your payment Step 1 of 5.", "Since 15:50 today."], ["we write to you", "16:25", "being set up"]],
      ["late", says(wait(2, { state: "late", since: at(14, 6, 24), latest: at(15), told: at(15), next: at(15, 0, 26) }, "This takes longer than we said. We wrote to you at {told}, and write again by {next} if it isn't done.")),
        ["We wrote to you at 15:00 today, and write again by 15:00 tomorrow if it isn't done.", "Since 14:06 yesterday. Later than we said.", help, "While you wait"], ["If it isn't done by", "{"]],
      ["late, and the sentence gives no time: the page adds none", says(wait(2, { state: "late", since: at(14, 6), latest: at(15), next: at(15, 0, 28) }, "This takes longer than we said. We are writing to you about it.")),
        ["We are writing to you about it."], ["28 Dec", "again by"]],
      ["a time the store left out", says(wait(3, { state: "person" }, "This needs a person now. Our team was told at {told}.")), ["Step 4 of 5. This needs a person now.", "With our team."], ["{", "told at"]],
      ["tried again", says(wait(3, { state: "retry", since: at(15), latest: at(17), again: at(16, 20) }, "One step didn't work the first time. We try it again by ourselves at {again}.")),
        ["We try it again by ourselves at 16:20 today.", "Since 15:00 today. Being tried again. If it isn't done by 17:00 today, we write to you."]],
      ["a person", says(wait(3, { state: "person", told: at(14, 20), next: at(14, 20, 26) }, "This needs a person now. Our team was told at {told}. We write to you by {next}.")),
        ["Our team was told at 14:20 today. We write to you by 14:20 tomorrow.", help], ["If it isn't done by"]],
      ["none is to be had", says(wait(1, { state: "waiting", since: at(14, 2), told: at(14, 8), next: at(14, 8, 28) }, "We are waiting for a server like yours to be available. We order it the moment there is one, and write to you again by {next}.")),
        ["write to you again by 14:08 on Mon 28 Dec.", "Since 14:02 today. Waiting for a server."]],
      ["a state it doesn't know is one that runs", says(wait(2, { state: "resting", since: at(14, 6), latest: at(15, 0, 26) }, close)), ["Step 3 of 5.", "Since 14:06 today. If it isn't done by 15:00 tomorrow, we write to you."]],
      ["held", says(wait(1, { state: "held" }, "This order is on hold for now. We wrote to the person who placed it.")), ["Your order is on hold Step 2 of 5. This order is on hold for now.", "On hold.", "We wrote to the person who placed it.", help], ["bank", "dispute", "Since", "being set up", "While you wait"]],
      ["the address is missing", says(wait(2, { state: "yours", since: at(14, 6) }, "A server is ready for you. Choose your workspace's address on your account page, and we set it up.")), ["Choose your address Step 3 of 5. A server is ready for you.", "Waiting for you.", "Choose your address. A server is ready for you."], ["Go to your account", "While you wait", "being set up"]],
      ["the address is asked for while it runs", says(wait(1, { since: at(14, 2) }, "Choose your workspace's address on your account page while you wait: we can set the server up once it has one.")), ["Go to your account", "While you wait"], ["Choose your address"]],
      ["ended", says(wait(2, { state: "stopped" }, "This order has ended before the workspace was open.", "ended")),
        ["This order has ended This order has ended before the workspace was open.", "Go to your account", "Your server is ordered", help], ["Your server has arrived", "Step 3 of 5", "checks again", "While you wait", "being set up", "OneCamp is installed", "Checked and open"]],
      ["open", says({ state: "open", steps: names.map((name) => ({ name, state: "done", at: at(15, 40) })), sentence: "Your workspace is open. The link to choose a password is in the mail to the person who bought it." }),
        ["Your workspace is ready Your workspace is open. The link to choose a password is in the mail to the person who bought it.", "Go to your account No mail? You can ask for a new link on your account page."], ["checks again", "While you wait", help]],
      ["it was open, and has ended", says({ state: "ended", steps: names.map((name) => ({ name, state: "done" })), sentence: "This workspace has ended." }), ["Your workspace has ended This workspace has ended.", help], ["is open", "is ready", "checks again", "No mail?"]],
      ["ended before anything was paid", says(wait(0, { state: "stopped" }, "This order has ended before the workspace was open.", "ended")), ["This order has ended", help], ["Payment received"]],
      ["only its state says it is open, never its sentence", says({ steps: names.map((name) => ({ name, state: "done" })), sentence: "Your workspace is open." }), ["Your workspace is open."], ["is ready"]],
      ["unknown, mistyped or over", says("gone"), ["This page isn't available", "Sign in"], ["Step"]],
      ["the store away, with an answer", says(wait(2, { since: at(14, 6) }, close), true), ["Step 3 of 5.", "We couldn't check just now. This is from 15:59, and we try again in a minute."]],
      ["the store away from the start", says(null, true), ["We can't look up your workspace just now. This page tries again in a minute."], ["Step"]],
    ];
    const { setupTitle, stepLine } = await import("@/lib/setup");
    const asks = wait(2, { state: "yours" }, "") as import("@/lib/setup").SetupAnswer;
    expect(setupTitle(asks), "the tab asks for the address too").toBe("Choose your address · OneCamp");
    expect(stepLine({ name: "", state: "done", at: at(14, 2) }, 1, now, "en-US"), "a time isn't broken before its PM").toBe("Today, 2:02\u00a0PM");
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
