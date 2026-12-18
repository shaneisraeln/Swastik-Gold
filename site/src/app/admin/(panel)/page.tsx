import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/auth";
import type { CategoryRow, ProductRow } from "@/lib/catalog-db";
import ProductTable from "./ProductTable";

export const instant = false;
export const metadata = { title: "Products" };

export default async function ProductsPage() {
  const { supabase } = await requireAdminPage();
  const [cats, prods] = await Promise.all([
    supabase.from("categories").select("id, name, slug").order("sort_order").order("name"),
    supabase.from("products").select("*").order("created_at", { ascending: false }),
  ]);
  const error = cats.error ?? prods.error;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-5xl">Products</h1>
          <p className="mt-1 italic text-ink-soft">{prods.data?.length ?? 0} pieces</p>
        </div>
        <Link href="/admin/products/new" className="btn-solid">New product</Link>
      </div>
      {error ? (
        <p role="alert" className="mt-8 border border-oxblood/50 p-4 text-oxblood">Could not load products: {error.message}</p>
      ) : (
        <ProductTable
          products={(prods.data ?? []) as ProductRow[]}
          categories={(cats.data ?? []) as Pick<CategoryRow, "id" | "name" | "slug">[]}
        />
      )}
    </>
  );
}
