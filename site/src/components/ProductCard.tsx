"use client";

import Link from "next/link";
import type { ProductSummary, ImageRef } from "@/lib/catalog-types";
import { productHref } from "@/lib/catalog-types";
import { formatINR } from "@/lib/site";
import { useStore } from "@/lib/store";
import PlaceholderImage from "./PlaceholderImage";

/** Photo on parchment, name, price. No badges, ratings or stickers (PRD §7). */
export default function ProductCard({
  product,
  altImage,
  sizes = "(min-width: 1024px) 25vw, 50vw",
}: {
  product: ProductSummary;
  altImage?: ImageRef;
  sizes?: string;
}) {
  const { inWishlist, toggleWishlist, ready } = useStore();
  const saved = ready && inWishlist(product.id);
  const href = productHref(product);

  return (
    <article className="group relative">
      <Link href={href} className="block" aria-label={`${product.name}, ${formatINR(product.price)}`}>
        <div className="relative border border-gold/30 bg-parchment-deep p-2 transition-colors duration-700 group-hover:border-gold">
          <div className="relative">
            <PlaceholderImage image={product.image} ratio="4 / 5" label="Product · 4:5" sizes={sizes} />
            {altImage && (
              <div className="absolute inset-0 opacity-0 transition-opacity duration-700 ease-soft [@media(hover:hover)]:group-hover:opacity-100">
                <PlaceholderImage image={altImage} ratio="4 / 5" label="Second view · 4:5" sizes={sizes} />
              </div>
            )}
          </div>
        </div>
        <div className="mt-3 text-center">
          <h3 className="font-display text-lg leading-snug sm:text-xl">{product.name}</h3>
          <p className="mt-1 text-ink-soft">{formatINR(product.price)}</p>
        </div>
      </Link>
      <div className="mt-1 text-center">
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-pressed={saved}
          className={`label-caps link-quiet text-[0.65rem] text-ink-soft transition-opacity duration-500 ${
            saved ? "opacity-100" : "opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100"
          }`}
        >
          {saved ? "♥ Saved to wishlist" : "Add to wishlist"}
        </button>
      </div>
    </article>
  );
}
