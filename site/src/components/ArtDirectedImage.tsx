"use client";

import { getImageProps } from "next/image";
import { useState } from "react";
import type { ImageRef } from "@/lib/catalog-types";
import PlaceholderImage from "./PlaceholderImage";

/**
 * Full-bleed photo with two crops: 9:16 on phones, 16:9 from 768px up.
 * Uses <picture> so each device downloads only its own crop (PRD §10, §13).
 * Falls back to placeholders until both crops exist, or if a photo fails to load.
 */
export default function ArtDirectedImage({
  mobile,
  desktop,
  label,
  priority,
}: {
  mobile: ImageRef;
  desktop: ImageRef;
  label: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (!mobile.src || !desktop.src || failed) {
    return (
      <>
        <div className="md:hidden">
          <PlaceholderImage cover image={mobile} label={`${label} · 9:16`} tone="dark" />
        </div>
        <div className="hidden md:block">
          <PlaceholderImage cover image={desktop} label={`${label} · 16:9`} tone="dark" />
        </div>
      </>
    );
  }

  const common = { alt: desktop.alt, sizes: "100vw", quality: 75 };
  const {
    props: { srcSet: desktopSet },
  } = getImageProps({ ...common, src: desktop.src, width: 2400, height: 1350 });
  const {
    props: { srcSet: mobileSet, ...rest },
  } = getImageProps({
    ...common,
    src: mobile.src,
    width: 1080,
    height: 1920,
    loading: priority ? "eager" : "lazy",
    fetchPriority: priority ? "high" : undefined,
  });

  return (
    <div className="vignette absolute inset-0">
      <picture>
        <source media="(min-width: 768px)" srcSet={desktopSet} />
        <source srcSet={mobileSet} />
        {/* alt comes from getImageProps via ...rest */}
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        <img
          {...rest}
          onError={() => setFailed(true)}
          className="photo-grade absolute inset-0 h-full w-full object-cover"
        />
      </picture>
    </div>
  );
}
