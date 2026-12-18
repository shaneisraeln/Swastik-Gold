"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { ImageRef } from "@/lib/catalog-types";
import PlaceholderImage from "./PlaceholderImage";
import { CloseIcon } from "./Icons";

/** Large photo, thumbnails, tap-to-zoom (F7). */
export default function ProductGallery({ images, name }: { images: ImageRef[]; name: string }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);

  useEffect(() => {
    if (!zoom) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoom(false);
      if (e.key === "ArrowRight") setActive((a) => (a + 1) % images.length);
      if (e.key === "ArrowLeft") setActive((a) => (a - 1 + images.length) % images.length);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [zoom, images.length]);

  return (
    <div className="flex flex-col-reverse gap-3 sm:flex-row">
      {images.length > 1 && (
        <ul className="flex gap-3 sm:w-20 sm:flex-col" aria-label="Photos">
          {images.map((img, i) => (
            <li key={i} className="w-16 sm:w-full">
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Show photo ${i + 1} of ${images.length}`}
                aria-current={i === active}
                className={`block w-full border p-0.5 transition-colors duration-500 ${i === active ? "border-gold" : "border-transparent hover:border-gold/50"}`}
              >
                <PlaceholderImage image={img} ratio="4 / 5" label={`${i + 1}`} sizes="80px" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex-1">
        <button
          type="button"
          onClick={() => setZoom(true)}
          className="block w-full cursor-zoom-in border border-gold p-2"
          aria-label={`Zoom photo of ${name}`}
        >
          <PlaceholderImage
            image={images[active]}
            ratio="4 / 5"
            label="Product · 4:5"
            sizes="(min-width: 1024px) 50vw, 100vw"
            priority={active === 0}
          />
        </button>
      </div>

      <AnimatePresence>
        {zoom && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${name}, enlarged photo`}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-umber/95 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            onClick={() => setZoom(false)}
          >
            <button type="button" className="absolute right-4 top-4 p-2 text-parchment" aria-label="Close" autoFocus>
              <CloseIcon />
            </button>
            <div className="w-full max-w-[min(90vw,72svh)]" onClick={(e) => e.stopPropagation()}>
              <PlaceholderImage image={images[active]} ratio="4 / 5" label="Product · 4:5" sizes="90vw" />
              {images.length > 1 && (
                <div className="mt-4 flex justify-center gap-2">
                  {images.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActive(i)}
                      className={`h-2 w-2 ${i === active ? "bg-gold" : "bg-parchment/40"}`}
                      aria-label={`Photo ${i + 1}`}
                    />
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
