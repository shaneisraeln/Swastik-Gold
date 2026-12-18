import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import sample from "@/data/catalog.json";
import { supabaseAnonKey, supabaseConfigured, supabaseUrl } from "@/lib/supabase/config";

// Three jobs:
// 0. Separate admin address: with ADMIN_HOST set (e.g. admin.swastikgold.in), the admin opens only there,
//    /admin on the shop's address is a 404, and shop pages opened on the admin address go to the shop.
// 1. /admin: refresh the Supabase session cookie so signed-in owners stay signed in.
// 2. Shop: with Cache Components, notFound() inside a page streams after a 200 header has been sent.
//    For real 404s on unknown category/product URLs (SEO, analytics), check slugs here first and
//    rewrite to a path that matches no route, which Next answers with a 404 status.

// Top-level static routes in src/app. Add new pages here.
const STATIC_PAGES = new Set([
  "admin",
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

type Slugs = { categories: Set<string>; products: Set<string> };

const TTL_MS = 60_000; // known slugs are trusted for a minute
const RETRY_MS = 5_000; // an unknown slug triggers a fresh lookup at most this often
let slugs: Slugs | null = null;
let loadedAt = 0;

function sampleSlugs(): Slugs {
  return {
    categories: new Set(sample.categories.map((c) => c.slug)),
    products: new Set(sample.products.map((p) => `${p.category}/${p.slug}`)),
  };
}

async function fetchSlugs(): Promise<Slugs | null> {
  if (!supabaseConfigured) return sampleSlugs();
  try {
    const headers = { apikey: supabaseAnonKey, Authorization: `Bearer ${supabaseAnonKey}` };
    const [cats, prods] = await Promise.all([
      fetch(`${supabaseUrl}/rest/v1/categories?select=id,slug`, { headers, cache: "no-store" }),
      fetch(`${supabaseUrl}/rest/v1/products?select=slug,category_id`, { headers, cache: "no-store" }),
    ]);
    if (!cats.ok || !prods.ok) return null;
    const c = (await cats.json()) as { id: string; slug: string }[];
    const p = (await prods.json()) as { slug: string; category_id: string }[];
    const slugById = new Map(c.map((x) => [x.id, x.slug]));
    return {
      categories: new Set(c.map((x) => x.slug)),
      products: new Set(p.filter((x) => slugById.has(x.category_id)).map((x) => `${slugById.get(x.category_id)}/${x.slug}`)),
    };
  } catch {
    return null;
  }
}

/** Cached slug lists; `fresh` is true only when they were fetched during this call. */
async function currentSlugs(forceFresh: boolean): Promise<{ slugs: Slugs | null; fresh: boolean }> {
  const age = Date.now() - loadedAt;
  if (!slugs || age > TTL_MS || (forceFresh && age > RETRY_MS)) {
    const next = await fetchSlugs();
    if (next) {
      slugs = next;
      loadedAt = Date.now();
      return { slugs, fresh: true };
    }
  }
  return { slugs, fresh: !supabaseConfigured }; // the sample catalogue never changes
}

const isKnown = (s: Slugs, segments: string[]) =>
  (segments.length === 1 && s.categories.has(segments[0])) ||
  (segments.length === 2 && s.products.has(`${segments[0]}/${segments[1]}`));

async function refreshAdminSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!supabaseConfigured) return response;
  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await supabase.auth.getUser(); // refreshes the session cookie if it is close to expiry
  return response;
}

const ADMIN_HOST = (process.env.ADMIN_HOST ?? "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
const hostname = (h: string) => h.split(":")[0];
/**
 * Next shortens a redirect to the request's own origin into a bare path. Locally the admin and shop
 * addresses can share that origin (admin.localhost vs localhost), which would loop, so hop via a tiny page.
 */
function toShop(request: NextRequest, target: URL) {
  if (target.origin !== request.nextUrl.origin) return NextResponse.redirect(target);
  const href = target.href.replace(/"/g, "%22");
  return new NextResponse(
    `<!doctype html><meta http-equiv="refresh" content="0;url=${href}"><a href="${href}">Open the shop</a>`,
    { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } },
  );
}

const notFound = (request: NextRequest) => NextResponse.rewrite(new URL("/_404/not/found", request.url));

export async function proxy(request: NextRequest) {
  const segments = request.nextUrl.pathname.split("/").filter(Boolean);
  const [first] = segments;

  if (ADMIN_HOST) {
    const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "").toLowerCase();
    const onAdminHost = hostname(host) === hostname(ADMIN_HOST);
    if (onAdminHost) {
      if (first === "admin") return refreshAdminSession(request);
      if (segments.length === 0) return NextResponse.redirect(new URL("/admin", request.url));
      // A shop page opened from the admin (e.g. "View in shop"): send it to the shop's address.
      const shop = process.env.NEXT_PUBLIC_SITE_URL;
      return shop ? toShop(request, new URL(request.nextUrl.pathname + request.nextUrl.search, shop)) : notFound(request);
    }
    if (first === "admin") return notFound(request);
  } else if (first === "admin") {
    return refreshAdminSession(request);
  }

  if (segments.length === 0 || STATIC_PAGES.has(first) || segments.length > 2) return NextResponse.next();

  const cached = await currentSlugs(false);
  if (cached.slugs && isKnown(cached.slugs, segments)) return NextResponse.next();
  if (cached.fresh) return notFound(request);

  // Possibly added in the admin since the last lookup: look again before declaring a 404.
  const again = await currentSlugs(true);
  // Lookup failed or was throttled: let the page decide (it still renders "not found").
  if (!again.fresh || !again.slugs) return NextResponse.next();
  if (isKnown(again.slugs, segments)) return NextResponse.next();
  return notFound(request);
}

export const config = {
  matcher: [
    "/", // only acts when ADMIN_HOST is set (admin address → /admin)
    "/admin/:path*",
    // One- or two-segment page URLs; skip Next internals and files with an extension.
    "/((?!_next/|api/|.*\\.[a-zA-Z0-9]+$)[^/]+)",
    "/((?!_next/|api/|.*\\.[a-zA-Z0-9]+$)[^/]+/[^/]+)",
  ],
};
