import Link from "next/link";
import FullScreenSection from "@/components/FullScreenSection";
import ProductCard from "@/components/ProductCard";
import Reveal from "@/components/Reveal";
import { RuledHeading } from "@/components/Ornament";
import { getCatalog, homeSelection, toSummary } from "@/lib/catalog";

export default async function HomePage() {
  const catalog = await getCatalog();
  const { categories } = catalog;
  const selection = homeSelection(catalog);

  return (
    <div data-snap-page>
      <h1 className="sr-only">Swastik Gold: imitation jewellery, bracelets, chains, earrings and bangles</h1>

      {categories.map((c, i) => (
        <FullScreenSection key={c.slug} category={c} index={i} total={categories.length} priority={i === 0} />
      ))}

      <section aria-labelledby="collection-title" className="snap-start px-4 pb-20 pt-24 sm:px-6 lg:px-10">
        <Reveal>
          <RuledHeading id="collection-title">The Collection</RuledHeading>
        </Reveal>
        <ul className="mx-auto mt-14 grid max-w-[1280px] grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4 lg:gap-x-8 lg:gap-y-14">
          {selection.map((p, i) => (
            <Reveal as="li" key={p.id} delay={(i % 4) * 0.08}>
              <ProductCard product={toSummary(p)} altImage={p.images[1]} />
            </Reveal>
          ))}
        </ul>
        <div className="mt-16 text-center">
          <Link href="/collection" className="btn-gold text-ink">
            View all pieces
          </Link>
        </div>
      </section>
    </div>
  );
}
