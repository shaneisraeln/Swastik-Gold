"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Panel } from "@/components/admin/Fields";
import { updateOrder, type OrderPatch } from "@/lib/admin/orders";
import { FULFILMENT, type Fulfilment, type PaymentStatus } from "@/lib/orders/shared";
import { site } from "@/lib/site";

type Props = {
  order: {
    id: string;
    number: string;
    name: string;
    phone: string;
    fulfilment: Fulfilment;
    payment: PaymentStatus;
    courier: string;
    tracking: string;
    note: string;
  };
};

const STEPS: Fulfilment[] = ["new", "packed", "shipped", "delivered"];
const NEXT: Partial<Record<Fulfilment, { to: Fulfilment; label: string }>> = {
  new: { to: "packed", label: "Mark packed" },
  packed: { to: "shipped", label: "Mark shipped" },
  shipped: { to: "delivered", label: "Mark delivered" },
};

export function OrderActions({ order }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [courier, setCourier] = useState(order.courier);
  const [tracking, setTracking] = useState(order.tracking);
  const [note, setNote] = useState(order.note);
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null);

  const save = (patch: OrderPatch, done: string) =>
    start(async () => {
      setMsg(null);
      const res = await updateOrder(order.id, patch);
      if (!res.ok) {
        setMsg({ text: res.error, error: true });
        return;
      }
      setMsg({ text: done });
      router.refresh();
    });

  const paid = order.payment === "paid";
  const next = NEXT[order.fulfilment];
  const stepIndex = STEPS.indexOf(order.fulfilment);
  const firstName = order.name.split(" ")[0];
  const tracked = [courier.trim(), tracking.trim()].filter(Boolean).join(", tracking number ");
  const whatsapp = (text: string) => `https://wa.me/91${order.phone}?text=${encodeURIComponent(text)}`;
  const shippedMessage = `Hello ${firstName}, your ${site.name} order ${order.number} is on its way${tracked ? ` with ${tracked}` : ""}. Thank you for shopping with us!`;
  const thanksMessage = `Hello ${firstName}, thank you for your ${site.name} order ${order.number}. We are packing it now and will send tracking details once it ships.`;

  return (
    <Panel title="Packing and delivery">
      {order.payment === "pending" ? (
        <p className="italic text-ink-soft">Nothing to do until the order is paid.</p>
      ) : (
        <>
          <ol className="grid grid-cols-4 gap-1" aria-label="Progress">
            {STEPS.map((s, i) => (
              <li
                key={s}
                aria-current={s === order.fulfilment ? "step" : undefined}
                className={`label-caps border-t-4 pt-2 text-[0.6rem] ${stepIndex >= i ? "border-umber text-ink" : "border-gold/40 text-ink-soft"}`}
              >
                {FULFILMENT[s]}
              </li>
            ))}
          </ol>
          {(order.fulfilment === "cancelled" || order.fulfilment === "returned") && (
            <p className="border border-oxblood/50 px-3 py-2 text-oxblood">This order is {FULFILMENT[order.fulfilment].toLowerCase()}.</p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="o-courier" className="label-caps mb-2 block">Courier</label>
              <input id="o-courier" className="field" list="couriers" value={courier} onChange={(e) => setCourier(e.target.value)} placeholder="e.g. India Post, Delhivery" />
              <datalist id="couriers">
                {["India Post", "Delhivery", "DTDC", "Blue Dart", "Shiprocket", "Xpressbees", "Ekart"].map((c) => <option key={c} value={c} />)}
              </datalist>
            </div>
            <div>
              <label htmlFor="o-tracking" className="label-caps mb-2 block">Tracking number</label>
              <input id="o-tracking" className="field" value={tracking} onChange={(e) => setTracking(e.target.value)} />
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            {next && paid && (
              <button
                type="button"
                className="btn-solid px-5"
                disabled={pending}
                onClick={() => save({ fulfilment: next.to, courier, tracking }, `Marked ${FULFILMENT[next.to].toLowerCase()}.`)}
              >
                {next.label}
              </button>
            )}
            <button
              type="button"
              className="btn-gold px-5 text-ink"
              disabled={pending || (courier === order.courier && tracking === order.tracking)}
              onClick={() => save({ courier, tracking }, "Tracking saved.")}
            >
              Save tracking
            </button>
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <a href={whatsapp(order.fulfilment === "shipped" || order.fulfilment === "delivered" ? shippedMessage : thanksMessage)} target="_blank" rel="noopener noreferrer" className="label-caps link-quiet">
              {order.fulfilment === "shipped" || order.fulfilment === "delivered" ? "Send tracking on WhatsApp ↗" : "Thank the customer on WhatsApp ↗"}
            </a>
          </div>
        </>
      )}

      <div>
        <label htmlFor="o-note" className="label-caps mb-2 block">Private note</label>
        <textarea id="o-note" rows={2} className="field" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Only you can see this, e.g. gift wrap requested" />
        <button type="button" className="label-caps link-quiet mt-2" disabled={pending || note === order.note} onClick={() => save({ note }, "Note saved.")}>
          Save note
        </button>
      </div>

      {msg && (
        <p role={msg.error ? "alert" : "status"} className={msg.error ? "text-oxblood" : "text-ink-soft"}>
          {msg.error ? msg.text : `✓ ${msg.text}`}
        </p>
      )}

      {order.payment !== "pending" && (
        <details className="border-t border-gold/50 pt-3">
          <summary className="label-caps cursor-pointer text-ink-soft">More: cancel, return, refund, undo</summary>
          <div className="mt-3 flex flex-wrap gap-3">
            {stepIndex > 0 && (
              <button type="button" className="btn-gold px-4 text-ink" disabled={pending} onClick={() => save({ fulfilment: STEPS[stepIndex - 1] }, `Moved back to ${FULFILMENT[STEPS[stepIndex - 1]].toLowerCase()}.`)}>
                Back to “{FULFILMENT[STEPS[stepIndex - 1]]}”
              </button>
            )}
            {order.fulfilment !== "cancelled" && order.fulfilment !== "returned" && (
              <>
                <button type="button" className="btn-gold px-4 text-ink" disabled={pending} onClick={() => confirm("Cancel this order? Refund the customer in Razorpay as well.") && save({ fulfilment: "cancelled" }, "Order cancelled. Remember to refund it in Razorpay.")}>
                  Cancel order
                </button>
                {(order.fulfilment === "shipped" || order.fulfilment === "delivered") && (
                  <button type="button" className="btn-gold px-4 text-ink" disabled={pending} onClick={() => save({ fulfilment: "returned" }, "Marked returned.")}>
                    Mark returned
                  </button>
                )}
              </>
            )}
            {(order.fulfilment === "cancelled" || order.fulfilment === "returned") && (
              <button type="button" className="btn-gold px-4 text-ink" disabled={pending} onClick={() => save({ fulfilment: "new" }, "Order reopened.")}>
                Reopen order
              </button>
            )}
            {paid && (
              <button type="button" className="btn-gold px-4 text-ink" disabled={pending} onClick={() => confirm("Mark as refunded? Do this after issuing the refund in the Razorpay dashboard.") && save({ refunded: true }, "Marked refunded.")}>
                Mark refunded
              </button>
            )}
          </div>
          <p className="mt-2 font-ui text-xs text-ink-soft">Cancelling does not put stock back; adjust sizes on the piece if needed.</p>
        </details>
      )}
    </Panel>
  );
}

export function CopyAddress({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn-gold px-4 text-ink"
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        });
      }}
    >
      {copied ? "Copied ✓" : "Copy address for the courier"}
    </button>
  );
}
