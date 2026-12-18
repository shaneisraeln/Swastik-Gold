"use client";

import Link from "next/link";
import { DoubleRule } from "@/components/Ornament";
import { formatINR } from "@/lib/site";
import { useStore } from "@/lib/store";

/**
 * Account (F14, P2). v1 shows orders placed on this device. Login by phone OTP or email
 * needs a backend (auth provider + SMS gateway) and is planned with the store backend.
 */
export default function AccountView() {
  const { orders, ready } = useStore();

  return (
    <div className="mx-auto mt-12 max-w-2xl">
      <section className="border border-gold p-6 text-center sm:p-8">
        <h2 className="font-display text-3xl">Sign in</h2>
        <p className="mt-3 italic text-ink-soft">
          Sign in by phone (OTP) or email is coming soon. Until then, your bag, wishlist and orders are kept on this device.
        </p>
      </section>

      <section aria-labelledby="orders-title" className="mt-14">
        <h2 id="orders-title" className="font-display text-4xl">Orders</h2>
        <DoubleRule className="mt-3" />
        {ready && orders.length === 0 && <p className="py-10 italic text-ink-soft">No orders yet.</p>}
        <ul className="divide-y divide-gold/40">
          {orders.map((o) => (
            <li key={o.id} className="py-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-display text-2xl">{o.id}</p>
                <p className="text-xl">{formatINR(o.total)}</p>
              </div>
              <p className="label-caps mt-1 text-ink-soft">
                {new Date(o.date).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })} ·{" "}
                {o.paymentStatus === "paid" ? "Paid" : "Payment being checked"} · Processing
              </p>
              <p className="mt-2 text-ink-soft">
                {o.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}
              </p>
            </li>
          ))}
        </ul>
        <div className="mt-10 text-center">
          <Link href="/collection" className="btn-gold text-ink">Browse the collection</Link>
        </div>
      </section>
    </div>
  );
}
