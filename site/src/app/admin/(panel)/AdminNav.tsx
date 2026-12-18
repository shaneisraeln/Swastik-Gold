"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Products", match: (p: string) => p === "/admin" || p.startsWith("/admin/products") },
  { href: "/admin/categories", label: "Categories", match: (p: string) => p.startsWith("/admin/categories") },
];

export default function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto border-t border-gold/30 px-3 lg:flex-col lg:border-0">
      {LINKS.map((l) => {
        const active = l.match(pathname);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={`label-caps px-3 py-3 lg:py-2.5 ${active ? "bg-parchment/10 text-gold" : "text-parchment/85 hover:text-gold"}`}
          >
            {l.label}
          </Link>
        );
      })}
      <a href="/" target="_blank" rel="noopener" className="label-caps px-3 py-3 text-parchment/60 hover:text-gold lg:py-2.5">
        View shop ↗
      </a>
    </nav>
  );
}
