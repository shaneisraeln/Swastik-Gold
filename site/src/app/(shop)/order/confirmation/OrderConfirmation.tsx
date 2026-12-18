"use client";

import Link from "next/link";
import { DoubleRule, Ornament } from "@/components/Ornament";
import { formatINR, site, whatsappLink } from "@/lib/site";
import { useStore } from "@/lib/store";

export default function OrderConfirmation() {
  const { orders, ready } = useStore();

  if (!ready) return null;
  // Client-only from here (ready is false during server render and hydration).
  let lastId: string | null = null;
  try {
    lastId = sessionStorage.getItem("sg_last_order");
  } catch {}
  const order = orders.find((o) => o.id === lastId) ?? orders[0];

  if (!order) {
    return (
      <div className="py-16 text-center">
        <p className="font-display text-3xl">No recent order found</p>
        <Link href="/" className="btn-gold mt-8 text-ink">Return home</Link>
      </div>
    );
  }

  const receipt = [
    `Swastik Gold, order ${order.id}`,
    ...order.items.map((i) => `${i.name}${i.variant ? ` (${i.variant})` : ""} × ${i.quantity}: ${formatINR(i.price * i.quantity)}`),
    `Total: ${formatINR(order.total)} (${order.payment}${order.paymentStatus === "pending" ? ", pay on delivery" : ", paid"})`,
    `Deliver to: ${order.contact.name}, ${order.address.line1}, ${order.address.city} ${order.address.pincode}`,
  ].join("\n");

  return (
    <div className="mx-auto max-w-2xl text-center">
      <Ornament />
      <h1 className="font-display mt-6 text-5xl sm:text-6xl">Thank you, {order.contact.name.split(" ")[0]}</h1>
      <p className="mt-4 text-xl italic text-ink-soft">Your order has been entered in the ledger.</p>

      <div className="mt-10 border border-gold p-6 text-left sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="label-caps">Order number</p>
          <p className="font-display text-3xl">{order.id}</p>
        </div>
        <DoubleRule className="my-4" />
        <ul className="space-y-2">
          {order.items.map((i) => (
            <li key={`${i.productId}-${i.variant}`} className="flex justify-between gap-4">
              <span>
                {i.name}
                {i.variant ? ` · ${i.variant}` : ""} × {i.quantity}
              </span>
              <span className="whitespace-nowrap">{formatINR(i.price * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex justify-between border-t border-gold/60 pt-3">
          <span className="label-caps">Total</span>
          <span className="text-xl">{formatINR(order.total)}</span>
        </div>
        <p className="mt-4 text-ink-soft">
          {order.paymentStatus === "paid" ? `Paid by ${order.payment}.` : "Pay in cash when your parcel arrives."} Delivery to{" "}
          {order.address.city}, {order.address.state} in {order.delivery === "express" ? "2–3" : "4–7"} days.
        </p>
      </div>

      <p className="label-caps mt-10 text-ink-soft">Keep a receipt</p>
      <div className="mt-4 flex flex-col justify-center gap-3 sm:flex-row">
        <a href={whatsappLink(receipt)} target="_blank" rel="noopener noreferrer" className="btn-gold text-ink">
          Receipt on WhatsApp
        </a>
        <a
          href={`mailto:${encodeURIComponent(order.contact.email)}?cc=${encodeURIComponent(site.email)}&subject=${encodeURIComponent(`Swastik Gold order ${order.id}`)}&body=${encodeURIComponent(receipt)}`}
          className="btn-gold text-ink"
        >
          Receipt by email
        </a>
      </div>

      <div className="mt-12 flex flex-col items-center gap-4">
        <Link href="/" className="btn-solid">Continue browsing</Link>
        <Link href="/account" className="label-caps link-quiet text-ink-soft">See your orders</Link>
      </div>
    </div>
  );
}
