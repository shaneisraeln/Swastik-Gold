"use server";

import { randomInt } from "node:crypto";
import { updateTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/catalog";
import type { ImageRef, Variant } from "@/lib/catalog-types";
import type { Order } from "@/lib/store";
import { publicClient } from "@/lib/supabase/public";
import { serviceClient } from "@/lib/supabase/service";
import {
  capturePayment,
  checkoutSignatureValid,
  createRazorpayOrder,
  fetchPayment,
  razorpayKeyId,
} from "@/lib/razorpay";
import { customerOrder, markPaid, paymentMode } from "./server";
import { cleanPhone, deliveryCharge, validateFields, type CheckoutInput } from "./shared";

export type StartResult =
  | {
      ok: true;
      mode: "razorpay";
      keyId: string;
      razorpayOrderId: string;
      amount: number; // paise
      number: string;
      total: number;
      prefill: { name: string; email: string; contact: string };
    }
  | { ok: true; mode: "demo"; number: string; total: number; subtotal: number; shipping: number }
  | { ok: false; error: string; unavailable?: string[] };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const visitId = (v: unknown) => (typeof v === "string" && /^[A-Za-z0-9-]{8,64}$/.test(v) ? v : null);

type ProductForSale = {
  id: string;
  name: string;
  price: number;
  in_stock: boolean;
  variants: Variant[];
  images: ImageRef[];
};

/**
 * Prices the bag from the live catalogue (never from the browser), checks stock, saves a pending order
 * and opens a Razorpay order for exactly that amount.
 */
export async function startCheckout(input: CheckoutInput): Promise<StartResult> {
  const mode = paymentMode();
  if (mode === "off") {
    return { ok: false, error: "Online payment is not switched on yet. Please message us on WhatsApp to order." };
  }

  const fieldErrors = validateFields(input.fields);
  if (Object.keys(fieldErrors).length) return { ok: false, error: "Please check your details and try again." };

  // Merge repeated lines and keep only sane quantities.
  const merged = new Map<string, { productId: string; variant: string | null; quantity: number }>();
  for (const l of Array.isArray(input.lines) ? input.lines.slice(0, 50) : []) {
    const quantity = Math.floor(Number(l?.quantity));
    if (typeof l?.productId !== "string" || !(quantity >= 1)) continue;
    const variant = typeof l.variant === "string" && l.variant ? l.variant : null;
    const key = `${l.productId}\u0000${variant ?? ""}`;
    const prev = merged.get(key);
    merged.set(key, { productId: l.productId, variant, quantity: Math.min(10, (prev?.quantity ?? 0) + quantity) });
  }
  const lines = [...merged.values()];
  if (lines.length === 0) return { ok: false, error: "Your bag is empty." };

  if (mode === "demo") {
    // Local trial without a gateway: nothing is stored or charged.
    return demoCheckout(input, lines);
  }

  const ids = [...new Set(lines.map((l) => l.productId))];
  const unknown = ids.filter((id) => !UUID.test(id));
  const { data, error } = unknown.length
    ? { data: [], error: null }
    : await publicClient().from("products").select("id, name, price, in_stock, variants, images").in("id", ids);
  if (error) return { ok: false, error: "We could not check your bag just now. Please try again." };
  const products = new Map(((data ?? []) as ProductForSale[]).map((p) => [p.id, p]));

  const unavailable = new Set<string>(unknown);
  for (const l of lines) {
    const p = products.get(l.productId);
    if (!p || !p.in_stock) {
      unavailable.add(l.productId);
      continue;
    }
    const variants = p.variants ?? [];
    if (variants.length === 0 ? l.variant !== null : (variants.find((v) => v.label === l.variant)?.stock ?? 0) < l.quantity) {
      unavailable.add(l.productId);
    }
  }
  if (unavailable.size) {
    const names = [...unavailable].map((id) => products.get(id)?.name).filter(Boolean);
    return {
      ok: false,
      unavailable: [...unavailable],
      error: names.length
        ? `${names.join(", ")} ${names.length === 1 ? "has" : "have"} just sold out or changed. Please review your bag.`
        : "A piece in your bag is no longer available. Please review your bag.",
    };
  }

  const items = lines.map((l) => {
    const p = products.get(l.productId)!;
    return {
      product_id: p.id,
      name: p.name,
      variant: l.variant,
      price: p.price,
      quantity: l.quantity,
      image: p.images?.[0]?.src ?? null,
    };
  });
  const subtotal = items.reduce((n, i) => n + i.price * i.quantity, 0);
  const shipping = deliveryCharge(subtotal, input.delivery === "express" ? "express" : "standard");
  const total = subtotal + shipping;
  if (total <= 0) return { ok: false, error: "This order has nothing to pay." };

  const f = input.fields;
  const db = serviceClient();
  let order: { id: string; number: string } | null = null;
  // Link to the analytics visit (columns added by 0003_analytics.sql; skipped if that has not been run).
  let visit: Record<string, string | null> = {
    visitor_id: visitId(input.visit?.visitorId),
    session_id: visitId(input.visit?.sessionId),
  };
  for (let attempt = 0; attempt < 6 && !order; attempt++) {
    const number = `SG-${randomInt(100000, 1000000)}`;
    const res = await db
      .from("orders")
      .insert({
        number,
        customer_name: f.name.trim().slice(0, 120),
        email: f.email.trim().slice(0, 200),
        phone: cleanPhone(f.phone),
        address: {
          line1: f.line1.trim().slice(0, 200),
          line2: f.line2.trim().slice(0, 200),
          city: f.city.trim().slice(0, 100),
          state: f.state,
          pincode: f.pincode.trim(),
        },
        delivery: input.delivery === "express" ? "express" : "standard",
        ...visit,
        subtotal,
        shipping,
        total,
      })
      .select("id, number")
      .single();
    if (res.error?.code === "23505") continue; // order number taken, draw another
    if (res.error && Object.keys(visit).length && /visitor_id|session_id/.test(res.error.message)) {
      visit = {};
      continue;
    }
    if (res.error) {
      console.error("orders insert failed", res.error.message);
      return { ok: false, error: "We could not start your order. Please try again." };
    }
    order = res.data;
  }
  if (!order) return { ok: false, error: "We could not start your order. Please try again." };

  const itemsRes = await db.from("order_items").insert(items.map((i) => ({ ...i, order_id: order.id })));
  if (itemsRes.error) {
    console.error("order_items insert failed", itemsRes.error.message);
    await db.from("orders").delete().eq("id", order.id);
    return { ok: false, error: "We could not start your order. Please try again." };
  }

  try {
    const rzp = await createRazorpayOrder(total * 100, order.number, { order: order.number });
    await db.from("orders").update({ razorpay_order_id: rzp.id }).eq("id", order.id);
    return {
      ok: true,
      mode: "razorpay",
      keyId: razorpayKeyId,
      razorpayOrderId: rzp.id,
      amount: rzp.amount,
      number: order.number,
      total,
      prefill: { name: f.name.trim(), email: f.email.trim(), contact: `+91${cleanPhone(f.phone)}` },
    };
  } catch (e) {
    console.error("Razorpay order failed", e instanceof Error ? e.message : e);
    await db.from("orders").delete().eq("id", order.id);
    return { ok: false, error: "We could not reach the payment gateway. Please try again in a minute." };
  }
}

async function demoCheckout(input: CheckoutInput, lines: { productId: string; variant: string | null; quantity: number }[]): Promise<StartResult> {
  // Price from the same catalogue the shop shows (sample JSON or Supabase).
  const { getProducts } = await import("@/lib/catalog");
  const products = new Map((await getProducts()).map((p) => [p.id, p]));
  const unavailable = lines.filter((l) => {
    const p = products.get(l.productId);
    if (!p || !p.inStock) return true;
    return l.variant ? (p.variants.find((v) => v.label === l.variant)?.stock ?? 0) < l.quantity : false;
  });
  if (unavailable.length) {
    return { ok: false, unavailable: unavailable.map((l) => l.productId), error: "A piece in your bag has just sold out. Please review your bag." };
  }
  const subtotal = lines.reduce((n, l) => n + products.get(l.productId)!.price * l.quantity, 0);
  const shipping = deliveryCharge(subtotal, input.delivery === "express" ? "express" : "standard");
  return { ok: true, mode: "demo", number: `SG-${randomInt(100000, 1000000)}`, subtotal, shipping, total: subtotal + shipping };
}

export type ConfirmResult = { ok: true; order: Order } | { ok: false; error: string };

/**
 * Called by the browser when Razorpay Checkout reports success. Trusts nothing from the browser except
 * the ids: the signature proves Razorpay issued them, and the payment is re-read from Razorpay.
 */
export async function confirmPayment(response: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}): Promise<ConfirmResult> {
  const orderId = String(response?.razorpay_order_id ?? "");
  const paymentId = String(response?.razorpay_payment_id ?? "");
  const signature = String(response?.razorpay_signature ?? "");
  const stillOk = `If money has left your account, it is safe: message us on WhatsApp with payment reference ${paymentId || "from your UPI or bank app"} and we will confirm your order.`;

  if (paymentMode() !== "razorpay" || !checkoutSignatureValid(orderId, paymentId, signature)) {
    return { ok: false, error: `We could not confirm this payment. ${stillOk}` };
  }

  try {
    let payment = await fetchPayment(paymentId);
    if (payment.order_id !== orderId) throw new Error("Payment belongs to another order");
    if (payment.status === "authorized") payment = await capturePayment(paymentId, payment.amount);
    if (payment.status !== "captured") throw new Error(`Payment status is ${payment.status}`);

    const order = await markPaid(orderId, paymentId, payment.method, payment.amount);
    if (!order) throw new Error("No order for this payment");
    updateTag(CATALOG_TAG); // sized pieces may have sold out
    return { ok: true, order: await customerOrder(order) };
  } catch (e) {
    console.error("confirmPayment failed", orderId, paymentId, e instanceof Error ? e.message : e);
    return { ok: false, error: `Your payment is being checked. ${stillOk}` };
  }
}
