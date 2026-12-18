import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/auth";
import { moveCategory, setCategoryPublished } from "@/lib/admin/actions";
import PlaceholderImage from "@/components/PlaceholderImage";
import { ActionButton } from "@/components/admin/Fields";
import type { CategoryRow } from "@/lib/catalog-db";

export const instant = false;
export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const { supabase } = await requireAdminPage();
  const [cats, prods] = await Promise.all([
    supabase.from("categories").select("*").order("sort_order").order("name"),
    supabase.from("products").select("category_id, published"),
  ]);
  const categories = (cats.data ?? []) as CategoryRow[];
  const counts = new Map<string, { all: number; live: number }>();
  (prods.data ?? []).forEach((p) => {
    const c = counts.get(p.category_id) ?? { all: 0, live: 0 };
    c.all++;
    if (p.published) c.live++;
    counts.set(p.category_id, c);
  });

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
          {categories.map((c, i) => {
            const n = counts.get(c.id) ?? { all: 0, live: 0 };
            return (
              <li key={c.id} className="flex flex-wrap items-center gap-3 py-3 sm:flex-nowrap sm:gap-4">
                <span className="label-caps w-6 text-ink-soft">{String(i + 1).padStart(2, "0")}</span>
                <Link href={`/admin/categories/${c.id}`} className="w-24 shrink-0" tabIndex={-1} aria-hidden>
                  <PlaceholderImage image={c.banner?.src ? c.banner : { src: null, alt: c.name }} ratio="16 / 9" label="" sizes="96px" />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/admin/categories/${c.id}`} className="font-display text-2xl hover:text-oxblood">{c.name}</Link>
                  <p className="font-ui text-xs text-ink-soft">
                    /{c.slug} · <Link href={`/admin/products?category=${c.id}`} className="link-quiet">{n.live} live of {n.all} pieces</Link>
                    {!c.banner?.src && <span className="text-oxblood"> · no banner photo</span>}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link href={`/admin/products/new?category=${c.id}`} className="label-caps border border-ink/30 px-2.5 py-2 text-[0.6rem] hover:border-umber">+ Piece</Link>
                  <ActionButton
                    action={setCategoryPublished.bind(null, c.id, !c.published)}
                    label={c.published ? `Hide ${c.name} from the shop` : `Show ${c.name} in the shop`}
                    className={`label-caps w-20 border px-2 py-2 text-[0.6rem] ${c.published ? "border-gold bg-gold/15" : "border-ink/30 text-ink-soft"}`}
                  >
                    {c.published ? "Live" : "Hidden"}
                  </ActionButton>
                  <ActionButton action={moveCategory.bind(null, c.id, "up")} label={`Move ${c.name} up`} className="h-9 w-9 border border-ink/30 text-ink">
                    ↑
                  </ActionButton>
                  <ActionButton action={moveCategory.bind(null, c.id, "down")} label={`Move ${c.name} down`} className="h-9 w-9 border border-ink/30 text-ink">
                    ↓
                  </ActionButton>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}
