"use client";

import { useEffect, useRef, useState } from "react";
import { cloudLive, fetchCloudPrice, notLoadedWords, type CloudChoice, type CloudLive, type CloudPrice } from "@/lib/cloudPrice";
import { fetchPricingClient } from "@/lib/pricing";

/** How long a choice rests before the store is asked: a number typed or stepped to is asked for once. */
const SETTLE_MS = 500;

/**
 * The live price for a choice. The store is asked once the choice has
 * settled; an answer to an older choice is dropped; the last price stays
 * until the new one is here, so the page never goes blank while it loads.
 */
export function useCloudPrice(choice: CloudChoice, first: CloudPrice | null, on = true) {
  const [price, setPrice] = useState<CloudPrice | null>(first);
  const [asking, setAsking] = useState(false);
  /** Why there is no answer, in words; "" while there is one. */
  const [failed, setFailed] = useState("");
  const [again, setAgain] = useState(0);
  const opened = useRef(false);
  const { people, region, period } = choice;

  useEffect(() => {
    if (!on) return;
    const stop = new AbortController();
    setAsking(true);
    const timer = setTimeout(
      () => {
        fetchCloudPrice({ people, region, period }, stop.signal, again > 0)
          .then((p) => {
            setPrice(p);
            setFailed("");
            setAsking(false);
          })
          .catch((why) => {
            if (stop.signal.aborted) return;
            setFailed(notLoadedWords(why));
            setAsking(false);
          });
      },
      opened.current ? SETTLE_MS : 0,
    );
    opened.current = true;
    return () => {
      clearTimeout(timer);
      stop.abort();
    };
  }, [on, people, region, period, again]);

  return { price, asking, failed, retry: () => setAgain((n) => n + 1) };
}

/**
 * The sizes and their prices: the page's own first, then read again with each
 * answer that is of another reading, so that the list and the answer above it
 * are never far apart. A list that does not load leaves the one on the page.
 */
export function useCloudSizes(page: CloudLive, answer: CloudPrice | null): CloudLive["sizes"] {
  const [list, setList] = useState(page);
  const readAt = useRef(page.read_at);
  useEffect(() => {
    if (!answer || answer.read_at === readAt.current) return;
    let left = false;
    fetchPricingClient().then((p) => {
      const live = cloudLive(p);
      if (left || !live) return;
      readAt.current = live.read_at;
      setList(live);
    });
    return () => {
      left = true;
    };
  }, [answer]);
  return list.sizes;
}

/** The clock, once a minute; null in the server's HTML, which has no reader's clock. */
export function useNow(everyMs = 30000): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(t);
  }, [everyMs]);
  return now;
}
