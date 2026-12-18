"use client";

import { useMemo, useState } from "react";
import type { Product } from "@/lib/catalog-types";
import NewsletterEntry from "./NewsletterEntry";
import { Ornament } from "./Ornament";
import Reveal from "./Reveal";

type Sort = "newest" | "price-asc" | "price-desc";
type Range = "all" | "u1000" | "1000-1500" | "1500-2000" | "o2000";

const RANGES: Record<Range, { label: string; test: (p: number) => boolean }> = {
  all: { label: "All prices", test: () => true },
  u1000: { label: "Under ₹1,000", test: (p) => p < 1000 },
  "1000-1500": { label: "₹1,000 – ₹1,500", test: (p) => p >= 1000 && p <= 1500 },
  "1500-2000": { label: "₹1,500 – ₹2,000", test: (p) => p > 1500 && p <= 2000 },
  o2000: { label: "Over ₹2,000", test: (p) => p > 2000 },
};

const GROUP = 4; // an ornament after every few entries

/** Newsletter-style catalogue with a minimal sort + price row (F5, F12). */
export default function Catalogue({ products }: { products: Product[] }) {
  const [sort, setSort] = useState<Sort>("newest");
  const [range, setRange] = useState<Range>("all");

  const list = useMemo(() => {
    const filtered = products.filter((p) => RANGES[range].test(p.price));
    return filtered.slice().sort((a, b) => {
      if (sort === "price-asc") return a.price - b.price;
      if (sort === "price-desc") return b.price - a.price;
      return b.created.localeCompare(a.created);
    });
  }, [products, sort, range]);

  const groups: Product[][] = [];
  for (let i = 0; i < list.length; i += GROUP) groups.push(list.slice(i, i + GROUP));

  return (
    <div>
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 border-y border-gold/60 py-3">
        <p className="label-caps text-ink-soft" aria-live="polite">
          {list.length} {list.length === 1 ? "piece" : "pieces"}
        </p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <label className="label-caps flex items-center gap-2">
            Sort
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="cursor-pointer border-b border-ink/40 bg-transparent py-1 pr-1 font-serif text-base normal-case tracking-normal focus:border-gold focus:outline-none"
            >
              <option value="newest">Newest</option>
              <option value="price-asc">Price, low to high</option>
              <option value="price-desc">Price, high to low</option>
            </select>
          </label>
          <label className="label-caps flex items-center gap-2">
            Price
            <select
              value={range}
              onChange={(e) => setRange(e.target.value as Range)}
              className="cursor-pointer border-b border-ink/40 bg-transparent py-1 pr-1 font-serif text-base normal-case tracking-normal focus:border-gold focus:outline-none"
            >
              {Object.entries(RANGES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {list.length === 0 ? (
        <p className="py-20 text-center italic text-ink-soft">
          No pieces in this range.{" "}
          <button type="button" className="link-quiet" onClick={() => setRange("all")}>
            Show all prices
          </button>
        </p>
      ) : (
        <div className="mx-auto mt-12 max-w-[1200px]">
          {groups.map((group, g) => (
            <div key={`${sort}-${range}-${g}`}>
              {g > 0 && <Ornament className="my-14" />}
              <div className="relative grid grid-flow-row-dense gap-y-14 md:grid-cols-2 md:gap-x-20 md:before:absolute md:before:inset-y-0 md:before:left-1/2 md:before:w-px md:before:bg-gold/50">
                {group.map((p, i) => {
                  const n = g * GROUP + i + 1;
                  const feature = p.featured && sort === "newest" && range === "all";
                  return (
                    <Reveal
                      key={p.id}
                      className={
                        feature
                          ? "relative z-[1] bg-parchment [background-image:var(--grain)] md:col-span-2 md:border-y md:border-gold/50 md:py-10"
                          : "border-t border-gold/40 pt-10 first:border-t-0 first:pt-0 md:border-t-0 md:pt-0"
                      }
                    >
                      <NewsletterEntry product={p} number={n} flip={n % 2 === 0} feature={feature} />
                    </Reveal>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
