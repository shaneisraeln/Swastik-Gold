import Link from "next/link";
import { notFound } from "next/navigation";
import ProductForm from "@/components/admin/ProductForm";
import { ActionButton, ConfirmButton } from "@/components/admin/Fields";
import { requireAdminPage } from "@/lib/admin/auth";
import { deleteProduct, duplicateProduct } from "@/lib/admin/actions";
import type { ProductRow } from "@/lib/catalog-db";

export const instant = false;
export const metadata = { title: "Edit product" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditProductPage({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  const { id } = await params;
  const { created, copied } = await searchParams;
  if (!UUID.test(id)) notFound();

  const { supabase } = await requireAdminPage();
  const [prod, cats] = await Promise.all([
    supabase.from("products").select("*").eq("id", id).maybeSingle(),
    supabase.from("categories").select("id, name, slug").order("sort_order").order("name"),
  ]);
  if (!prod.data) notFound();
  const product = prod.data as ProductRow;
  const category = cats.data?.find((c) => c.id === product.category_id);
  const remove = deleteProduct.bind(null, product.id);

  return (
    <>
      <Link href="/admin/products" className="label-caps link-quiet text-ink-soft">← Products</Link>
      <div className="mb-8 mt-3 flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-5xl">{product.name}</h1>
        <div className="flex items-center gap-5">
          {product.published && category && (
            <a href={`/${category.slug}/${product.slug}`} target="_blank" rel="noopener" className="label-caps link-quiet">View in shop ↗</a>
          )}
          <ActionButton action={duplicateProduct.bind(null, product.id)} className="label-caps link-quiet">
            Duplicate
          </ActionButton>
          <ConfirmButton action={remove} confirmText={`Delete “${product.name}” permanently? This cannot be undone.`}>
            Delete
          </ConfirmButton>
        </div>
      </div>
      {copied === "1" && (
        <p className="mb-6 border border-gold bg-gold/10 px-4 py-3">
          This is a copy, hidden from the shop. Change the name and photos, then tick “Show in the shop” and save.
        </p>
      )}
      {product.sample && (
        <p className="mb-6 border border-oxblood/50 px-4 py-3 text-oxblood">
          This is a sample piece. Replace its name, price, words and photos, then save. It stops being marked as sample once saved.
        </p>
      )}
      <ProductForm product={product} categories={cats.data ?? []} justCreated={created === "1"} />
    </>
  );
}
