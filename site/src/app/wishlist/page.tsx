import type { Metadata } from "next";
import WishlistView from "./WishlistView";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

export default function WishlistPage() {
  return (
    <div className="px-4 pb-24 pt-28 sm:px-6 lg:px-10">
      <h1 className="font-display text-center text-5xl sm:text-6xl">Wishlist</h1>
      <p className="mt-3 text-center italic text-ink-soft">Pieces you have set aside. Saved on this device.</p>
      <WishlistView />
    </div>
  );
}
