import { useCallback, useEffect, useRef, useState } from "react";
import { livePricing } from "@/hooks/useDayPricing";
import { shut, standingStock, type CloudSize, type CloudStock, type StockAnswer } from "@/lib/cloudStock";
import { defaultPricing } from "@/lib/pricing";

/** Coming back to the tab asks again, unless the page asked this short a time ago. */
const JUST_ASKED = 30_000;
/** How often an open page asks while a size can't be had. */
const WHILE_SHUT = 120_000;

/**
 * Whether a server can be had, kept true while the page is open: the
 * server's answer first, then the store's own on opening, on coming back to
 * the tab, and every two minutes while a size is shut. `ask` is for the
 * moment before money is taken; `refuse` puts in what a checkout answered.
 */
export function useCloudStock(page: CloudStock | undefined) {
  const [stock, setStock] = useState(page);
  // Only the last one asked is drawn: an answer under way when a checkout
  // was refused must not open the button again.
  const turn = useRef(0);
  const ask = useCallback(async (within = 0): Promise<CloudStock | undefined> => {
    const mine = ++turn.current;
    const p = await livePricing(within);
    const answered = p !== defaultPricing;
    if (mine === turn.current) setStock((old) => (answered ? p.cloud_stock : standingStock(old, Date.now())));
    return answered ? p.cloud_stock : undefined;
  }, []);
  const refuse = useCallback((size: CloudSize, a: StockAnswer) => {
    turn.current++;
    setStock((old) => ({ ...old, [size]: a }));
  }, []);

  useEffect(() => {
    void ask(Infinity);
    const back = () => document.visibilityState === "visible" && void ask(JUST_ASKED);
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [ask]);

  const anyShut = shut(stock?.team) || shut(stock?.business);
  useEffect(() => {
    if (!anyShut) return;
    const t = setInterval(() => document.visibilityState === "visible" && void ask(), WHILE_SHUT);
    return () => clearInterval(t);
  }, [anyShut, ask]);

  return { stock, ask, refuse };
}
