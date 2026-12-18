// Checkout rules shared by the browser (instant feedback) and the server (the rules that count).

import { site } from "@/lib/site";
import type { CartLine } from "@/lib/store";

export type Delivery = "standard" | "express";

export type CheckoutFields = {
  name: string;
  email: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
};

export type CheckoutInput = {
  fields: CheckoutFields;
  delivery: Delivery;
  lines: CartLine[];
  /** Analytics visit, so an abandoned checkout can be traced to its visit. */
  visit?: { visitorId: string; sessionId: string } | null;
};

export const STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
  "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana",
  "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands", "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
];

/** 10-digit Indian mobile number, without +91 or spaces. */
export function cleanPhone(raw: string): string {
  return raw.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
}

export function validateFields(f: CheckoutFields): Partial<Record<keyof CheckoutFields, string>> {
  const e: Partial<Record<keyof CheckoutFields, string>> = {};
  if (f.name.trim().length < 2) e.name = "Please enter your full name.";
  if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = "Please enter a valid email address.";
  if (!/^[6-9]\d{9}$/.test(cleanPhone(f.phone))) e.phone = "Please enter a 10-digit Indian mobile number.";
  if (f.line1.trim().length < 4) e.line1 = "Please enter your house and street.";
  if (f.city.trim().length < 2) e.city = "Please enter your city.";
  if (!STATES.includes(f.state)) e.state = "Please choose your state.";
  if (!/^[1-9]\d{5}$/.test(f.pincode.trim())) e.pincode = "Please enter a 6-digit PIN code.";
  return e;
}

export function deliveryCharge(subtotal: number, delivery: Delivery): number {
  const standard = subtotal >= site.freeDeliveryOver ? 0 : site.deliveryFee;
  return delivery === "express" ? standard + site.expressSurcharge : standard;
}

/** How the checkout takes money: the real gateway, a local demo, or not at all (setup incomplete). */
export type PaymentMode = "razorpay" | "demo" | "off";

export const FULFILMENT = {
  new: "To pack",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  returned: "Returned",
} as const;

export type Fulfilment = keyof typeof FULFILMENT;

export const PAYMENT_STATUS = { pending: "Not paid", paid: "Paid", refunded: "Refunded" } as const;

export type PaymentStatus = keyof typeof PAYMENT_STATUS;

const METHOD_LABELS: Record<string, string> = {
  upi: "UPI",
  card: "Card",
  netbanking: "Net banking",
  wallet: "Wallet",
  emi: "EMI",
  paylater: "Pay later",
};

export function methodLabel(method: string | null | undefined): string {
  return method ? (METHOD_LABELS[method] ?? method) : "Online payment";
}
