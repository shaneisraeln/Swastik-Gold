"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import { AnimatePresence, motion } from "motion/react";
import { mainImage, productHref } from "@/lib/catalog-types";
import { useCatalog } from "@/lib/catalog-context";
import { formatINR } from "@/lib/site";
import { CloseIcon, SearchIcon } from "./Icons";
import PlaceholderImage from "./PlaceholderImage";


/** Search by product name (F13). Client-side over the catalogue; fine for a boutique-sized store. */
export default function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const { products, categoryName } = useCatalog();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => input.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const terms = q.split(/\s+/);
    return products
      .filter((p) => {
        const hay = `${p.name} ${categoryName(p.category)}`.toLowerCase();
        return terms.every((t) => hay.includes(t));
      })
      .slice(0, 12);
  }, [query, products, categoryName]);

  // Record what people look for (after they stop typing), including searches that find nothing.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    const t = setTimeout(() => track("search", { data: { q: q.slice(0, 80), results: results.length } }), 1200);
    return () => clearTimeout(t);
  }, [query, results.length]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Search"
          className="fixed inset-0 z-[60] flex flex-col bg-parchment [background-image:var(--grain)]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 0.61, 0.36, 1] }}
        >
          <div className="mx-auto flex w-full max-w-3xl items-center gap-3 border-b border-gold px-4 pb-4 pt-6 sm:px-6 sm:pt-10">
            <SearchIcon className="shrink-0 text-ink-soft" />
            <label htmlFor="site-search" className="sr-only">
              Search pieces by name
            </label>
            <input
              id="site-search"
              ref={input}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search the collection"
              autoComplete="off"
              className="font-display w-full bg-transparent text-2xl text-ink placeholder:text-ink-soft/70 focus:outline-none sm:text-4xl"
            />
            <button type="button" onClick={onClose} className="p-2" aria-label="Close search">
              <CloseIcon />
            </button>
          </div>

          <div className="mx-auto w-full max-w-3xl flex-1 overflow-y-auto px-4 py-6 sm:px-6">
            {query.trim().length >= 2 && results.length === 0 && (
              <p className="text-center italic text-ink-soft">Nothing by that name in the ledger yet.</p>
            )}
            {query.trim().length < 2 && (
              <p className="label-caps text-center text-ink-soft">Type a name, for example “jhumka” or “kada”</p>
            )}
            <ul className="divide-y divide-gold/40">
              {results.map((p) => (
                <li key={p.id}>
                  <Link href={productHref(p)} onClick={onClose} className="flex items-center gap-4 py-3 hover:bg-parchment-deep/60">
                    <div className="w-16 shrink-0">
                      <PlaceholderImage image={mainImage(p)} ratio="4 / 5" label="4:5" sizes="64px" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-display truncate text-xl">{p.name}</p>
                      <p className="label-caps mt-1 text-ink-soft">{categoryName(p.category)}</p>
                    </div>
                    <p className="whitespace-nowrap">{formatINR(p.price)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
