import { serviceClient, serviceConfigured } from "@/lib/supabase/service";

// Receives shop analytics events from the browser (src/lib/analytics.ts) and stores them.
// Everything is validated and trimmed here; bots and floods are dropped quietly.

const TYPES = new Set([
  "page_view", "product_view", "add_to_cart", "remove_from_cart", "wishlist_add", "wishlist_remove",
  "search", "whatsapp_click", "checkout_start", "payment_closed", "payment_failed", "purchase", "page_leave",
]);
const ID = /^[A-Za-z0-9-]{8,64}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|headless|lighthouse|pingdom|monitor|curl|wget|python|axios/i;

// Simple per-visitor limit (per server instance): 400 events per 10 minutes.
const WINDOW_MS = 10 * 60_000;
const LIMIT = 400;
const seen = new Map<string, { n: number; since: number }>();
function overLimit(visitor: string): boolean {
  const now = Date.now();
  const entry = seen.get(visitor);
  if (!entry || now - entry.since > WINDOW_MS) {
    if (seen.size > 20_000) seen.clear();
    seen.set(visitor, { n: 1, since: now });
    return false;
  }
  entry.n++;
  return entry.n > LIMIT;
}

const text = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

function device(ua: string, width: unknown): string {
  if (/ipad|tablet/i.test(ua)) return "tablet";
  if (/mobi|android|iphone/i.test(ua)) return "mobile";
  if (typeof width === "number" && width < 768) return "mobile";
  return "desktop";
}

function header(req: Request, name: string): string | null {
  const v = req.headers.get(name);
  if (!v) return null;
  try {
    return decodeURIComponent(v).slice(0, 80);
  } catch {
    return v.slice(0, 80);
  }
}

export async function POST(request: Request) {
  const ok = new Response(null, { status: 204 });
  if (!serviceConfigured) return ok;

  const ua = request.headers.get("user-agent") ?? "";
  if (!ua || BOT.test(ua)) return ok;

  const raw = await request.text();
  if (raw.length > 8_000) return new Response(null, { status: 413 });
  let b: Record<string, unknown>;
  try {
    b = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return new Response(null, { status: 400 });
  }

  const visitor = typeof b.v === "string" && ID.test(b.v) ? b.v : null;
  const session = typeof b.s === "string" && ID.test(b.s) ? b.s : null;
  const type = typeof b.type === "string" && TYPES.has(b.type) ? b.type : null;
  if (!visitor || !session || !type) return new Response(null, { status: 400 });
  if (overLimit(visitor)) return ok;

  const path = text(b.path, 300);
  if (path && (path.startsWith("/admin") || path.startsWith("/api"))) return ok;

  let data: Record<string, unknown> = {};
  if (b.data && typeof b.data === "object" && !Array.isArray(b.data)) {
    const json = JSON.stringify(b.data);
    if (json.length <= 1_500) data = b.data as Record<string, unknown>;
  }
  const utm = (b.utm && typeof b.utm === "object" ? b.utm : {}) as Record<string, unknown>;

  const { error } = await serviceClient()
    .from("analytics_events")
    .insert({
      visitor_id: visitor,
      session_id: session,
      type,
      path,
      product_id: typeof b.productId === "string" && UUID.test(b.productId) ? b.productId : null,
      data,
      referrer: text(b.referrer, 120),
      utm_source: text(utm.source, 80),
      utm_medium: text(utm.medium, 80),
      utm_campaign: text(utm.campaign, 120),
      device: device(ua, b.width),
      country: header(request, "x-vercel-ip-country"),
      city: header(request, "x-vercel-ip-city"),
    });
  if (error && !/analytics_events/.test(error.message)) console.error("analytics insert failed", error.message);
  return ok;
}
