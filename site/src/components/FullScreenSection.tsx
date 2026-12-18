"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Category } from "@/lib/catalog-types";
import ArtDirectedImage from "./ArtDirectedImage";

/** One category, one big photo, one button (PRD §7). */
export default function FullScreenSection({
  category,
  index,
  total,
  priority,
}: {
  category: Category;
  index: number;
  total: number;
  priority?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setInView(true), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const n = String(index + 1).padStart(2, "0");
  const t = String(total).padStart(2, "0");
  const headingId = `section-${category.slug}`;

  return (
    <section
      ref={ref}
      aria-labelledby={headingId}
      className="relative h-[100svh] min-h-[520px] snap-start overflow-hidden bg-umber text-parchment"
    >
      <div className={`absolute inset-0 ${inView ? "slow-zoom" : ""}`}>
        <ArtDirectedImage
          mobile={category.homeImage.mobile}
          desktop={category.homeImage.desktop}
          label={`${category.name} · Home`}
          priority={priority}
        />
      </div>

      {/* Legibility: soft overall warmth + dark gradient at the bottom. */}
      <div className="absolute inset-0 bg-gradient-to-t from-umber/90 via-umber/25 to-umber/20" aria-hidden />

      <p
        className="label-caps absolute left-4 top-1/2 -translate-y-1/2 -rotate-90 origin-left translate-x-3 whitespace-nowrap text-parchment/80 sm:left-8"
        aria-hidden
      >
        {n} / {t}
      </p>

      <div
        className={`relative flex h-full flex-col items-center justify-center px-6 text-center transition-[opacity,transform] duration-[900ms] ease-soft ${
          inView ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
        }`}
      >
        <span className="mb-6 h-px w-16 bg-gold" aria-hidden />
        <h2 id={headingId} className="font-display text-6xl leading-none sm:text-7xl lg:text-8xl">
          {category.name}
        </h2>
        <p className="mt-5 max-w-sm text-lg italic text-parchment/85">{category.intro}</p>
        <Link href={`/${category.slug}`} className="btn-gold mt-9 text-parchment" aria-label={`Explore ${category.name}`}>
          Explore
        </Link>
      </div>
    </section>
  );
}
