"use client";

import { trackEvent } from "@/lib/track";
import { CHECKOUT_THEME } from "@/lib/razorpayCheckout";
import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { cloudCheckoutDescription, LICENCE_CHECKOUT_DESCRIPTION } from "@/lib/paymentTerms";
import { savePurchase } from "@/lib/purchaseHandoff";
import { shut, type StockAnswer } from "@/lib/cloudStock";
import { checkoutFailure } from "@/lib/checkoutFailure";
import {
  createCheckoutOrder,
  createCloudSubscription,
  NoServerError,
  verifyPayment,
  type CheckoutInput,
  QuoteExpired,
} from "@/lib/api";
import type { CloudQuote } from "@/lib/cloudPrice";

/** How long the store is asked about a payment that was made; the receipt says the rest. */
const PATIENCE = 20_000;

interface RazorpaySuccess {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (resp: unknown) => void) => void;
    };
  }
}

export interface CheckoutController {
  busy: boolean;
  /** The store is being asked for the order, which can take it eight seconds more for Cloud: no window is open yet. */
  asking: boolean;
  error: string;
  setError: (msg: string) => void;
  start: (input: CheckoutInput, contact?: string) => Promise<void>;
  /** `noServer` gets the store's answer when it refuses because no server can be had. */
  startCloud: (input: CheckoutInput, contact?: string, noServer?: (a: StockAnswer) => void, live?: LiveCheckout) => Promise<void>;
}

/** Buying at a live price: what the payment window names, and what to do with a quote the store refused. */
export interface LiveCheckout {
  description: string;
  renew: (q: CloudQuote | null) => Promise<string | null>;
}

/**
 * useCheckout encapsulates the full Razorpay flow: create order → open
 * Checkout → verify → route to success. The verify step is best-effort for
 * instant UX; the backend webhook remains the authoritative fulfillment, so a
 * verify failure still routes to a reassuring "pending" success page.
 */
/**
 * The checkout's steps as funnel events, per plan, so the admin stats show
 * where buyers stop after the pricing page: opened, then paid, closed or
 * failed. Anonymous like every other event.
 */
export function checkoutKind(planCode?: string): string {
  if (planCode === "onecamp_cloud_business") return "business";
  if (planCode === "onecamp_cloud_team_yearly") return "cloud-yearly";
  return "cloud";
}

export function useCheckout(): CheckoutController {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  // Once the licence is paid nothing on this page takes money again: the
  // window stays open after a declined try, so a payment can follow it.
  const paid = useRef(false);

  // Razorpay's reason picks the sentence (lib/checkoutFailure), and is counted
  // as a code alone beside the plain checkout-failed the funnel reads.
  const failed = useCallback((resp: unknown) => {
    const f = checkoutFailure(resp);
    trackEvent("checkout-failed");
    trackEvent(`checkout-failed/${f.code}`);
    setBusy(false);
    setError(f.message);
  }, []);

  const start = useCallback(
    async (input: CheckoutInput, contact?: string) => {
      if (paid.current) return;
      setError("");
      if (typeof window === "undefined" || !window.Razorpay) {
        setError("Payment library is still loading. Please try again in a moment.");
        return;
      }
      setBusy(true);
      try {
        const order = await createCheckoutOrder(input);
        const rzp = new window.Razorpay({
          key: order.razorpay_key_id,
          order_id: order.razorpay_order_id,
          amount: order.amount,
          currency: order.currency,
          name: "OneCamp",
          description: LICENCE_CHECKOUT_DESCRIPTION,
          prefill: { email: order.email, name: order.name, contact: contact ?? "" },
          theme: { color: CHECKOUT_THEME },
          handler: async (resp: unknown) => {
            paid.current = true;
            setBusy(true);
            setError("");
            trackEvent("checkout-paid-lifetime");
            const r = resp as RazorpaySuccess;
            // The key and email go to the receipt through this tab, not its
            // address; see lib/purchaseHandoff. Only the flag travels in the URL.
            let key: string | undefined;
            let pending = false;
            try {
              const result = await Promise.race([
                verifyPayment({
                  razorpay_order_id: r.razorpay_order_id,
                  razorpay_payment_id: r.razorpay_payment_id,
                  razorpay_signature: r.razorpay_signature,
                }),
                new Promise<never>((_, late) => setTimeout(late, PATIENCE)),
              ]);
              key = result.license_key;
              pending = result.status === "pending";
            } catch {
              pending = true;
            }
            savePurchase({ email: input.email, key, country: input.country });
            router.push(pending ? "/buy/success?pending=1" : "/buy/success");
          },
          modal: { ondismiss: () => { trackEvent("checkout-closed"); if (!paid.current) setBusy(false); } },
        });
        rzp.on("payment.failed", (resp: unknown) => failed(resp));
        rzp.open();
        trackEvent("checkout-opened-lifetime");
      } catch (err) {
        setBusy(false);
        setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      }
    },
    [router, failed],
  );

  // At a live price (`live`) a refused quote is handed to the page, which
  // answers with the new one's id when it is the same deal, and with null when
  // the buyer has to accept a new price first.
  const startCloud = useCallback(
    async (input: CheckoutInput, contact?: string, noServer?: (a: StockAnswer) => void, live?: LiveCheckout) => {
      setError("");
      if (typeof window === "undefined" || !window.Razorpay) {
        setError("Payment library is still loading. Please try again in a moment.");
        return;
      }
      setBusy(true);
      setAsking(true);
      try {
        const sub = await createCloudSubscription(input).catch(async (err: unknown) => {
          if (!live || !(err instanceof QuoteExpired)) throw err;
          const id = await live.renew(err.quote);
          return id ? createCloudSubscription({ ...input, quote_id: id }) : null;
        }).finally(() => setAsking(false));
        if (!sub) {
          setBusy(false);
          return;
        }
        const rzp = new window.Razorpay({
          key: sub.razorpay_key_id,
          subscription_id: sub.subscription_id,
          name: "OneCamp Cloud",
          description: live?.description ?? cloudCheckoutDescription(input.plan_code),
          prefill: { email: sub.email, name: sub.name, contact: contact ?? "" },
          theme: { color: CHECKOUT_THEME },
          handler: () => {
            trackEvent(`checkout-paid-${checkoutKind(input.plan_code)}`);
            // Subscription activation + fulfillment is webhook-driven. Route to
            // a reassuring success page; the welcome email carries the license.
            // The address chosen goes with it, so the receipt can name it.
            savePurchase({ email: input.email, slug: input.slug, size: live ? undefined : input.plan_code === "onecamp_cloud_business" ? "business" : "team", setup: sub.setup_token, country: input.country });
            router.push("/buy/success?cloud=1");
          },
          modal: { ondismiss: () => { trackEvent("checkout-closed"); setBusy(false); } },
        });
        rzp.on("payment.failed", (resp: unknown) => failed(resp));
        rzp.open();
        trackEvent(`checkout-opened-${checkoutKind(input.plan_code)}`);
      } catch (err) {
        setBusy(false);
        if (noServer && err instanceof NoServerError && shut(err.stock)) {
          trackEvent("checkout-no-server");
          noServer({ ...err.stock, said: err.message });
          return;
        }
        setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      }
    },
    [router, failed],
  );

  return { busy, asking, error, setError, start, startCloud };
}
