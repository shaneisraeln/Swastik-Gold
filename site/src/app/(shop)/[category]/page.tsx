import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import CategoryBanner from "@/components/CategoryBanner";
import Catalogue from "@/components/Catalogue";
import { DoubleRule, Ornament } from "@/components/Ornament";
import Reveal from "@/components/Reveal";
import PageFallback from "@/components/PageFallback";
import { getCategories, getCategory, getProductsByCategory } from "@/lib/catalog";

export async function generateStaticParams() {
  const categories = await getCategories();
  // Cache Components needs at least one param; the placeholder renders a 404.
  return categories.length ? categories.map((c) => ({ category: c.slug })) : [{ category: "__none__" }];
}

export async function generateMetadata({ params }: PageProps<"/[category]">): Promise<Metadata> {
  const { category: slug } = await params;
  const category = await getCategory(slug);
  if (!category) return {};
  return {
    title: category.name,
    description: category.intro,
    alternates: { canonical: `/${category.slug}` },
    openGraph: { title: `${category.name} · Swastik Gold`, description: category.intro },
  };
}

// The URL is read inside Suspense so all category links share one App Shell (instant navigation).
// Prebuilt categories still render in full on the server, because the catalogue read is cached.
export default function CategoryPage({ params }: PageProps<"/[category]">) {
  return (
    <Suspense fallback={<PageFallback />}>
      <CategoryContent params={params} />
    </Suspense>
  );
}

async function CategoryContent({ params }: Pick<PageProps<"/[category]">, "params">) {
  const { category: slug } = await params;
  const category = await getCategory(slug);
  if (!category) notFound();

  const products = await getProductsByCategory(category.slug);
  const others = (await getCategories()).filter((c) => c.slug !== category.slug);

  return (
    <>
      <CategoryBanner category={category} />

      <section id="catalogue" aria-label={`${category.name} catalogue`} className="scroll-mt-16 px-4 pb-20 pt-16 sm:px-6 lg:px-10">
        <Reveal className="mx-auto max-w-2xl">
          <DoubleRule />
          <p className="drop-cap py-8 text-xl leading-relaxed sm:text-2xl">{category.catalogueIntro}</p>
          <DoubleRule />
        </Reveal>

        <div className="mt-14">
          {products.length === 0 ? (
            <div className="py-16 text-center">
              <Ornament />
              <p className="font-display mt-6 text-3xl">Coming soon</p>
              <p className="mt-2 italic text-ink-soft">New pieces are being finished for this page.</p>
            </div>
          ) : (
            <Catalogue products={products} />
          )}
        </div>
      </section>

      <section aria-labelledby="more-title" className="border-t border-gold px-4 py-16 text-center sm:px-6">
        <h2 id="more-title" className="label-caps text-ink-soft">
          More from the collection
        </h2>
        <ul className="mt-6 flex flex-col items-center justify-center gap-4 sm:flex-row sm:flex-wrap sm:gap-x-12 sm:gap-y-4">
          {others.map((c) => (
            <li key={c.slug}>
              <Link href={`/${c.slug}`} className="font-display text-4xl hover:text-oxblood">
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
