import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/auth";
import type { CategoryRow, ProductRow } from "@/lib/catalog-db";
import ProductTable from "./ProductTable";

export const instant = false;
export const metadata = { title: "Products" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  const sp = await searchParams;
  const { supabase } = await requireAdminPage();
  const [cats, prods] = await Promise.all([
    supabase.from("categories").select("id, name, slug").order("sort_order").order("name"),
    supabase.from("products").select("*").order("updated_at", { ascending: false }),
  ]);
  const error = cats.error ?? prods.error;
  const products = (prods.data ?? []) as ProductRow[];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-5xl">Products</h1>
          <p className="mt-1 italic text-ink-soft">
            {products.length} pieces · tick pieces to change many at once · click a price to change it
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/admin/products/bulk" className="btn-gold px-5 text-ink">Add many</Link>
          <Link href="/admin/products/new" className="btn-solid px-5">Add a piece</Link>
        </div>
      </div>
      {error ? (
        <p role="alert" className="mt-8 border border-oxblood/50 p-4 text-oxblood">Could not load products: {error.message}</p>
      ) : (
        <ProductTable
          products={products}
          categories={(cats.data ?? []) as Pick<CategoryRow, "id" | "name" | "slug">[]}
          initial={{ status: one(sp.status), category: one(sp.category), q: one(sp.q) }}
        />
      )}
    </>
  );
}
