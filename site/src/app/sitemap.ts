import type { MetadataRoute } from "next";
import { getCategories, getProducts } from "@/lib/catalog";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/collection", "/about", "/care-guide", "/shipping-and-returns", "/contact", "/privacy"];
  return [
    ...pages.map((p) => ({ url: `${site.url}${p}` })),
    ...getCategories().map((c) => ({ url: `${site.url}/${c.slug}` })),
    ...getProducts().map((p) => ({ url: `${site.url}/${p.category}/${p.slug}` })),
  ];
}
