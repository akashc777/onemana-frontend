import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applyVerdict, getVisitorId, isInternal, markInternal, optedOut, referrerToSend, trackPageview } from "@/lib/track";

// What the browser keeps is decided by the server's answer to each pageview,
// and these are the only ways that answer may change storage.

let store: Map<string, string>;

beforeEach(() => {
  store = new Map();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  };
});

afterEach(() => {
  delete (globalThis as { localStorage?: unknown }).localStorage;
  delete (globalThis as { navigator?: unknown }).navigator;
});

describe("applyVerdict", () => {
  it("keeps the id the server issued", () => {
    applyVerdict({ store: true, visitor_id: "6f1c2a9e-1111-4222-8333-944455556666" });
    expect(getVisitorId()).toBe("6f1c2a9e-1111-4222-8333-944455556666");
  });

  it("deletes the id a visitor already held when told to keep none (EEA, UK)", () => {
    store.set("om_vid", "old-visitor-id");
    applyVerdict({ store: false });
    expect(getVisitorId()).toBe("");
  });

  it("changes nothing on an empty or malformed answer, and never stores a bad id", () => {
    store.set("om_vid", "kept-visitor-id");
    for (const body of [null, undefined, "", {}, { store: true }, { store: true, visitor_id: "<script>" }]) {
      applyVerdict(body);
    }
    expect(getVisitorId()).toBe("kept-visitor-id");
  });
});

describe("who is not tracked", () => {
  it("the operator's own browser, once marked", () => {
    expect(isInternal()).toBe(false);
    markInternal();
    expect(isInternal()).toBe(true);
  });

  it("a browser sending Global Privacy Control or Do Not Track, and a page whose address is a key", () => {
    // Whoever has /setup/<token> can open it, so neither the visit nor the page
    // it led to may carry it.
    const token = "abcdefghijklmnopqrstuvwxyz234567";
    const sent = vi.fn(async (_url: string, _init?: RequestInit) => new Response("{}"));
    vi.stubGlobal("fetch", sent);
    trackPageview(`/setup/${token}`);
    expect(sent).not.toHaveBeenCalled();
    trackPageview("/pricing");
    expect(sent.mock.calls.map(([, init]) => JSON.parse(String(init?.body)).path)).toEqual(["/pricing"]);
    vi.unstubAllGlobals();
    expect(referrerToSend(`https://onemana.dev/setup/${token}?x=1`)).toBe("https://onemana.dev/setup");
    expect(referrerToSend("https://example.com/setup-guide/slack")).toBe("https://example.com/setup-guide/slack");
    for (const nav of [{ globalPrivacyControl: true }, { doNotTrack: "1" }]) {
      Object.defineProperty(globalThis, "navigator", { value: nav, configurable: true });
      expect(optedOut()).toBe(true);
    }
    Object.defineProperty(globalThis, "navigator", { value: { doNotTrack: "0" }, configurable: true });
    expect(optedOut()).toBe(false);
  });
});
