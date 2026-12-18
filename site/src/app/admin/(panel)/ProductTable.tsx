"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import PlaceholderImage from "@/components/PlaceholderImage";
import { ActionButton } from "@/components/admin/Fields";
import { setProductFlag } from "@/lib/admin/actions";
import type { CategoryRow, ProductRow } from "@/lib/catalog-db";
import { formatINR } from "@/lib/site";

export default function ProductTable({ products, categories }: { products: ProductRow[]; categories: Pick<CategoryRow, "id" | "name" | "slug">[] }) {
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const byId = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const list = products.filter(
    (p) => (category === "all" || p.category_id === category) && p.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  if (products.length === 0) {
    return (
      <div className="mt-12 border border-gold p-10 text-center">
        <p className="font-display text-3xl">No products yet</p>
        <p className="mt-2 italic text-ink-soft">Add the first piece, or load the sample catalogue with <code className="font-ui text-sm not-italic">npm run seed</code>.</p>
      </div>
    );
  }

  return (
    <>
      <div className="mt-8 flex flex-wrap gap-4 border-y border-gold/60 py-3">
        <input type="search" placeholder="Search by name" value={query} onChange={(e) => setQuery(e.target.value)} className="field max-w-xs" aria-label="Search products" />
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="field max-w-xs" aria-label="Filter by category">
          <option value="all">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      <ul className="divide-y divide-gold/40">
        {list.map((p) => {
          const cat = byId.get(p.category_id);
          return (
            <li key={p.id} className="flex items-center gap-4 py-3">
              <Link href={`/admin/products/${p.id}`} className="w-14 shrink-0">
                <PlaceholderImage image={p.images?.[0] ?? { src: null, alt: p.name }} ratio="4 / 5" label="4:5" sizes="56px" />
              </Link>
              <div className="min-w-0 flex-1">
                <Link href={`/admin/products/${p.id}`} className="font-display text-xl hover:text-oxblood">{p.name}</Link>
                <p className="font-ui text-xs text-ink-soft">
                  {cat?.name ?? "No category"} · {formatINR(p.price)}
                  {p.sample && <span className="ml-2 bg-oxblood px-1.5 py-0.5 text-parchment">SAMPLE</span>}
                  {!p.in_stock && <span className="ml-2 border border-ink/40 px-1.5 py-0.5">Sold out</span>}
                </p>
              </div>
              <ActionButton
                action={() => setProductFlag(p.id, "published", !p.published)}
                label={p.published ? `Hide ${p.name} from the shop` : `Show ${p.name} in the shop`}
                className={`label-caps shrink-0 border px-3 py-1.5 text-[0.62rem] ${p.published ? "border-gold text-ink" : "border-ink/30 text-ink-soft"}`}
              >
                {p.published ? "Live" : "Hidden"}
              </ActionButton>
              {p.published && cat && (
                <a href={`/${cat.slug}/${p.slug}`} target="_blank" rel="noopener" className="label-caps link-quiet hidden shrink-0 text-[0.62rem] sm:inline">
                  View ↗
                </a>
              )}
            </li>
          );
        })}
      </ul>
      {list.length === 0 && <p className="py-10 text-center italic text-ink-soft">No products match.</p>}
    </>
  );
}
