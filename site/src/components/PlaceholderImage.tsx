"use client";

import Image from "next/image";
import { useState } from "react";
import type { ImageRef } from "@/lib/catalog-types";

type Props = {
  image: ImageRef;
  /** CSS aspect ratio, e.g. "4 / 5". Omit together with `cover` to fill the parent. */
  ratio?: string;
  /** Fill the positioned parent instead of setting its own ratio. */
  cover?: boolean;
  /** Label shown on the placeholder, e.g. "Product · 4:5". */
  label: string;
  /** Dark placeholder for full-bleed slots that carry light text. */
  tone?: "light" | "dark";
  sizes?: string;
  priority?: boolean;
  /** Warm grade + vignette (default on). */
  graded?: boolean;
  className?: string;
  imgClassName?: string;
};

/**
 * Every photo slot in the site. Holds its final aspect ratio from day one, so
 * swapping a placeholder for a real photo never shifts layout (PRD §10).
 * A missing or broken photo always falls back to the placeholder.
 */
export default function PlaceholderImage({
  image,
  ratio,
  cover,
  label,
  tone = "light",
  sizes = "100vw",
  priority,
  graded = true,
  className = "",
  imgClassName = "",
}: Props) {
  const [failed, setFailed] = useState(false);
  const showPhoto = Boolean(image.src) && !failed;

  const wrapper = cover ? "absolute inset-0" : "relative w-full";
  const style = !cover && ratio ? { aspectRatio: ratio } : undefined;

  return (
    <div className={`${wrapper} overflow-hidden ${graded && showPhoto ? "vignette" : ""} ${className}`} style={style}>
      {showPhoto ? (
        <Image
          src={image.src as string}
          alt={image.alt}
          fill
          sizes={sizes}
          preload={priority}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : undefined}
          onError={() => setFailed(true)}
          className={`object-cover ${graded ? "photo-grade" : ""} ${imgClassName}`}
        />
      ) : (
        <div
          role="img"
          aria-label={image.alt}
          className={`absolute inset-0 flex items-center justify-center ${
            tone === "dark" ? "bg-placeholder-dark text-gold-light" : "bg-placeholder text-ink-soft"
          } ${imgClassName}`}
          style={{ backgroundImage: "var(--grain)" }}
        >
          <span className="pointer-events-none absolute inset-2 border border-gold/70 sm:inset-3" aria-hidden />
          <span
            className={`label-caps px-3 text-center opacity-80 ${
              cover ? "absolute right-5 top-24 text-[0.6rem] sm:right-8" : "relative"
            }`}
            aria-hidden
          >
            {label}
          </span>
        </div>
      )}
    </div>
  );
}
