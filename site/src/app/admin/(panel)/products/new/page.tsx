import Link from "next/link";
import ProductForm from "@/components/admin/ProductForm";
import { requireAdminPage } from "@/lib/admin/auth";

export const instant = false;
export const metadata = { title: "New product" };

export default async function NewProductPage() {
  const { supabase } = await requireAdminPage();
  const { data: categories } = await supabase.from("categories").select("id, name, slug").order("sort_order").order("name");
  return (
    <>
      <Link href="/admin" className="label-caps link-quiet text-ink-soft">← Products</Link>
      <h1 className="font-display mb-8 mt-3 text-5xl">New product</h1>
      <ProductForm product={null} categories={categories ?? []} />
    </>
  );
}
