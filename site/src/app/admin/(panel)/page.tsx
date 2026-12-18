import Link from "next/link";
import PlaceholderImage from "@/components/PlaceholderImage";
import { requireAdminPage } from "@/lib/admin/auth";
import type { CategoryRow, ProductRow } from "@/lib/catalog-db";
import { formatINR } from "@/lib/site";
import { ordersTableMissing } from "./orders/parts";

export const instant = false;
export const metadata = { title: "Overview" };

type P = Pick<ProductRow, "id" | "name" | "price" | "published" | "in_stock" | "sample" | "images" | "category_id" | "updated_at" | "description">;
type C = Pick<CategoryRow, "id" | "name" | "slug" | "published">;

export default async function OverviewPage() {
  const { supabase } = await requireAdminPage();
  const [prods, cats, toPack] = await Promise.all([
    supabase.from("products").select("id, name, price, published, in_stock, sample, images, category_id, updated_at, description").order("updated_at", { ascending: false }),
    supabase.from("categories").select("id, name, slug, published").order("sort_order").order("name"),
    supabase.from("orders").select("id").eq("payment_status", "paid").in("fulfilment", ["new", "packed"]),
  ]);
  const ordersOff = ordersTableMissing(toPack.error);
  const ordersToPack = toPack.data?.length ?? 0;
  const error = prods.error ?? cats.error;
  const products = (prods.data ?? []) as P[];
  const categories = (cats.data ?? []) as C[];

  const live = products.filter((p) => p.published);
  const hidden = products.filter((p) => !p.published);
  const soldOut = products.filter((p) => !p.in_stock);
  const samples = products.filter((p) => p.sample);
  const noPhotos = products.filter((p) => !p.images?.some((i) => i?.src));
  const noWords = products.filter((p) => !p.description?.trim());

  const stats = [
    { label: "Orders to pack", value: ordersToPack, href: "/admin/orders" },
    { label: "Live in the shop", value: live.length, href: "/admin/products?status=live" },
    { label: "Hidden", value: hidden.length, href: "/admin/products?status=hidden" },
    { label: "Sold out", value: soldOut.length, href: "/admin/products?status=soldout" },
  ];
  const todo = [
    { count: ordersToPack, text: ordersToPack === 1 ? "paid order to pack and send" : "paid orders to pack and send", href: "/admin/orders" },
    { count: samples.length, text: "sample pieces to replace or delete before launch", href: "/admin/products?status=sample" },
    { count: noPhotos.length, text: "pieces without photos", href: "/admin/products?status=nophotos" },
    { count: noWords.length, text: "pieces without a catalogue description", href: "/admin/products?status=nowords" },
    { count: categories.filter((c) => !c.published).length, text: "hidden categories", href: "/admin/categories" },
  ].filter((t) => t.count > 0);
  if (ordersOff) todo.unshift({ count: 1, text: "step left to switch on orders: run 0002_orders.sql in Supabase", href: "/admin/orders" });

  const catName = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <>
      <h1 className="font-display text-5xl">Overview</h1>
      <p className="mt-1 italic text-ink-soft">Everything in the shop at a glance.</p>

      {error && <p role="alert" className="mt-8 border border-oxblood/50 p-4 text-oxblood">Could not load the shop data: {error.message}</p>}

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        <Link href="/admin/products/new" className="btn-solid justify-center">Add a piece</Link>
        <Link href="/admin/products/bulk" className="btn-gold justify-center text-ink">Add many pieces</Link>
        <Link href="/admin/categories/new" className="btn-gold justify-center text-ink">New category</Link>
      </div>

      <dl className="mt-8 grid grid-cols-2 gap-px border border-gold/60 bg-gold/40 lg:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="bg-parchment p-5 [background-image:var(--grain)] hover:bg-placeholder/60">
            <dt className="label-caps text-ink-soft">{s.label}</dt>
            <dd className="font-display mt-1 text-5xl">{s.value}</dd>
          </Link>
        ))}
      </dl>

      <section className="mt-10" aria-labelledby="todo-title">
        <h2 id="todo-title" className="font-display text-3xl">To do</h2>
        {todo.length === 0 ? (
          <p className="mt-3 italic text-ink-soft">Nothing waiting. Every piece has photos and words.</p>
        ) : (
          <ul className="mt-3 divide-y divide-gold/40 border-y border-gold/60">
            {todo.map((t) => (
              <li key={t.href + t.text}>
                <Link href={t.href} className="flex items-center gap-4 py-3 hover:text-oxblood">
                  <span className="font-display w-12 text-right text-3xl text-oxblood">{t.count}</span>
                  <span className="flex-1 text-lg">{t.text}</span>
                  <span aria-hidden className="label-caps text-ink-soft">Review →</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_18rem]">
        <section aria-labelledby="recent-title">
          <div className="flex items-baseline justify-between">
            <h2 id="recent-title" className="font-display text-3xl">Recently changed</h2>
            <Link href="/admin/products" className="label-caps link-quiet">All pieces →</Link>
          </div>
          <ul className="mt-3 divide-y divide-gold/40 border-y border-gold/60">
            {products.slice(0, 6).map((p) => (
              <li key={p.id}>
                <Link href={`/admin/products/${p.id}`} className="flex items-center gap-4 py-2.5 hover:text-oxblood">
                  <span className="w-11 shrink-0">
                    <PlaceholderImage image={p.images?.[0] ?? { src: null, alt: p.name }} ratio="4 / 5" label="" sizes="44px" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="font-display block truncate text-xl">{p.name}</span>
                    <span className="font-ui block text-xs text-ink-soft">
                      {catName.get(p.category_id) ?? "No category"} · {formatINR(p.price)}
                      {!p.published && " · Hidden"}
                      {!p.in_stock && " · Sold out"}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
            {products.length === 0 && <li className="py-6 italic text-ink-soft">No pieces yet.</li>}
          </ul>
        </section>

        <section aria-labelledby="cats-title">
          <div className="flex items-baseline justify-between">
            <h2 id="cats-title" className="font-display text-3xl">Categories</h2>
            <Link href="/admin/categories" className="label-caps link-quiet">Manage →</Link>
          </div>
          <ul className="mt-3 divide-y divide-gold/40 border-y border-gold/60">
            {categories.map((c) => {
              const inCat = products.filter((p) => p.category_id === c.id);
              return (
                <li key={c.id}>
                  <Link href={`/admin/products?category=${c.id}`} className="flex items-baseline justify-between gap-3 py-2.5 hover:text-oxblood">
                    <span className="text-lg">{c.name}{!c.published && <span className="font-ui text-xs text-ink-soft"> · hidden</span>}</span>
                    <span className="font-ui text-xs text-ink-soft">{inCat.filter((p) => p.published).length} live / {inCat.length}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </>
  );
}
