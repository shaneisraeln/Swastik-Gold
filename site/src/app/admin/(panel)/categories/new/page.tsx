import Link from "next/link";
import CategoryForm from "@/components/admin/CategoryForm";
import { requireAdminPage } from "@/lib/admin/auth";

export const instant = false;
export const metadata = { title: "New category" };

export default async function NewCategoryPage() {
  await requireAdminPage();
  return (
    <>
      <Link href="/admin/categories" className="label-caps link-quiet text-ink-soft">← Categories</Link>
      <h1 className="font-display mb-8 mt-3 text-5xl">New category</h1>
      <CategoryForm category={null} />
    </>
  );
}
