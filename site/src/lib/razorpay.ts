import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

// Razorpay server API. The key secret and webhook secret never leave the server.
// Docs: https://razorpay.com/docs/payments/server-integration/

const API = process.env.RAZORPAY_API_URL ?? "https://api.razorpay.com/v1"; // overridable for tests only

export const razorpayKeyId = process.env.RAZORPAY_KEY_ID ?? "";
const keySecret = process.env.RAZORPAY_KEY_SECRET ?? "";
const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET ?? "";

export const razorpayConfigured = Boolean(razorpayKeyId && keySecret);
export const razorpayTestMode = razorpayKeyId.startsWith("rzp_test_");

export type RazorpayOrder = { id: string; amount: number; currency: string; status: string };

export type RazorpayPayment = {
  id: string;
  order_id: string | null;
  amount: number;
  currency: string;
  status: "created" | "authorized" | "captured" | "refunded" | "failed";
  method: string;
};

async function call<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method: init?.method ?? "GET",
    headers: {
      Authorization: `Basic ${Buffer.from(`${razorpayKeyId}:${keySecret}`).toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: init?.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: { description?: string } };
  if (!res.ok) throw new Error(data.error?.description ?? `Razorpay responded ${res.status}`);
  return data;
}

/** amount in paise. receipt is our order number (max 40 characters). */
export function createRazorpayOrder(amount: number, receipt: string, notes: Record<string, string>) {
  return call<RazorpayOrder>("/orders", { method: "POST", body: { amount, currency: "INR", receipt, notes } });
}

export function fetchPayment(paymentId: string) {
  return call<RazorpayPayment>(`/payments/${encodeURIComponent(paymentId)}`);
}

/** Only needed if automatic capture is switched off in the Razorpay dashboard. */
export function capturePayment(paymentId: string, amount: number) {
  return call<RazorpayPayment>(`/payments/${encodeURIComponent(paymentId)}/capture`, {
    method: "POST",
    body: { amount, currency: "INR" },
  });
}

function hmacMatches(payload: string, secret: string, signature: string): boolean {
  if (!secret || !signature) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(payload).digest("hex"));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** Signature Razorpay Checkout hands back after a successful payment. */
export function checkoutSignatureValid(orderId: string, paymentId: string, signature: string): boolean {
  return hmacMatches(`${orderId}|${paymentId}`, keySecret, signature);
}

export const webhookConfigured = Boolean(webhookSecret);

/** X-Razorpay-Signature over the raw request body. */
export function webhookSignatureValid(rawBody: string, signature: string): boolean {
  return hmacMatches(rawBody, webhookSecret, signature);
}
