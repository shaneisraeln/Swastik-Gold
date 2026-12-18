"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useCatalog } from "@/lib/catalog-context";
import { useStore } from "@/lib/store";
import { BagIcon, CloseIcon, HeartIcon, MenuIcon, SearchIcon, UserIcon } from "./Icons";
import SearchOverlay from "./SearchOverlay";

// The centre of the bar fits about five names; any further categories go under "More".
const INLINE = 5;

/**
 * The menu reads the URL (active link, transparent over hero images). Reading it inside Suspense
 * keeps the route's shared App Shell free of URL data; the fallback is the same bar without
 * URL-dependent styling, and prebuilt pages render the real one straight away.
 */
export default function TopMenu() {
  return (
    <Suspense fallback={<TopMenuBar pathname="" />}>
      <TopMenuWithPath />
    </Suspense>
  );
}

function TopMenuWithPath() {
  return <TopMenuBar pathname={usePathname()} />;
}

function TopMenuBar({ pathname }: { pathname: string }) {
  const { categories } = useCatalog();
  const split = categories.length > INLINE + 1;
  const inlineCats = split ? categories.slice(0, INLINE) : categories;
  const moreCats = split ? categories.slice(INLINE) : [];
  const overHero = pathname === "/" || categories.some((c) => pathname === `/${c.slug}`);
  const { cartCount, wishlist, setCartOpen, ready } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const transparent = overHero && !scrolled && !menuOpen;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  // Close overlays on navigation (adjusting state during render, not in an effect).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setMenuOpen(false);
    setSearchOpen(false);
  }

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const tone = transparent ? "text-parchment" : "text-ink";

  return (
    <>
      <a
        href="#main"
        className="label-caps sr-only z-[90] bg-umber px-4 py-3 text-parchment focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,color,height] duration-700 ease-soft ${tone} ${
          transparent
            ? "h-20 border-b border-transparent bg-transparent"
            : "h-16 border-b border-gold bg-parchment [background-image:var(--grain)]"
        }`}
      >
        {/* Soft scrim so light text stays legible over any photo. */}
        {transparent && (
          <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-umber/55 to-transparent" aria-hidden />
        )}
        <nav className="relative mx-auto flex h-full max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-10" aria-label="Main">
          <div className="flex flex-1 items-center gap-3">
            <button
              type="button"
              className="-ml-2 p-2 lg:hidden"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen((v) => !v)}
            >
              {menuOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
            <Link href="/" className="font-display whitespace-nowrap text-2xl leading-none tracking-wide" aria-label="Swastik Gold, home">
              Swastik Gold
            </Link>
          </div>

          <ul className="hidden items-center gap-8 lg:flex">
            {inlineCats.map((c) => {
              const active = pathname === `/${c.slug}` || pathname.startsWith(`/${c.slug}/`);
              return (
                <li key={c.slug}>
                  <Link
                    href={`/${c.slug}`}
                    className={`label-caps relative py-2 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:bg-gold after:transition-transform after:duration-700 hover:after:scale-x-100 ${
                      active ? "after:scale-x-100" : "after:scale-x-0"
                    }`}
                    aria-current={active ? "page" : undefined}
                  >
                    {c.name}
                  </Link>
                </li>
              );
            })}
            {moreCats.length > 0 && (
              <li className="group relative">
                <button type="button" className="label-caps py-2" aria-haspopup="true">
                  More <span aria-hidden>▾</span>
                </button>
                {/* Opens on hover or keyboard focus; pt-3 bridges the gap so the pointer can reach it. */}
                <div className="invisible absolute left-1/2 top-full -translate-x-1/2 pt-3 opacity-0 transition-opacity duration-500 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                  <ul className="min-w-48 border border-gold bg-parchment py-2 text-ink [background-image:var(--grain)]">
                    {moreCats.map((c) => (
                      <li key={c.slug}>
                        <Link href={`/${c.slug}`} className="label-caps block px-5 py-2.5 hover:bg-parchment-deep">
                          {c.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            )}
          </ul>

          <div className="flex flex-1 items-center justify-end gap-1 sm:gap-2">
            <button type="button" className="hidden p-2 sm:inline-flex" aria-label="Search" onClick={() => setSearchOpen(true)}>
              <SearchIcon />
            </button>
            <Link href="/wishlist" className="relative hidden p-2 sm:inline-flex" aria-label={`Wishlist, ${wishlist.length} saved`}>
              <HeartIcon />
              {ready && wishlist.length > 0 && <Count n={wishlist.length} transparent={transparent} />}
            </Link>
            <Link href="/account" className="hidden p-2 sm:inline-flex" aria-label="Account">
              <UserIcon />
            </Link>
            <button
              type="button"
              className="relative -mr-2 p-2"
              aria-label={`Open bag, ${cartCount} items`}
              onClick={() => setCartOpen(true)}
            >
              <BagIcon />
              {ready && cartCount > 0 && <Count n={cartCount} transparent={transparent} />}
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile full-screen menu, slow fade. */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-menu"
            className="fixed inset-x-0 bottom-0 top-16 z-40 flex flex-col bg-parchment [background-image:var(--grain)] lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 0.61, 0.36, 1] }}
          >
            <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-8 py-8 [&>li:first-child]:mt-auto [&>li:last-child]:mb-auto">
              {categories.map((c, i) => (
                <motion.li
                  key={c.slug}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, delay: 0.1 + i * 0.08, ease: [0.22, 0.61, 0.36, 1] }}
                  className="border-b border-gold/40"
                >
                  <Link href={`/${c.slug}`} className="flex items-baseline justify-between py-4">
                    <span className="font-display text-4xl">{c.name}</span>
                    <span className="label-caps text-ink-soft">{String(i + 1).padStart(2, "0")}</span>
                  </Link>
                </motion.li>
              ))}
            </ul>
            <div className="grid grid-cols-3 border-t border-gold">
              <button type="button" className="label-caps flex flex-col items-center gap-2 py-5" onClick={() => { setMenuOpen(false); setSearchOpen(true); }}>
                <SearchIcon /> Search
              </button>
              <Link href="/wishlist" className="label-caps flex flex-col items-center gap-2 border-x border-gold/50 py-5">
                <HeartIcon /> Wishlist{ready && wishlist.length > 0 ? ` (${wishlist.length})` : ""}
              </Link>
              <Link href="/account" className="label-caps flex flex-col items-center gap-2 py-5">
                <UserIcon /> Account
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}

function Count({ n, transparent }: { n: number; transparent: boolean }) {
  return (
    <span
      className={`absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center px-1 font-ui text-[10px] leading-none ${
        transparent ? "bg-parchment text-umber" : "bg-umber text-parchment"
      }`}
    >
      {n}
    </span>
  );
}
