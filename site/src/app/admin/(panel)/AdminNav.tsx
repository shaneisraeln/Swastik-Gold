"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { site } from "@/lib/site";

const LINKS = [
  { href: "/admin", label: "Overview", match: (p: string) => p === "/admin" },
  { href: "/admin/orders", label: "Orders", match: (p: string) => p.startsWith("/admin/orders") },
  { href: "/admin/analytics", label: "Analytics", match: (p: string) => p.startsWith("/admin/analytics") },
  { href: "/admin/products", label: "Products", match: (p: string) => p.startsWith("/admin/products") && !p.startsWith("/admin/products/bulk") && p !== "/admin/products/new" },
  { href: "/admin/products/new", label: "Add a piece", match: (p: string) => p === "/admin/products/new" },
  { href: "/admin/products/bulk", label: "Add many", match: (p: string) => p.startsWith("/admin/products/bulk") },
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
            className={`label-caps shrink-0 whitespace-nowrap px-3 py-3 lg:py-2.5 ${active ? "bg-parchment/10 text-gold" : "text-parchment/85 hover:text-gold"}`}
          >
            {l.label}
          </Link>
        );
      })}
      <a href={site.url} target="_blank" rel="noopener" className="label-caps shrink-0 whitespace-nowrap px-3 py-3 text-parchment/60 hover:text-gold lg:py-2.5">
        View shop ↗
      </a>
    </nav>
  );
}
