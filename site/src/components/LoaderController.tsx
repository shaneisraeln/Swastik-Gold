"use client";

import { useEffect } from "react";

const MIN_VISIBLE_MS = 1700; // letters finish fading in at ~1.2s, then a short hold
const MAX_VISIBLE_MS = 3000; // never longer than needed (PRD §6: 2–3s total)
const EXIT_MS = 1150;

export default function LoaderController() {
  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains("sg-loading")) return;

    let done = false;
    const timers: number[] = [];

    const exit = () => {
      if (done) return;
      done = true;
      root.classList.add("sg-loader-exit");
      timers.push(
        window.setTimeout(() => {
          root.classList.remove("sg-loading", "sg-loader-exit");
        }, EXIT_MS),
      );
    };

    // performance.now() is measured from navigation start, i.e. when the loader first painted.
    const elapsed = performance.now();
    const whenReady = () => {
      const wait = Math.max(0, MIN_VISIBLE_MS - performance.now());
      timers.push(window.setTimeout(exit, wait));
    };

    if (document.readyState === "complete") whenReady();
    else window.addEventListener("load", whenReady, { once: true });

    // Hard cap, measured from navigation start.
    timers.push(window.setTimeout(exit, Math.max(0, MAX_VISIBLE_MS - elapsed)));

    const el = document.querySelector<HTMLElement>("[data-loader]");
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") exit();
    };
    el?.addEventListener("click", exit);
    window.addEventListener("keydown", onKey);

    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("load", whenReady);
      window.removeEventListener("keydown", onKey);
      el?.removeEventListener("click", exit);
    };
  }, []);

  return null;
}
