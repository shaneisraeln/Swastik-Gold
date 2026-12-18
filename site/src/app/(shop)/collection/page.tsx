import type { Metadata } from "next";
import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { RuledHeading } from "@/components/Ornament";
import Reveal from "@/components/Reveal";
import { getCatalog, toSummary } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "All pieces",
  description: "Every piece in the Swastik Gold collection: bracelets, chains, earrings and bangles.",
};

export default async function CollectionPage() {
  const { categories, products: all } = await getCatalog();
  return (
    <div className="px-4 pb-24 pt-28 sm:px-6 lg:px-10">
      <RuledHeading as="h1">All pieces</RuledHeading>
      {categories.map((c) => {
        const products = all.filter((p) => p.category === c.slug);
        if (products.length === 0) return null;
        return (
          <section key={c.slug} aria-labelledby={`h-${c.slug}`} className="mx-auto mt-16 max-w-[1280px]">
            <div className="flex items-baseline justify-between border-b border-gold pb-2">
              <h2 id={`h-${c.slug}`} className="font-display text-4xl">
                {c.name}
              </h2>
              <Link href={`/${c.slug}`} className="label-caps link-quiet">
                Read the catalogue
              </Link>
            </div>
            <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4 lg:gap-x-8">
              {products.map((p, i) => (
                <Reveal as="li" key={p.id} delay={(i % 4) * 0.06}>
                  <ProductCard product={toSummary(p)} altImage={p.images[1]} />
                </Reveal>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
