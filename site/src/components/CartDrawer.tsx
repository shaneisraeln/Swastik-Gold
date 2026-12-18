"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { mainImage, productHref } from "@/lib/catalog-types";
import { useCatalog } from "@/lib/catalog-context";
import { useStore } from "@/lib/store";
import { formatINR, site } from "@/lib/site";
import { CloseIcon } from "./Icons";
import PlaceholderImage from "./PlaceholderImage";
import { DoubleRule } from "./Ornament";

export function useCartLines() {
  const { cart } = useStore();
  const { productById } = useCatalog();
  const lines = cart
    .map((l) => ({ line: l, product: productById(l.productId) }))
    .filter((x): x is { line: typeof x.line; product: NonNullable<typeof x.product> } => Boolean(x.product));
  const subtotal = lines.reduce((s, x) => s + x.product.price * x.line.quantity, 0);
  return { lines, subtotal };
}

/** Slide-in cart drawer from the right, parchment background (F8). */
export default function CartDrawer() {
  const { cartOpen, setCartOpen, setQuantity, removeFromCart } = useStore();
  const { lines, subtotal } = useCartLines();
  const closeBtn = useRef<HTMLButtonElement>(null);
  const remaining = site.freeDeliveryOver - subtotal;

  useEffect(() => {
    if (!cartOpen) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus();
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setCartOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      prevFocus?.focus?.();
    };
  }, [cartOpen, setCartOpen]);

  return (
    <AnimatePresence>
      {cartOpen && (
        <>
          <motion.div
            className="fixed inset-0 z-[70] bg-umber/60"
            onClick={() => setCartOpen(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            aria-hidden
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-title"
            className="fixed inset-y-0 right-0 z-[71] flex w-full max-w-md flex-col border-l border-gold bg-parchment [background-image:var(--grain)]"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.75, ease: [0.22, 0.61, 0.36, 1] }}
          >
            <header className="flex items-center justify-between px-5 pb-4 pt-5">
              <h2 id="cart-title" className="font-display text-3xl">
                Your bag
              </h2>
              <button ref={closeBtn} type="button" onClick={() => setCartOpen(false)} className="-mr-2 p-2" aria-label="Close bag">
                <CloseIcon />
              </button>
            </header>
            <DoubleRule className="mx-5" />

            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-6 px-8 text-center">
                <p className="italic text-ink-soft">Your bag is empty, for now.</p>
                <button type="button" className="btn-gold text-ink" onClick={() => setCartOpen(false)}>
                  Keep browsing
                </button>
              </div>
            ) : (
              <>
                <ul className="flex-1 divide-y divide-gold/40 overflow-y-auto px-5">
                  {lines.map(({ line, product }) => (
                    <li key={`${line.productId}-${line.variant}`} className="flex gap-4 py-5">
                      <Link href={productHref(product)} onClick={() => setCartOpen(false)} className="w-20 shrink-0">
                        <PlaceholderImage image={mainImage(product)} ratio="4 / 5" label="4:5" sizes="80px" />
                      </Link>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex items-start justify-between gap-3">
                          <Link href={productHref(product)} onClick={() => setCartOpen(false)} className="font-display text-xl leading-tight">
                            {product.name}
                          </Link>
                          <p className="whitespace-nowrap">{formatINR(product.price * line.quantity)}</p>
                        </div>
                        {line.variant && (
                          <p className="label-caps mt-1 text-ink-soft">
                            {product.variantLabel ?? "Option"} {line.variant}
                          </p>
                        )}
                        <div className="mt-auto flex items-center justify-between pt-3">
                          <Quantity
                            value={line.quantity}
                            onChange={(q) => setQuantity(line.productId, line.variant, q)}
                            label={product.name}
                          />
                          <button
                            type="button"
                            className="label-caps link-quiet text-ink-soft"
                            onClick={() => removeFromCart(line.productId, line.variant)}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
                <footer className="border-t border-gold px-5 pb-6 pt-4">
                  <div className="flex items-baseline justify-between">
                    <span className="label-caps">Subtotal</span>
                    <span className="text-2xl">{formatINR(subtotal)}</span>
                  </div>
                  <p className="mt-1 text-base italic text-ink-soft">
                    {remaining > 0
                      ? `Add ${formatINR(remaining)} more for free delivery. Delivery in 4–7 days.`
                      : "Free delivery on this order. Delivery in 4–7 days."}
                  </p>
                  <Link href="/checkout" onClick={() => setCartOpen(false)} className="btn-solid mt-4 w-full">
                    Checkout
                  </Link>
                </footer>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

export function Quantity({ value, onChange, label }: { value: number; onChange: (q: number) => void; label: string }) {
  return (
    <div className="flex items-center border border-ink/30" role="group" aria-label={`Quantity for ${label}`}>
      <button type="button" className="h-9 w-9 text-lg" onClick={() => onChange(value - 1)} aria-label="Decrease quantity">
        −
      </button>
      <span className="w-8 text-center tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className="h-9 w-9 text-lg disabled:opacity-40"
        onClick={() => onChange(value + 1)}
        disabled={value >= 10}
        aria-label="Increase quantity"
      >
        +
      </button>
    </div>
  );
}
