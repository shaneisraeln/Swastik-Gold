"use client";

import { createContext, useContext, useMemo } from "react";
import type { Catalog, Category, Product } from "./catalog-types";

type CatalogValue = Catalog & {
  productById: (id: string) => Product | undefined;
  categoryName: (slug: string) => string;
};

const CatalogContext = createContext<CatalogValue | null>(null);

/** Hands the server-loaded catalogue to client components (menu, search, bag, checkout, wishlist). */
export function CatalogProvider({ catalog, children }: { catalog: Catalog; children: React.ReactNode }) {
  const value = useMemo<CatalogValue>(() => {
    const byId = new Map(catalog.products.map((p) => [p.id, p]));
    const names = new Map(catalog.categories.map((c: Category) => [c.slug, c.name]));
    return {
      ...catalog,
      productById: (id) => byId.get(id),
      categoryName: (slug) => names.get(slug) ?? slug,
    };
  }, [catalog]);
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): CatalogValue {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error("useCatalog must be used inside <CatalogProvider>");
  return ctx;
}
