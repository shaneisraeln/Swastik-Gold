import Link from "next/link";
import { notFound } from "next/navigation";
import CategoryForm from "@/components/admin/CategoryForm";
import { ConfirmButton } from "@/components/admin/Fields";
import { requireAdminPage } from "@/lib/admin/auth";
import { deleteCategory } from "@/lib/admin/actions";
import type { CategoryRow } from "@/lib/catalog-db";

export const instant = false;
export const metadata = { title: "Edit category" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditCategoryPage({ params, searchParams }: PageProps<"/admin/categories/[id]">) {
  const { id } = await params;
  const { created } = await searchParams;
  if (!UUID.test(id)) notFound();

  const { supabase } = await requireAdminPage();
  const [cat, count] = await Promise.all([
    supabase.from("categories").select("*").eq("id", id).maybeSingle(),
    supabase.from("products").select("id", { count: "exact", head: true }).eq("category_id", id),
  ]);
  if (!cat.data) notFound();
  const category = cat.data as CategoryRow;
  const pieces = count.count ?? 0;

  return (
    <>
      <Link href="/admin/categories" className="label-caps link-quiet text-ink-soft">← Categories</Link>
      <div className="mb-8 mt-3 flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-5xl">{category.name}</h1>
        <div className="flex items-center gap-5">
          {category.published && (
            <a href={`/${category.slug}`} target="_blank" rel="noopener" className="label-caps link-quiet">View in shop ↗</a>
          )}
          {pieces === 0 ? (
            <ConfirmButton action={deleteCategory.bind(null, category.id)} confirmText={`Delete the “${category.name}” category permanently?`}>
              Delete
            </ConfirmButton>
          ) : (
            <span className="font-ui text-xs text-ink-soft">{pieces} pieces · move or delete them to remove this category</span>
          )}
        </div>
      </div>
      <CategoryForm category={category} justCreated={created === "1"} />
    </>
  );
}
