"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { mainImage } from "@/lib/catalog-types";
import { useCatalog } from "@/lib/catalog-context";
import { confirmPayment, startCheckout, type StartResult } from "@/lib/orders/actions";
import {
  STATES,
  deliveryCharge,
  validateFields,
  type CheckoutFields,
  type CheckoutInput,
  type Delivery,
  type PaymentMode,
} from "@/lib/orders/shared";
import { analyticsIds, track } from "@/lib/analytics";
import { loadRazorpay, openRazorpay } from "@/lib/payments";
import { formatINR, site, whatsappLink } from "@/lib/site";
import { useStore, type Order } from "@/lib/store";
import { useCartLines } from "./CartDrawer";
import PlaceholderImage from "./PlaceholderImage";
import { DoubleRule } from "./Ornament";

type Fields = CheckoutFields;

const empty: Fields = { name: "", email: "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "" };

type Status = "idle" | "starting" | "gateway" | "confirming" | "stuck";

export default function CheckoutForm({ mode, testKeys = false }: { mode: PaymentMode; testKeys?: boolean }) {
  const router = useRouter();
  const { ready, clearCart, addOrder, cart } = useStore();
  const { productById } = useCatalog();
  const { lines, subtotal } = useCartLines();
  const [fields, setFields] = useState<Fields>(empty);
  const [errors, setErrors] = useState<Partial<Record<keyof Fields, string>>>({});
  const [delivery, setDelivery] = useState<Delivery>("standard");
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState<{ text: string; tone: "error" | "note" } | null>(null);
  // A Razorpay order can take several attempts; reuse it while the bag and details are unchanged.
  const pending = useRef<{ key: string; start: Extract<StartResult, { mode: "razorpay" }> } | null>(null);

  useEffect(() => {
    if (mode === "razorpay") void loadRazorpay();
  }, [mode]);

  const standardFee = deliveryCharge(subtotal, "standard");
  const shipping = deliveryCharge(subtotal, delivery);
  const total = subtotal + shipping;
  const busy = status !== "idle";

  if (!ready) return <p className="py-24 text-center italic text-ink-soft">Opening the ledger…</p>;

  if (lines.length === 0) {
    return (
      <div className="py-24 text-center">
        <p className="font-display text-3xl">Your bag is empty</p>
        <Link href="/collection" className="btn-gold mt-8 text-ink">
          Browse the collection
        </Link>
      </div>
    );
  }

  const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFields((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const finish = (order: Order) => {
    track("purchase", { data: { order: order.id, total: order.total, pieces: order.items.reduce((n, i) => n + i.quantity, 0) } });
    addOrder(order);
    try {
      sessionStorage.setItem("sg_last_order", order.id);
    } catch {}
    router.push("/order/confirmation");
    clearCart();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || mode === "off") return;
    const errs = validateFields(fields);
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) {
      document.getElementById(`f-${first}`)?.focus();
      return;
    }

    // Quick check against the catalogue already loaded; the server checks again before taking payment.
    const unavailable = cart.find((l) => {
      const p = productById(l.productId);
      if (!p || !p.inStock) return true;
      if (l.variant) return (p.variants.find((v) => v.label === l.variant)?.stock ?? 0) < l.quantity;
      return false;
    });
    if (unavailable) {
      setMessage({ tone: "error", text: "One piece in your bag has just sold out. Please review your bag." });
      return;
    }

    setMessage(null);
    const ids = analyticsIds();
    const input: CheckoutInput = { fields, delivery, lines: cart };
    const key = JSON.stringify(input);
    input.visit = ids ? { visitorId: ids.visitorId, sessionId: ids.sessionId } : null;
    let start: StartResult;
    if (pending.current?.key === key) {
      start = pending.current.start;
    } else {
      setStatus("starting");
      try {
        start = await startCheckout(input);
      } catch {
        start = { ok: false, error: "We could not reach the shop. Please check your connection and try again." };
      }
    }
    if (!start.ok) {
      setStatus("idle");
      setMessage({ tone: "error", text: start.error });
      track("checkout_start", { data: { ok: false, error: start.error.slice(0, 120), total } });
      return;
    }
    if (pending.current?.key !== key) track("checkout_start", { data: { ok: true, order: start.number, total: start.total } });

    if (start.mode === "demo") {
      finish({
        id: start.number,
        date: new Date().toISOString(),
        items: lines.map(({ line, product }) => ({ ...line, name: product.name, price: product.price })),
        contact: { name: fields.name.trim(), email: fields.email.trim(), phone: fields.phone.trim() },
        address: {
          line1: fields.line1.trim(),
          line2: fields.line2.trim(),
          city: fields.city.trim(),
          state: fields.state,
          pincode: fields.pincode.trim(),
        },
        delivery,
        payment: "Demo (no money taken)",
        paymentStatus: "paid",
        deliveryStatus: "processing",
        subtotal: start.subtotal,
        shipping: start.shipping,
        total: start.total,
      });
      return;
    }

    pending.current = { key, start };
    setStatus("gateway");
    const result = await openRazorpay({
      keyId: start.keyId,
      orderId: start.razorpayOrderId,
      amount: start.amount,
      number: start.number,
      shopName: site.name,
      prefill: start.prefill,
    });

    if (result.status === "unavailable") {
      setStatus("idle");
      setMessage({ tone: "error", text: "The secure payment window could not load. Please check your connection and try again." });
      return;
    }
    if (result.status === "closed") {
      track(result.lastError ? "payment_failed" : "payment_closed", { data: { order: start.number, reason: result.lastError?.slice(0, 120) } });
      setStatus("idle");
      setMessage(
        result.lastError
          ? { tone: "error", text: `The payment did not go through (${result.lastError}). No money was taken. You can try again.` }
          : { tone: "note", text: "Payment window closed. Your bag is saved; press Pay when you are ready." },
      );
      return;
    }

    setStatus("confirming");
    pending.current = null;
    let confirmed: Awaited<ReturnType<typeof confirmPayment>>;
    try {
      confirmed = await confirmPayment(result.response);
    } catch {
      confirmed = {
        ok: false,
        error: `We could not confirm the payment because the connection dropped. Please do not pay again: message us on WhatsApp with payment reference ${result.response.razorpay_payment_id}.`,
      };
    }
    if (!confirmed.ok) {
      setStatus("stuck");
      setMessage({ tone: "error", text: confirmed.error });
      return;
    }
    finish(confirmed.order);
  };

  const payLabel =
    status === "starting" ? "Starting secure payment…"
    : status === "gateway" ? "Complete payment in the Razorpay window"
    : status === "confirming" ? "Confirming your payment…"
    : status === "stuck" ? "Payment received, being checked"
    : `Pay ${formatINR(total)}`;

  const whatsappOrder = [
    `Hello ${site.name}, I would like to order:`,
    ...lines.map(({ line, product }) => `${product.name}${line.variant ? ` (${line.variant})` : ""} × ${line.quantity}`),
    `Total ${formatINR(total)}`,
  ].join("\n");

  return (
    <form onSubmit={submit} noValidate className="mx-auto grid max-w-[1200px] gap-12 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
      <div className="space-y-12">
        <Section n="I" title="Contact">
          <Field id="name" label="Full name" error={errors.name}>
            <input id="f-name" className="field" autoComplete="name" value={fields.name} onChange={set("name")} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="email" label="Email" error={errors.email} hint="For your receipt">
              <input id="f-email" type="email" className="field" autoComplete="email" value={fields.email} onChange={set("email")} />
            </Field>
            <Field id="phone" label="Mobile number" error={errors.phone} hint="For delivery updates on WhatsApp">
              <input id="f-phone" type="tel" inputMode="tel" className="field" autoComplete="tel-national" value={fields.phone} onChange={set("phone")} />
            </Field>
          </div>
        </Section>

        <Section n="II" title="Address">
          <Field id="line1" label="House, building, street" error={errors.line1}>
            <input id="f-line1" className="field" autoComplete="address-line1" value={fields.line1} onChange={set("line1")} />
          </Field>
          <Field id="line2" label="Area, landmark (optional)">
            <input id="f-line2" className="field" autoComplete="address-line2" value={fields.line2} onChange={set("line2")} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-3">
            <Field id="city" label="City" error={errors.city}>
              <input id="f-city" className="field" autoComplete="address-level2" value={fields.city} onChange={set("city")} />
            </Field>
            <Field id="state" label="State" error={errors.state}>
              <select id="f-state" className="field" autoComplete="address-level1" value={fields.state} onChange={set("state")}>
                <option value="">Choose…</option>
                {STATES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
            <Field id="pincode" label="PIN code" error={errors.pincode}>
              <input id="f-pincode" inputMode="numeric" maxLength={6} className="field" autoComplete="postal-code" value={fields.pincode} onChange={set("pincode")} />
            </Field>
          </div>
        </Section>

        <Section n="III" title="Delivery">
          <Choice name="delivery" checked={delivery === "standard"} onChange={() => setDelivery("standard")}
            label="Standard, 4–7 days" aside={standardFee === 0 ? "Free" : formatINR(standardFee)} />
          <Choice name="delivery" checked={delivery === "express"} onChange={() => setDelivery("express")}
            label="Express, 2–3 days" aside={formatINR(deliveryCharge(subtotal, "express"))} />
        </Section>

        <Section n="IV" title="Payment">
          <div className="border border-ink/25 px-4 py-4">
            <p className="text-lg">UPI, cards, net banking or wallets</p>
            <p className="mt-1 font-ui text-xs text-ink-soft">
              {mode === "demo"
                ? "Demo mode: no payment gateway is connected on this copy of the site, so no money is taken."
                : "You choose how to pay in Razorpay's secure window. Card and UPI details never touch this site."}
            </p>
            {mode === "razorpay" && testKeys && (
              <p className="mt-2 font-ui text-xs text-oxblood">Razorpay test mode: use Razorpay&rsquo;s test card or UPI ID; no money is taken.</p>
            )}
          </div>
        </Section>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="border border-gold bg-parchment-deep/60 p-5 sm:p-6">
          <h2 className="font-display text-3xl">Your order</h2>
          <DoubleRule className="mt-3" />
          <ul className="divide-y divide-gold/40">
            {lines.map(({ line, product }) => (
              <li key={`${line.productId}-${line.variant}`} className="flex items-center gap-4 py-4">
                <div className="w-14 shrink-0">
                  <PlaceholderImage image={mainImage(product)} ratio="4 / 5" label="4:5" sizes="56px" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-display leading-tight">{product.name}</p>
                  <p className="text-sm text-ink-soft">
                    {line.variant ? `${product.variantLabel} ${line.variant} · ` : ""}Qty {line.quantity}
                  </p>
                </div>
                <p className="whitespace-nowrap">{formatINR(product.price * line.quantity)}</p>
              </li>
            ))}
          </ul>
          <dl className="space-y-1 border-t border-gold/60 pt-4">
            <Row term="Subtotal" value={formatINR(subtotal)} />
            <Row term="Delivery" value={shipping === 0 ? "Free" : formatINR(shipping)} />
            <div className="flex items-baseline justify-between border-t border-gold/60 pt-3">
              <dt className="label-caps">Total</dt>
              <dd className="text-2xl">{formatINR(total)}</dd>
            </div>
          </dl>

          {message && (
            <p
              role={message.tone === "error" ? "alert" : "status"}
              className={`mt-4 border px-3 py-2 ${message.tone === "error" ? "border-oxblood/50 text-oxblood" : "border-gold text-ink-soft"}`}
            >
              {message.text}
            </p>
          )}

          {mode === "off" ? (
            <div className="mt-6 text-center">
              <p className="italic text-ink-soft">Online payment is being set up. Until then, order on WhatsApp.</p>
              <a href={whatsappLink(whatsappOrder)} target="_blank" rel="noopener noreferrer" className="btn-solid mt-4 w-full">
                Order on WhatsApp
              </a>
            </div>
          ) : (
            <button type="submit" disabled={busy} aria-busy={busy && status !== "stuck"} className="btn-solid mt-6 w-full">
              {payLabel}
            </button>
          )}
          {status === "stuck" && (
            <a href={whatsappLink(`Hello ${site.name}, my payment went through but the site could not confirm my order.`)} target="_blank" rel="noopener noreferrer" className="btn-gold mt-3 w-full text-ink">
              Message us on WhatsApp
            </a>
          )}
          <p className="mt-3 text-center text-sm italic text-ink-soft">All pieces are imitation jewellery.</p>
        </div>
      </aside>
    </form>
  );
}

function Section({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="flex w-full items-baseline gap-4 border-b border-gold pb-2">
        <span className="label-caps text-ink-soft">{n}</span>
        <span className="font-display text-3xl">{title}</span>
      </legend>
      <div className="mt-6 space-y-5">{children}</div>
    </fieldset>
  );
}

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={`f-${id}`} className="label-caps mb-2 block">
        {label}
      </label>
      {children}
      {error ? (
        <p className="mt-1 font-ui text-xs text-oxblood" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1 font-ui text-xs text-ink-soft">{hint}</p>
      ) : null}
    </div>
  );
}

function Choice({ name, checked, onChange, label, hint, aside }: {
  name: string; checked: boolean; onChange: () => void; label: string; hint?: string; aside?: string;
}) {
  return (
    <label className={`flex cursor-pointer items-center gap-4 border px-4 py-3 transition-colors duration-500 ${checked ? "border-umber bg-parchment-deep/70" : "border-ink/25 hover:border-gold"}`}>
      <input type="radio" name={name} checked={checked} onChange={onChange} className="h-4 w-4 accent-[#1C140D]" />
      <span className="flex-1">
        <span className="block text-lg">{label}</span>
        {hint && <span className="block font-ui text-xs text-ink-soft">{hint}</span>}
      </span>
      {aside && <span className="whitespace-nowrap">{aside}</span>}
    </label>
  );
}

function Row({ term, value }: { term: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between">
      <dt className="text-ink-soft">{term}</dt>
      <dd>{value}</dd>
    </div>
  );
}
