"use client";

import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { getProductById, toSummary } from "@/lib/catalog";
import { useStore } from "@/lib/store";

export default function WishlistView() {
  const { wishlist, ready } = useStore();
  if (!ready) return null;

  const products = wishlist.map(getProductById).filter((p) => p !== undefined);

  if (products.length === 0) {
    return (
      <div className="py-20 text-center">
        <p className="italic text-ink-soft">Nothing saved yet. Tap “Add to wishlist” on any piece.</p>
        <Link href="/collection" className="btn-gold mt-8 text-ink">
          Browse the collection
        </Link>
      </div>
    );
  }

  return (
    <ul className="mx-auto mt-14 grid max-w-[1280px] grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4 lg:gap-x-8">
      {products.map((p) => (
        <li key={p.id}>
          <ProductCard product={toSummary(p)} altImage={p.images[1]} />
        </li>
      ))}
    </ul>
  );
}
