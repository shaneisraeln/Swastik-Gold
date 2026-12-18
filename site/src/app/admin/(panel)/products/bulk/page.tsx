import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/auth";
import { PHOTO_BUCKET, supabaseUrl } from "@/lib/supabase/config";
import BulkAdd from "./BulkAdd";

export const instant = false;
export const metadata = { title: "Add many pieces" };

export default async function BulkAddPage({ searchParams }: PageProps<"/admin/products/bulk">) {
  const { tab } = await searchParams;
  const { supabase } = await requireAdminPage();
  const { data: categories } = await supabase.from("categories").select("id, name, slug").order("sort_order").order("name");

  return (
    <>
      <Link href="/admin/products" className="label-caps link-quiet text-ink-soft">← Products</Link>
      <h1 className="font-display mb-2 mt-3 text-5xl">Add many pieces</h1>
      <p className="mb-8 italic text-ink-soft">From a folder of photos, or from a spreadsheet. You can also update prices and stock in bulk with a spreadsheet.</p>
      {categories?.length ? (
        <BulkAdd
          categories={categories}
          initialTab={tab === "sheet" ? "sheet" : "photos"}
          photoPrefix={`${supabaseUrl}/storage/v1/object/public/${PHOTO_BUCKET}/`}
        />
      ) : (
        <p className="border border-gold p-6 italic">
          Create a category first. <Link href="/admin/categories/new" className="link-quiet not-italic">New category</Link>
        </p>
      )}
    </>
  );
}
