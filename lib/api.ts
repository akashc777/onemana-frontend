// Thin client for the onemana-backend storefront endpoints.

import { asPrice, type CloudQuote } from "./cloudPrice";
import { site } from "./site";

export interface CheckoutInput {
  email: string;
  name?: string;
  gstin?: string;
  phone?: string;
  address_line?: string;
  city?: string;
  state?: string;
  state_code?: string;
  country?: string;
  /** Outside India only, both optional: printed on the invoice with address_line
   *  (onemana-backend business/onecamp/invoiceDetails.go). */
  company?: string;
  tax_id?: string;
  /** Cloud only. Empty means monthly; see lib/paymentTerms.cloudPlanCode. */
  plan_code?: string;
  /** Cloud only: the workspace's address and "ai" or "no-ai"; see lib/workspaceAddress. */
  slug?: string;
  edition?: string;
  /** Cloud at a live price: the quote the buyer saw and pays. */
  quote_id?: string;
}

/** The store no longer sells at the quote it was given; nothing was charged. It carries the new one, if there is one. */
export class QuoteExpired extends Error {
  constructor(readonly quote: CloudQuote | null) {
    super("The price changed while you were paying. Nothing was charged. Please try again.");
  }
}

/** Throws QuoteExpired when an answer of the store says so: at the checkout, and where a customer changes their size. */
export function refuseExpired(status: number, body: { reason?: string; quote?: unknown } | null | undefined): void {
  if (status === 409 && body?.reason === "quote_expired") throw new QuoteExpired(asPrice<CloudQuote>(body.quote));
}

export interface CheckoutOrder {
  razorpay_order_id: string;
  razorpay_key_id: string;
  amount: number;
  currency: string;
  name: string;
  email: string;
}

export interface CloudCheckout {
  subscription_id: string;
  razorpay_key_id: string;
  name: string;
  email: string;
}

export interface VerifyResult {
  status: "success" | "pending";
  license_key?: string;
  email?: string;
  message?: string;
}

async function postJSON<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${site.backendUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  refuseExpired(res.status, data);
  if (!res.ok) {
    throw new Error(data?.msg || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function createCheckoutOrder(input: CheckoutInput): Promise<CheckoutOrder> {
  const data = await postJSON<{ data: CheckoutOrder }>("/onecamp/checkout/order", input);
  return data.data;
}

export async function createCloudSubscription(input: CheckoutInput): Promise<CloudCheckout> {
  const data = await postJSON<{ data: CloudCheckout }>("/onecamp/checkout/cloud", input);
  return data.data;
}

export async function verifyPayment(payload: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}): Promise<VerifyResult> {
  const data = await postJSON<{ status: string; data?: { license_key?: string; email?: string }; msg?: string }>(
    "/onecamp/checkout/verify",
    payload,
  );
  return {
    status: data.status === "success" ? "success" : "pending",
    license_key: data.data?.license_key,
    email: data.data?.email,
    message: data.msg,
  };
}
