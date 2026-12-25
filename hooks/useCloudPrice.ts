"use client";

import { useEffect, useRef, useState } from "react";
import { fetchCloudPrice, notLoadedWords, type CloudChoice, type CloudPrice } from "@/lib/cloudPrice";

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
        fetchCloudPrice({ people, region, period }, stop.signal)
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
