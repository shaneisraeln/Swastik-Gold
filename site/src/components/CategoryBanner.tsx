import type { Category } from "@/lib/catalog-types";
import PlaceholderImage from "./PlaceholderImage";

/** ~70% screen-height banner with the menu bar over it (PRD §8). */
export default function CategoryBanner({ category }: { category: Category }) {
  return (
    <section className="relative h-[70svh] min-h-[440px] overflow-hidden bg-umber text-parchment">
      <div className="absolute inset-0 slow-zoom">
        <PlaceholderImage cover image={category.banner} label={`${category.name} banner · 16:9`} tone="dark" sizes="100vw" priority />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-umber/90 via-umber/30 to-umber/30" aria-hidden />
      <div className="relative flex h-full flex-col items-center justify-end px-6 pb-14 text-center [animation:fade-up_900ms_var(--ease-soft)_both]">
        <span className="mb-5 h-px w-14 bg-gold" aria-hidden />
        <h1 className="font-display text-6xl leading-none sm:text-7xl lg:text-8xl">{category.name}</h1>
        <p className="mt-5 max-w-md text-lg italic text-parchment/85">{category.intro}</p>
        <a href="#catalogue" className="label-caps mt-10 flex flex-col items-center gap-3 text-parchment/80">
          Scroll
          <span className="block h-10 w-px bg-gold" aria-hidden />
        </a>
      </div>
    </section>
  );
}
