import "server-only";
import { razorpayConfigured } from "@/lib/razorpay";
import { serviceClient, serviceConfigured } from "@/lib/supabase/service";
import type { Order } from "@/lib/store";
import { methodLabel, type PaymentMode } from "./shared";

export function paymentMode(): PaymentMode {
  if (razorpayConfigured && serviceConfigured) return "razorpay";
  // Without keys a local copy still completes a pretend order, so the shop can be tried end to end.
  return process.env.NODE_ENV === "production" ? "off" : "demo";
}

export type OrderRow = {
  id: string;
  number: string;
  payment_status: "pending" | "paid" | "refunded";
  fulfilment: "new" | "packed" | "shipped" | "delivered" | "cancelled" | "returned";
  customer_name: string;
  email: string;
  phone: string;
  address: { line1: string; line2: string; city: string; state: string; pincode: string };
  delivery: "standard" | "express";
  subtotal: number;
  shipping: number;
  total: number;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  payment_method: string | null;
  courier: string;
  tracking: string;
  note: string;
  created_at: string;
  paid_at: string | null;
  updated_at: string;
};

export type OrderItemRow = {
  id: number;
  order_id: string;
  product_id: string | null;
  name: string;
  variant: string | null;
  price: number;
  quantity: number;
  image: string | null;
};

/**
 * Marks the order behind a Razorpay order as paid (and reduces stock of sized pieces) exactly once.
 * Returns the order, or null if no order of ours matches.
 */
export async function markPaid(razorpayOrderId: string, paymentId: string, method: string, amountPaise: number) {
  const { data, error } = await serviceClient()
    .rpc("mark_order_paid", {
      p_razorpay_order_id: razorpayOrderId,
      p_payment_id: paymentId,
      p_method: method,
      p_amount_paise: amountPaise,
    })
    .maybeSingle<OrderRow>();
  if (error) throw new Error(error.message);
  return data;
}

/** The customer-facing copy kept in their browser (order history and confirmation page). */
export async function customerOrder(order: OrderRow): Promise<Order> {
  const { data } = await serviceClient().from("order_items").select("*").eq("order_id", order.id).order("id");
  const items = (data ?? []) as OrderItemRow[];
  return {
    id: order.number,
    date: order.paid_at ?? order.created_at,
    items: items.map((i) => ({
      productId: i.product_id ?? "",
      variant: i.variant,
      quantity: i.quantity,
      name: i.name,
      price: i.price,
    })),
    contact: { name: order.customer_name, email: order.email, phone: order.phone },
    address: order.address,
    delivery: order.delivery,
    payment: methodLabel(order.payment_method),
    paymentStatus: order.payment_status === "paid" ? "paid" : "pending",
    deliveryStatus: "processing",
    subtotal: order.subtotal,
    shipping: order.shipping,
    total: order.total,
  };
}
