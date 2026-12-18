import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  // Demo/staging (NO_INDEX=1): every page also sends "X-Robots-Tag: noindex" (next.config.ts). Crawling stays
  // allowed so search engines can see that instruction; the sitemap is withheld.
  if (process.env.NO_INDEX === "1") return { rules: { userAgent: "*", allow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/checkout", "/account", "/order/", "/style-guide"] },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
