import type { SupabaseClient } from "@supabase/supabase-js";
import type { ProductInfo } from "./shared";

/** Every product (including hidden ones) by id, for naming pieces in reports. */
export async function loadProducts(supabase: SupabaseClient): Promise<Map<string, ProductInfo>> {
  const { data } = await supabase.from("products").select("id, name, slug, price, images, categories(slug)");
  const rows = (data ?? []) as unknown as {
    id: string;
    name: string;
    slug: string;
    price: number;
    images: { src: string | null }[] | null;
    categories: { slug: string } | null;
  }[];
  return new Map(
    rows.map((p) => [
      p.id,
      { id: p.id, name: p.name, price: p.price, image: p.images?.[0]?.src ?? null, href: `/${p.categories?.slug ?? ""}/${p.slug}` },
    ]),
  );
}
