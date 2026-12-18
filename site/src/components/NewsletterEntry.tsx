import Link from "next/link";
import type { Product } from "@/lib/catalog-types";
import { mainImage, productHref } from "@/lib/catalog-types";
import { formatINR } from "@/lib/site";
import PlaceholderImage from "./PlaceholderImage";

const pad = (n: number) => String(n).padStart(2, "0");

/** A numbered catalogue entry, like a page from a printed jeweller's catalogue (PRD §8). */
export default function NewsletterEntry({
  product,
  number,
  flip,
  feature,
}: {
  product: Product;
  number: number;
  /** Photo on the right instead of the left (desktop). */
  flip?: boolean;
  /** Spans both columns with a 3:2 photo. */
  feature?: boolean;
}) {
  const href = productHref(product);
  const image = feature ? product.featureImage ?? mainImage(product) : mainImage(product);

  const photo = (
    <figure className={feature ? "md:w-[58%]" : "mx-auto w-full max-w-sm lg:w-[46%] lg:max-w-none"}>
      <Link href={href} className="block border border-gold p-1.5 transition-colors duration-700 hover:border-ink" tabIndex={-1} aria-hidden>
        <PlaceholderImage
          image={image}
          ratio={feature ? "3 / 2" : "4 / 5"}
          label={feature ? "Feature · 3:2" : "Product · 4:5"}
          sizes={feature ? "(min-width: 768px) 58vw, 100vw" : "(min-width: 1024px) 22vw, (min-width: 768px) 45vw, 100vw"}
        />
      </Link>
      <figcaption className="label-caps mt-2 text-center text-[0.62rem] text-ink-soft">Plate {pad(number)}</figcaption>
    </figure>
  );

  return (
    <article
      className={
        feature
          ? `flex flex-col gap-5 md:items-center md:gap-12 ${flip ? "md:flex-row-reverse" : "md:flex-row"}`
          : `flex flex-col gap-5 lg:items-center lg:gap-8 ${flip ? "lg:flex-row-reverse" : "lg:flex-row"}`
      }
    >
      {photo}
      <div className={`flex-1 ${feature ? "md:max-w-md" : ""}`}>
        <p className="label-caps text-ink-soft">No. {pad(number)}</p>
        <h3 className={`font-display mt-2 leading-tight ${feature ? "text-4xl sm:text-5xl" : "text-3xl"}`}>
          <Link href={href} className="hover:text-oxblood">
            {product.name}
          </Link>
        </h3>
        <p className="drop-cap mt-4 text-lg leading-relaxed [&::first-letter]:text-[3.1em]">{product.description}</p>
        <div className="mt-5 flex items-baseline justify-between gap-4 border-t border-gold/50 pt-3">
          <p className="text-xl">{formatINR(product.price)}</p>
          <Link href={href} className="label-caps link-quiet">
            View piece <span aria-hidden>→</span>
            <span className="sr-only">: {product.name}</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
