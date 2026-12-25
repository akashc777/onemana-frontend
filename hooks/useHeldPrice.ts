"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useCloudPrice, useNow } from "@/hooks/useCloudPrice";
import { answers, askQuote, cloudLive, fetchQuote, notLoadedWords, quoteOutcome, type CloudChoice, type CloudPrice, type CloudQuote } from "@/lib/cloudPrice";
import { defaultPricing, fetchPricingClient, type Pricing } from "@/lib/pricing";

/** Where a tab keeps its quote, so a reload keeps the price. */
const KEPT = "cloud-quote";
/** A price with less than this left is asked for again before paying. */
const MARGIN_MS = 5000;

const good = (q: CloudQuote | null, c: CloudChoice): q is CloudQuote => !!q && answers(q, c) && Date.parse(q.held_until) - Date.now() > MARGIN_MS;

/**
 * The price a buyer pays on the checkout. Looking asks for the live price
 * only; beginning the form holds it for half an hour. Nobody pays a sum they
 * have not seen: when the held price has run out, or the store refuses it,
 * the new one goes through only if it is the same deal, and is otherwise
 * shown beside the old and waits for the buyer to accept it. `keep` holds the
 * quote over a reload of the page.
 */
export function useHeldPrice(choice: CloudChoice, onChoice: (c: CloudChoice) => void, first: CloudPrice | null, on: boolean, onFixed: (p: Pricing) => void, keep = true) {
  const live = useCloudPrice(choice, first, on);
  const now = useNow(10000);
  const [begun, setBegun] = useState(false);
  const [quote, setQuote] = useState<CloudQuote | null>(null);
  const [changed, setChanged] = useState<{ was: CloudPrice; now: CloudQuote } | null>(null);
  const [gone, setGone] = useState<CloudQuote | null>(null);
  const [checking, setChecking] = useState(false);
  const [failed, setFailed] = useState("");
  /** The store did not know the quote it was given, and this price was asked for after that. */
  const [again, setAgain] = useState(false);
  /** What the store said when it took no order for want of a server, until the buyer does something. */
  const [said, setSaid] = useState("");
  /** The answer that stood on the page when it said so: nothing in it is true any more. */
  const [dropped, setDropped] = useState<CloudPrice | null>(null);
  const asked = useRef("");
  const { people, region, period } = choice;
  const key = `${people}|${region}|${period}`;

  // A new choice drops what was held, asked or refused for the one before.
  useEffect(() => {
    asked.current = "";
    setChanged(null);
    setGone(null);
    setFailed("");
    setAgain(false);
    setSaid("");
    setQuote((q) => (q && answers(q, { people, region, period }) ? q : null));
  }, [people, region, period]);

  const mine = quote && answers(quote, choice) ? quote : null;
  const read = live.price === dropped ? null : live.price;
  const fresh = read && answers(read, choice) ? read : null;
  // A new price to accept is the page's price already: the sum above the question is never the old one.
  const price: CloudPrice | null = (changed && answers(changed.now, choice) ? changed.now : null) ?? mine ?? gone ?? fresh ?? (live.failed && !live.asking ? null : read);
  const settled = mine ?? fresh;
  // The page's own price may still be there to read, but the store did not confirm it: nothing is sold on it.
  const lost = failed || (mine ? "" : live.failed);

  /** Takes a quote against the price on the page: its id when it is the same deal, null when the buyer must look first. */
  const take = useCallback((q: CloudQuote | null, was: CloudPrice | null): string | null => {
    const outcome = quoteOutcome(was, q);
    setGone(outcome === "gone" ? q : null);
    setChanged(outcome === "changed" ? { was: was!, now: q! } : null);
    setQuote(outcome === "held" ? q : null);
    setAgain(false);
    return outcome === "held" ? q!.quote_id : null;
  }, []);

  // Once the buyer has begun, the price on the page is held as soon as it is here.
  useEffect(() => {
    if (!on || !begun || mine || changed || gone || !fresh?.price_paise || live.asking || asked.current === key) return;
    asked.current = key;
    askQuote({ people, region, period })
      .then((q) => {
        if (asked.current === key) take(q, fresh);
      })
      .catch(() => {}); // Nothing is held then; paying asks again and says so.
  }, [on, begun, mine, changed, gone, fresh, live.asking, key, people, region, period, take]);

  // A reload of the same link takes up the quote this tab holds.
  useEffect(() => {
    if (!on || !keep) return;
    try {
      const kept = JSON.parse(sessionStorage.getItem(KEPT) ?? "null") as { id: string; choice: CloudChoice; link: string } | null;
      if (!kept?.id || kept.link !== window.location.search) return;
      fetchQuote(kept.id)
        .then((q) => {
          if (q.state !== "held" || !good(q, kept.choice)) return;
          onChoice(kept.choice);
          setBegun(true);
          setQuote(q);
        })
        .catch(() => {});
    } catch {
      // No storage in this browser: the price is asked for again.
    }
    // Once, when the live prices are known to be on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);
  useEffect(() => {
    if (!mine || !keep) return;
    try {
      sessionStorage.setItem(KEPT, JSON.stringify({ id: mine.quote_id, choice: { people, region, period }, link: window.location.search }));
    } catch {
      // As above.
    }
  }, [mine, keep, people, region, period]);

  /** The id to pay with, or null when there is a new price or none to look at first. */
  async function ready(): Promise<string | null> {
    if (changed || checking || !settled?.price_paise) return null;
    setSaid("");
    if (good(mine, choice)) return mine.quote_id;
    setChecking(true);
    setFailed("");
    try {
      return take(await askQuote(choice), settled);
    } catch (why) {
      setFailed(notLoadedWords(why));
      return null;
    } finally {
      setChecking(false);
    }
  }

  /** Whether the store has gone back to fixed prices; the page then takes them, with everything the buyer typed. */
  async function backToFixed(): Promise<boolean> {
    const today = await fetchPricingClient();
    if (today === defaultPricing || cloudLive(today)) return false;
    onFixed(today);
    return true;
  }

  /** The store refused the quote: the same rule for the new one it sent. When it sent none, one is asked for here, for the choice on the page. */
  async function renew(q: CloudQuote | null): Promise<string | null> {
    if (q) return take(q, settled);
    asked.current = key;
    setFailed("");
    if (await backToFixed()) return null;
    try {
      const id = take(await askQuote(choice), settled);
      setAgain(true);
      return id;
    } catch (why) {
      setQuote(null);
      setFailed(notLoadedWords(why));
      return null;
    }
  }

  /**
   * The store found no server as the order was made, and said so in `words`.
   * What the page promised is dropped at once, and the price is read again,
   * once, for the buyer to look at: a new one with its own time, or none.
   */
  async function refuse(words: string) {
    asked.current = key;
    setSaid(words);
    setDropped(live.price);
    setQuote(null);
    setGone(null);
    setChanged(null);
    setAgain(false);
    setFailed("");
    try {
      sessionStorage.removeItem(KEPT);
    } catch {
      // As above.
    }
    setChecking(true);
    try {
      if (await backToFixed()) return;
      const q = await askQuote(choice);
      if (asked.current === key) take(q, q);
    } catch (why) {
      if (asked.current === key) setFailed(notLoadedWords(why));
    } finally {
      setChecking(false);
    }
  }

  return {
    price,
    changed,
    again,
    said,
    /** The buyer went on: what the store said before has been read. */
    heard: () => setSaid(""),
    checking,
    asking: live.asking && !mine,
    /** Why the price could not be read or held just now, in words; "" when it was. */
    failed: lost,
    /** Reads the price again; a store that sells at fixed prices by now has no live one to wait for. */
    retry: async () => {
      setSaid("");
      if (await backToFixed()) return;
      setFailed("");
      if (gone) {
        asked.current = "";
        setGone(null);
      }
      live.retry();
    },
    /** When the held price ends, and whether it has. */
    until: mine?.held_until ?? "",
    over: !!mine && now !== null && Date.parse(mine.held_until) <= now,
    canPay: !!settled?.price_paise && !changed && !gone && !checking && !lost,
    begin: () => setBegun(true),
    ready,
    renew,
    refuse,
    accept: () => {
      if (!changed) return;
      setQuote(changed.now);
      setChanged(null);
      setAgain(false);
    },
  };
}

export type HeldPrice = ReturnType<typeof useHeldPrice>;
