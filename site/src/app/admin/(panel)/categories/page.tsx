import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/auth";
import { moveCategory } from "@/lib/admin/actions";
import { ActionButton } from "@/components/admin/Fields";
import type { CategoryRow } from "@/lib/catalog-db";

export const instant = false;
export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const { supabase } = await requireAdminPage();
  const [cats, prods] = await Promise.all([
    supabase.from("categories").select("*").order("sort_order").order("name"),
    supabase.from("products").select("category_id"),
  ]);
  const categories = (cats.data ?? []) as CategoryRow[];
  const counts = new Map<string, number>();
  (prods.data ?? []).forEach((p) => counts.set(p.category_id, (counts.get(p.category_id) ?? 0) + 1));

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-5xl">Categories</h1>
          <p className="mt-1 italic text-ink-soft">The order here is the order of the menu and the home page sections.</p>
        </div>
        <Link href="/admin/categories/new" className="btn-solid">New category</Link>
      </div>

      {cats.error && <p role="alert" className="mt-8 border border-oxblood/50 p-4 text-oxblood">Could not load categories: {cats.error.message}</p>}

      {categories.length === 0 && !cats.error ? (
        <div className="mt-12 border border-gold p-10 text-center">
          <p className="font-display text-3xl">No categories yet</p>
          <p className="mt-2 italic text-ink-soft">Create one to start adding pieces.</p>
        </div>
      ) : (
        <ol className="mt-8 divide-y divide-gold/40 border-y border-gold/60">
          {categories.map((c, i) => (
            <li key={c.id} className="flex items-center gap-4 py-3">
              <span className="label-caps w-8 text-ink-soft">{String(i + 1).padStart(2, "0")}</span>
              <div className="min-w-0 flex-1">
                <Link href={`/admin/categories/${c.id}`} className="font-display text-2xl hover:text-oxblood">{c.name}</Link>
                <p className="font-ui text-xs text-ink-soft">
                  /{c.slug} · {counts.get(c.id) ?? 0} pieces{!c.published && " · Hidden"}
                </p>
              </div>
              <div className="flex gap-1">
                <ActionButton action={moveCategory.bind(null, c.id, "up")} label={`Move ${c.name} up`} className="h-9 w-9 border border-ink/30 disabled:opacity-30">
                  ↑
                </ActionButton>
                <ActionButton action={moveCategory.bind(null, c.id, "down")} label={`Move ${c.name} down`} className="h-9 w-9 border border-ink/30 disabled:opacity-30">
                  ↓
                </ActionButton>
              </div>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
