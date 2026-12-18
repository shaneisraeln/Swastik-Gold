"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { mainImage } from "@/lib/catalog-types";
import { useCatalog } from "@/lib/catalog-context";
import { PAYMENT_METHODS, startPayment, type PaymentMethod } from "@/lib/payments";
import { formatINR, site } from "@/lib/site";
import { useStore, type Order } from "@/lib/store";
import { useCartLines } from "./CartDrawer";
import PlaceholderImage from "./PlaceholderImage";
import { DoubleRule } from "./Ornament";

const STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
  "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana",
  "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands", "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
];

type Fields = {
  name: string;
  email: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
};

const empty: Fields = { name: "", email: "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "" };

function validate(f: Fields): Partial<Record<keyof Fields, string>> {
  const e: Partial<Record<keyof Fields, string>> = {};
  if (f.name.trim().length < 2) e.name = "Please enter your full name.";
  if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = "Please enter a valid email address.";
  if (!/^[6-9]\d{9}$/.test(f.phone.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, ""))) e.phone = "Please enter a 10-digit Indian mobile number.";
  if (f.line1.trim().length < 4) e.line1 = "Please enter your house and street.";
  if (f.city.trim().length < 2) e.city = "Please enter your city.";
  if (!f.state) e.state = "Please choose your state.";
  if (!/^[1-9]\d{5}$/.test(f.pincode.trim())) e.pincode = "Please enter a 6-digit PIN code.";
  return e;
}

function makeOrderId() {
  const n = Math.floor(100000 + Math.random() * 900000);
  return `SG-${n}`;
}

export default function CheckoutForm() {
  const router = useRouter();
  const { ready, clearCart, addOrder, cart } = useStore();
  const { productById } = useCatalog();
  const { lines, subtotal } = useCartLines();
  const [fields, setFields] = useState<Fields>(empty);
  const [errors, setErrors] = useState<Partial<Record<keyof Fields, string>>>({});
  const [delivery, setDelivery] = useState<"standard" | "express">("standard");
  const [payment, setPayment] = useState<PaymentMethod>("upi");
  const [status, setStatus] = useState<"idle" | "paying" | "error">("idle");
  const [message, setMessage] = useState("");

  const standardFee = subtotal >= site.freeDeliveryOver ? 0 : site.deliveryFee;
  const shipping = (delivery === "express" ? standardFee + 120 : standardFee);
  const total = subtotal + shipping;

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

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate(fields);
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) {
      document.getElementById(`f-${first}`)?.focus();
      return;
    }

    // Re-check stock at payment (PRD §13). With a backend this happens on the server.
    const unavailable = cart.find((l) => {
      const p = productById(l.productId);
      if (!p || !p.inStock) return true;
      if (l.variant) return (p.variants.find((v) => v.label === l.variant)?.stock ?? 0) < l.quantity;
      return false;
    });
    if (unavailable) {
      setStatus("error");
      setMessage("One piece in your bag has just sold out. Please review your bag.");
      return;
    }

    setStatus("paying");
    setMessage("");
    const result = await startPayment(payment, total);
    if (!result.ok) {
      setStatus("error");
      setMessage(result.error);
      return;
    }

    const order: Order = {
      id: makeOrderId(),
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
      payment: PAYMENT_METHODS.find((m) => m.id === payment)!.label,
      paymentStatus: result.status,
      deliveryStatus: "processing",
      subtotal,
      shipping,
      total,
    };
    addOrder(order);
    try {
      sessionStorage.setItem("sg_last_order", order.id);
    } catch {}
    router.push("/order/confirmation");
    clearCart();
  };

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
            label="Express, 2–3 days" aside={formatINR(standardFee + 120)} />
        </Section>

        <Section n="IV" title="Payment">
          {PAYMENT_METHODS.map((m) => (
            <Choice key={m.id} name="payment" checked={payment === m.id} onChange={() => setPayment(m.id)}
              label={m.label} hint={m.hint} />
          ))}
          <p className="font-ui text-xs text-ink-soft">
            Payments go through a secure hosted gateway; card details never touch this site. Test mode: no money is taken.
          </p>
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
            <p role="alert" className="mt-4 border border-oxblood/50 px-3 py-2 text-oxblood">
              {message}
            </p>
          )}

          <button type="submit" disabled={status === "paying"} className="btn-solid mt-6 w-full">
            {status === "paying" ? "Processing…" : `Pay ${formatINR(total)}`}
          </button>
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
