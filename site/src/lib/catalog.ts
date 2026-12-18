// Server-side catalogue reads. Cached and tagged "catalog"; admin saves call updateTag("catalog").
import { cacheLife, cacheTag } from "next/cache";
import sample from "@/data/catalog.json";
import type { Catalog, Category, Product } from "./catalog-types";
import { rowToCategory, rowToProduct, type CategoryRow, type ProductRow } from "./catalog-db";
import { publicClient } from "./supabase/public";
import { supabaseConfigured } from "./supabase/config";

export * from "./catalog-types";

export const CATALOG_TAG = "catalog";

async function loadFromSupabase(): Promise<Catalog> {
  const db = publicClient();
  const [cats, prods] = await Promise.all([
    db.from("categories").select("*").order("sort_order").order("name"),
    db.from("products").select("*").order("created_at", { ascending: false }),
  ]);
  if (cats.error) throw new Error(`Could not load categories: ${cats.error.message}`);
  if (prods.error) throw new Error(`Could not load products: ${prods.error.message}`);

  const categories = (cats.data as CategoryRow[]).map(rowToCategory);
  const slugById = new Map((cats.data as CategoryRow[]).map((c) => [c.id, c.slug]));
  const products = (prods.data as ProductRow[])
    .filter((p) => slugById.has(p.category_id))
    .map((p) => rowToProduct(p, slugById.get(p.category_id)!));
  return { categories, products };
}

function loadSample(): Catalog {
  const categories = (sample.categories as Category[]).slice().sort((a, b) => a.order - b.order);
  return { categories, products: sample.products as Product[] };
}

/** The whole published catalogue: one cached read shared by every page. */
export async function getCatalog(): Promise<Catalog> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
  return supabaseConfigured ? loadFromSupabase() : loadSample();
}

export async function getCategories(): Promise<Category[]> {
  return (await getCatalog()).categories;
}

export async function getCategory(slug: string): Promise<Category | undefined> {
  return (await getCategories()).find((c) => c.slug === slug);
}

export async function getProducts(): Promise<Product[]> {
  return (await getCatalog()).products;
}

export async function getProductsByCategory(slug: string): Promise<Product[]> {
  return (await getProducts()).filter((p) => p.category === slug);
}

export async function getProduct(categorySlug: string, productSlug: string): Promise<Product | undefined> {
  return (await getProducts()).find((p) => p.category === categorySlug && p.slug === productSlug);
}
