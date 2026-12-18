import Link from "next/link";
import ProductForm from "@/components/admin/ProductForm";
import { requireAdminPage } from "@/lib/admin/auth";

export const instant = false;
export const metadata = { title: "Add a piece" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function NewProductPage({ searchParams }: PageProps<"/admin/products/new">) {
  const sp = await searchParams;
  const { supabase } = await requireAdminPage();
  const { data: categories } = await supabase.from("categories").select("id, name, slug").order("sort_order").order("name");
  const added = one(sp.added);
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <Link href="/admin/products" className="label-caps link-quiet text-ink-soft">← Products</Link>
        <Link href="/admin/products/bulk" className="label-caps link-quiet">Adding lots? Add many at once →</Link>
      </div>
      <h1 className="font-display mb-8 mt-3 text-5xl">Add a piece</h1>
      {/* key: a fresh, empty form after each "Save & add another" */}
      <ProductForm key={one(sp.t) ?? "new"} product={null} categories={categories ?? []} initialCategoryId={one(sp.category)} addedName={added} />
    </>
  );
}
