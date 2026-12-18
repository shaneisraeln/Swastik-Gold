import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog";
import { site } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { categories, products } = await getCatalog();
  const pages = ["", "/collection", "/about", "/care-guide", "/shipping-and-returns", "/contact", "/privacy"];
  return [
    ...pages.map((p) => ({ url: `${site.url}${p}` })),
    ...categories.map((c) => ({ url: `${site.url}/${c.slug}` })),
    ...products.map((p) => ({ url: `${site.url}/${p.category}/${p.slug}` })),
  ];
}
