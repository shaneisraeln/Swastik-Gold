import { NextResponse, type NextRequest } from "next/server";
import data from "@/data/catalog.json";

// With Cache Components, notFound() inside a page streams after a 200 header has been sent.
// For real 404s on unknown category/product URLs (SEO, analytics), check slugs here first
// and rewrite to a path that matches no route, which Next answers with a 404 status.

// Top-level static routes in src/app. Add new pages here.
const STATIC_PAGES = new Set([
  "collection",
  "wishlist",
  "checkout",
  "order",
  "account",
  "about",
  "care-guide",
  "shipping-and-returns",
  "contact",
  "privacy",
  "style-guide",
]);

const categories = new Set(data.categories.map((c) => c.slug));
const products = new Set(data.products.map((p) => `${p.category}/${p.slug}`));

export function proxy(request: NextRequest) {
  const segments = request.nextUrl.pathname.split("/").filter(Boolean);
  const [first] = segments;

  if (STATIC_PAGES.has(first)) return NextResponse.next();

  const known =
    (segments.length === 1 && categories.has(first)) ||
    (segments.length === 2 && products.has(`${segments[0]}/${segments[1]}`));

  if (known) return NextResponse.next();
  return NextResponse.rewrite(new URL("/_404/not/found", request.url));
}

export const config = {
  // One- or two-segment page URLs only; skip Next internals and files with an extension.
  matcher: ["/((?!_next/|api/|.*\\.[a-zA-Z0-9]+$)[^/]+)", "/((?!_next/|api/|.*\\.[a-zA-Z0-9]+$)[^/]+/[^/]+)"],
};
