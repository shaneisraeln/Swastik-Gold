"use client";

import { useEffect, useRef, useState } from "react";
import type { Product } from "@/lib/catalog-types";
import { formatINR, site, whatsappLink } from "@/lib/site";
import { useStore } from "@/lib/store";
import { track } from "@/lib/analytics";
import { HeartIcon, WhatsAppIcon } from "./Icons";

/** Variants, add to cart, wishlist, WhatsApp order, sticky mobile bar (F7, F11, F17). */
export default function ProductPurchase({ product }: { product: Product }) {
  const { addToCart, setCartOpen, toggleWishlist, inWishlist, ready } = useStore();
  const hasVariants = product.variants.length > 0;
  const firstAvailable = product.variants.find((v) => v.stock > 0)?.label ?? null;
  const [variant, setVariant] = useState<string | null>(hasVariants ? firstAvailable : null);
  const [added, setAdded] = useState(false);
  const [showSticky, setShowSticky] = useState(false);
  const mainButton = useRef<HTMLButtonElement>(null);

  const soldOut = !product.inStock || (hasVariants && !firstAvailable);
  const saved = ready && inWishlist(product.id);

  useEffect(() => {
    track("product_view", { productId: product.id, data: { price: product.price } });
  }, [product.id, product.price]);

  // Sticky bar on mobile appears once the main button scrolls out of view.
  useEffect(() => {
    const el = mainButton.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setShowSticky(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const add = () => {
    if (soldOut || (hasVariants && !variant)) return;
    addToCart(product.id, variant);
    setAdded(true);
    setCartOpen(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const waText = `Hello Swastik Gold, I would like to order:\n${product.name}${variant ? ` (${product.variantLabel} ${variant})` : ""}\n${formatINR(product.price)}\n${site.url}/${product.category}/${product.slug}`;

  return (
    <div>
      {hasVariants && (
        <fieldset className="mt-8">
          <legend className="label-caps mb-3">
            {product.variantLabel ?? "Option"}: <span className="font-serif normal-case tracking-normal text-base">{variant ?? "Choose one"}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {product.variants.map((v) => {
              const out = v.stock <= 0;
              const selected = variant === v.label;
              return (
                <button
                  key={v.label}
                  type="button"
                  disabled={out}
                  onClick={() => setVariant(v.label)}
                  aria-pressed={selected}
                  className={`min-w-14 border px-4 py-2 text-lg transition-colors duration-500 ${
                    selected ? "border-umber bg-umber text-parchment" : "border-ink/40 hover:border-gold"
                  } ${out ? "cursor-not-allowed line-through opacity-40" : ""}`}
                  aria-label={`${product.variantLabel ?? "Option"} ${v.label}${out ? ", sold out" : ""}`}
                >
                  {v.label}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <div className="mt-8 flex gap-3">
        <button ref={mainButton} type="button" onClick={add} disabled={soldOut} className="btn-solid flex-1">
          {soldOut ? "Sold out" : added ? "Added to bag" : "Add to bag"}
        </button>
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-pressed={saved}
          aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
          className="flex w-14 items-center justify-center border border-ink/40 transition-colors duration-500 hover:border-gold"
        >
          <HeartIcon filled={saved} className={saved ? "text-oxblood" : ""} />
        </button>
      </div>

      <a
        href={whatsappLink(waText)}
        onClick={() => track("whatsapp_click", { productId: product.id })}
        target="_blank"
        rel="noopener noreferrer"
        className="label-caps link-quiet mt-4 inline-flex items-center gap-2 text-ink-soft"
      >
        <WhatsAppIcon /> Or order on WhatsApp
      </a>

      {/* Sticky add-to-cart on mobile. */}
      <div
        className={`fixed inset-x-0 bottom-0 z-30 border-t border-gold bg-parchment px-4 py-3 [background-image:var(--grain)] transition-transform duration-700 ease-soft lg:hidden ${
          showSticky ? "translate-y-0" : "translate-y-full"
        }`}
        aria-hidden={!showSticky}
      >
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="font-display truncate text-lg leading-tight">{product.name}</p>
            <p className="text-base text-ink-soft">
              {formatINR(product.price)}
              {variant ? ` · ${product.variantLabel} ${variant}` : ""}
            </p>
          </div>
          <button type="button" onClick={add} disabled={soldOut} className="btn-solid px-5" tabIndex={showSticky ? 0 : -1}>
            {soldOut ? "Sold out" : "Add to bag"}
          </button>
        </div>
      </div>
    </div>
  );
}
