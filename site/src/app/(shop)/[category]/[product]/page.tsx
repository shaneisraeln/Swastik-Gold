import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProductCard from "@/components/ProductCard";
import ProductGallery from "@/components/ProductGallery";
import ProductPurchase from "@/components/ProductPurchase";
import { DoubleRule, RuledHeading } from "@/components/Ornament";
import Reveal from "@/components/Reveal";
import PageFallback from "@/components/PageFallback";
import { getCatalog, mainImage, getCategory, getProduct, getProducts, relatedProducts, toSummary } from "@/lib/catalog";
import { formatINR, site } from "@/lib/site";

export async function generateStaticParams() {
  const products = await getProducts();
  // Cache Components needs at least one param; the placeholder renders a 404.
  return products.length
    ? products.map((p) => ({ category: p.category, product: p.slug }))
    : [{ category: "__none__", product: "__none__" }];
}

export async function generateMetadata({ params }: PageProps<"/[category]/[product]">): Promise<Metadata> {
  const { category, product: slug } = await params;
  const product = await getProduct(category, slug);
  if (!product) return {};
  const img = product.images[0]?.src;
  return {
    title: product.name,
    description: product.description,
    alternates: { canonical: `/${product.category}/${product.slug}` },
    openGraph: {
      title: `${product.name} · Swastik Gold`,
      description: product.description,
      images: img ? [{ url: img, alt: product.images[0].alt }] : undefined,
    },
  };
}

// The URL is read inside Suspense so all product links share one App Shell (instant navigation).
// Prebuilt pieces still render in full on the server, because the catalogue read is cached.
export default function ProductPage({ params }: PageProps<"/[category]/[product]">) {
  return (
    <Suspense fallback={<PageFallback />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

async function ProductContent({ params }: Pick<PageProps<"/[category]/[product]">, "params">) {
  const { category: categorySlug, product: slug } = await params;
  const product = await getProduct(categorySlug, slug);
  const category = await getCategory(categorySlug);
  if (!product || !category) notFound();

  const related = relatedProducts(await getCatalog(), product, 4);

  // Product structured data (PRD §13).
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    category: category.name,
    material: product.material,
    image: product.images.map((i) => i.src).filter(Boolean),
    brand: { "@type": "Brand", name: "Swastik Gold" },
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: product.price,
      availability: product.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: `${site.url}/${product.category}/${product.slug}`,
    },
  };

  return (
    <div className="px-4 pb-24 pt-24 sm:px-6 lg:px-10 lg:pt-28">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <nav aria-label="Breadcrumb" className="mx-auto max-w-[1280px]">
        <ol className="label-caps flex gap-2 text-ink-soft">
          <li><Link href="/" className="link-quiet">Home</Link></li>
          <li aria-hidden>·</li>
          <li><Link href={`/${category.slug}`} className="link-quiet">{category.name}</Link></li>
        </ol>
      </nav>

      <div className="mx-auto mt-6 grid max-w-[1280px] gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <ProductGallery images={product.images.length ? product.images : [mainImage(product)]} name={product.name} />

        <div className="lg:pt-4">
          <h1 className="font-display text-5xl leading-[1.05] sm:text-6xl">{product.name}</h1>
          <p className="mt-4 text-2xl">{formatINR(product.price)}</p>
          <p className="mt-1 text-base italic text-ink-soft">Inclusive of taxes. Free delivery over {formatINR(site.freeDeliveryOver)}.</p>

          <DoubleRule className="mt-8" />
          <p className="drop-cap mt-6 text-xl leading-relaxed">
            {product.story} Each piece is finished by hand, so small marks of the tool are part of its character.
          </p>

          <ProductPurchase product={product} />

          <dl className="mt-10 divide-y divide-gold/40 border-y border-gold/60">
            <Detail term="Material and plating" value={product.material} />
            <Detail term={product.variantLabel === "Size" ? "Sizes" : "Size or length"} value={product.details.size} />
            <Detail term="Weight" value={product.details.weight} />
            <Detail term="Care" value={product.details.care} />
            <Detail term="Note" value="Imitation jewellery. Gold-plated brass, not solid gold." strong />
          </dl>
        </div>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related-title" className="mx-auto mt-28 max-w-[1280px]">
          <RuledHeading id="related-title">You may also like</RuledHeading>
          <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4 lg:gap-x-8">
            {related.map((p, i) => (
              <Reveal as="li" key={p.id} delay={i * 0.08}>
                <ProductCard product={toSummary(p)} altImage={p.images[1]} />
              </Reveal>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Detail({ term, value, strong }: { term: string; value: string; strong?: boolean }) {
  return (
    <div className="grid grid-cols-[8.5rem_1fr] gap-4 py-3 sm:grid-cols-[11rem_1fr]">
      <dt className="label-caps pt-1 text-ink-soft">{term}</dt>
      <dd className={strong ? "font-semibold text-oxblood" : ""}>{value}</dd>
    </div>
  );
}
