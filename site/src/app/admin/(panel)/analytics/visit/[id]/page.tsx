import Link from "next/link";
import { notFound } from "next/navigation";
import PlaceholderImage from "@/components/PlaceholderImage";
import { requireAdminPage } from "@/lib/admin/auth";
import { formatINR } from "@/lib/site";
import { formatWhen } from "../../../orders/parts";
import { loadProducts } from "../../products";
import { OUTCOMES, duration, outcome, source, type EventRow, type ProductInfo, type SessionRow } from "../../shared";

export const instant = false;
export const metadata = { title: "Visit" };

const ID = /^[A-Za-z0-9-]{8,64}$/;

const time = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", second: "2-digit", timeZone: "Asia/Kolkata" });

type Order = { id: string; number: string; customer_name: string; phone: string; total: number; payment_status: string; session_id: string | null; created_at: string };

export default async function VisitPage({ params }: PageProps<"/admin/analytics/visit/[id]">) {
  const { id } = await params;
  if (!ID.test(id)) notFound();
  const { supabase } = await requireAdminPage();

  const { data, error } = await supabase.from("analytics_events").select("*").eq("session_id", id).order("created_at").order("id").limit(2000);
  if (error || !data?.length) notFound();
  const events = data as EventRow[];
  const first = events[0];
  const last = events[events.length - 1];

  const [ordersRes, historyRes, products] = await Promise.all([
    supabase
      .from("orders")
      .select("id, number, customer_name, phone, total, payment_status, session_id, created_at")
      .eq("visitor_id", first.visitor_id)
      .order("created_at", { ascending: false }),
    supabase
      .from("analytics_events")
      .select("session_id, created_at, type")
      .eq("visitor_id", first.visitor_id)
      .order("created_at", { ascending: false })
      .limit(5000),
    loadProducts(supabase),
  ]);
  const orders = (ordersRes.data ?? []) as Order[];
  const thisOrder = orders.find((o) => o.session_id === id && o.payment_status !== "pending") ?? orders.find((o) => o.session_id === id) ?? null;

  // The visitor's visits, newest first.
  const visits = new Map<string, { start: string; end: string; types: Set<string> }>();
  for (const e of (historyRes.data ?? []) as { session_id: string; created_at: string; type: string }[]) {
    const v = visits.get(e.session_id) ?? { start: e.created_at, end: e.created_at, types: new Set<string>() };
    if (e.created_at < v.start) v.start = e.created_at;
    if (e.created_at > v.end) v.end = e.created_at;
    v.types.add(e.type);
    visits.set(e.session_id, v);
  }
  const visitList = [...visits.entries()].sort((a, b) => (a[1].start < b[1].start ? 1 : -1));
  const visitNumber = visitList.length - visitList.findIndex(([sid]) => sid === id);

  const summary: SessionRow = {
    session_id: id,
    visitor_id: first.visitor_id,
    started_at: first.created_at,
    ended_at: last.created_at,
    events: events.length,
    pages: events.filter((e) => e.type === "page_view").length,
    products_viewed: new Set(events.filter((e) => e.type === "product_view").map((e) => e.product_id)).size,
    added: events.filter((e) => e.type === "add_to_cart").length,
    checkout: events.some((e) => e.type === "checkout_start") || Boolean(thisOrder),
    bought: events.some((e) => e.type === "purchase") || (thisOrder ? thisOrder.payment_status !== "pending" : false),
    landing: events.find((e) => e.type === "page_view")?.path ?? null,
    referrer: events.find((e) => e.referrer)?.referrer ?? null,
    utm_source: events.find((e) => e.utm_source)?.utm_source ?? null,
    device: events.find((e) => e.device)?.device ?? null,
    city: events.find((e) => e.city)?.city ?? null,
    country: events.find((e) => e.country)?.country ?? null,
    order_id: thisOrder?.id ?? null,
    order_number: thisOrder?.number ?? null,
    customer_name: orders[0]?.customer_name ?? null,
    phone: orders[0]?.phone ?? null,
    order_total: thisOrder?.total ?? null,
    order_paid: thisOrder ? thisOrder.payment_status !== "pending" : false,
    visit_number: visitNumber,
  };
  const o = outcome(summary);
  const name = summary.customer_name ?? `Visitor ${first.visitor_id.replace(/-/g, "").slice(0, 4).toUpperCase()}`;
  // "Left the shop" only when leaving was the visit's last step.
  const lastLeave = last.type === "page_leave" ? last : undefined;

  const steps = events.filter((e, i) => {
    // A product page records both "opened page" and "looked at product" (either order); keep the product one.
    if (e.type === "page_leave") {
      // Leaving one page only to load the next one straight away (a reload or typed address) is not a step.
      const next = events[i + 1];
      return !(next?.type === "page_view" && new Date(next.created_at).getTime() - new Date(e.created_at).getTime() < 10_000);
    }
    if (e.type !== "page_view") return true;
    const twin = (x?: EventRow) => x?.type === "product_view" && x.path === e.path;
    return !(twin(events[i + 1]) || twin(events[i - 1]));
  });

  return (
    <>
      <Link href="/admin/analytics" className="label-caps link-quiet text-ink-soft">← Analytics</Link>
      <div className="mb-6 mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-5xl">{name}</h1>
          <p className="mt-1 italic text-ink-soft">
            {formatWhen(first.created_at)} · stayed {duration(first.created_at, last.created_at)} ·{" "}
            {visitNumber > 1 ? `visit ${visitNumber} of ${visitList.length}` : visitList.length > 1 ? `first of ${visitList.length} visits` : "first visit"}
          </p>
        </div>
        <span className={`label-caps border px-2 py-1 text-[0.6rem] ${o === "bought" ? "border-gold bg-gold/15" : o === "checkout" || o === "bag" ? "border-oxblood/60 text-oxblood" : "border-ink/30 text-ink-soft"}`}>
          {OUTCOMES[o]}
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-px border border-gold/60 bg-gold/40 sm:grid-cols-4">
        {[
          { k: "Came from", v: source(summary) },
          { k: "Device", v: summary.device ?? "–" },
          { k: "Place", v: [summary.city, summary.country].filter(Boolean).join(", ") || "–" },
          { k: "Order", v: thisOrder ? `${thisOrder.number} · ${formatINR(thisOrder.total)}` : "–" },
        ].map((x) => (
          <div key={x.k} className="bg-parchment p-4 [background-image:var(--grain)]">
            <dt className="label-caps text-ink-soft">{x.k}</dt>
            <dd className="mt-1 capitalize">
              {x.k === "Order" && thisOrder ? <Link href={`/admin/orders/${thisOrder.id}`} className="link-quiet normal-case">{x.v}</Link> : x.v}
            </dd>
          </div>
        ))}
      </dl>

      {summary.phone && (
        <p className="mt-4 font-ui text-sm text-ink-soft">
          Contact from their order: {summary.customer_name}, <a href={`tel:+91${summary.phone}`} className="link-quiet">{summary.phone}</a>
        </p>
      )}

      <section className="mt-10" aria-labelledby="steps-title">
        <h2 id="steps-title" className="font-display text-3xl">Step by step</h2>
        <ol className="mt-4 border-l-2 border-gold/60">
          {steps.map((e) => {
            const step = describe(e, products, e === lastLeave);
            return (
              <li key={e.id} className="relative flex gap-4 pb-5 pl-6">
                <span aria-hidden className={`absolute -left-[7px] top-2 h-3 w-3 rounded-full border-2 ${step.tone === "good" ? "border-umber bg-gold" : step.tone === "bad" ? "border-oxblood bg-parchment" : "border-gold bg-parchment"}`} />
                <span className="font-ui w-20 shrink-0 pt-1 text-xs text-ink-soft">{time.format(new Date(e.created_at))}</span>
                {step.product && (
                  <span className="w-10 shrink-0">
                    <PlaceholderImage image={{ src: step.product.image, alt: step.product.name }} ratio="4 / 5" label="" sizes="40px" />
                  </span>
                )}
                <span className="min-w-0">
                  <span className={`block text-lg leading-snug ${step.tone === "bad" ? "text-oxblood" : ""}`}>{step.text}</span>
                  {step.sub && <span className="font-ui block text-xs text-ink-soft">{step.sub}</span>}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      {visitList.length > 1 && (
        <section className="mt-6" aria-labelledby="visits-title">
          <h2 id="visits-title" className="font-display text-3xl">All visits by this visitor</h2>
          <ul className="mt-3 divide-y divide-gold/40 border-y border-gold/60">
            {visitList.map(([sid, v], i) => (
              <li key={sid}>
                <Link
                  href={`/admin/analytics/visit/${sid}`}
                  aria-current={sid === id ? "page" : undefined}
                  className={`flex flex-wrap justify-between gap-2 py-2.5 hover:text-oxblood ${sid === id ? "font-semibold" : ""}`}
                >
                  <span>Visit {visitList.length - i} · {formatWhen(v.start)}</span>
                  <span className="font-ui text-xs text-ink-soft">
                    {duration(v.start, v.end)}
                    {v.types.has("purchase") ? " · bought" : v.types.has("checkout_start") ? " · reached checkout" : v.types.has("add_to_cart") ? " · added to bag" : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

const PAGES: Record<string, string> = {
  "/": "the home page",
  "/collection": "the collection",
  "/checkout": "the checkout",
  "/wishlist": "the wishlist",
  "/account": "their orders page",
  "/order/confirmation": "the thank-you page",
};

function pageName(e: EventRow, products: Map<string, ProductInfo>): string {
  if (e.path && PAGES[e.path]) return PAGES[e.path];
  const product = e.path ? [...products.values()].find((p) => p.href === e.path) : undefined;
  if (product) return `“${product.name}”`;
  const title = typeof e.data?.title === "string" ? e.data.title.replace(/\s*·\s*Swastik Gold.*$/, "").trim() : "";
  if (title && !/^Swastik Gold/.test(title)) return `“${title}”`;
  const slug = e.path?.split("/").filter(Boolean).pop();
  return slug ? `“${slug.replace(/-/g, " ")}”` : "a page";
}

function describe(e: EventRow, products: Map<string, ProductInfo>, finalLeave: boolean) {
  const p = e.product_id ? products.get(e.product_id) : undefined;
  const pname = p?.name ?? "a piece";
  const d = e.data ?? {};
  const size = d.variant ? ` (size ${String(d.variant)})` : "";
  const r = (text: string, extra: { sub?: string; tone?: "good" | "bad"; product?: ProductInfo } = {}) => ({ text, ...extra });

  switch (e.type) {
    case "page_view": {
      const from = e.referrer || e.utm_source ? `Arrived from ${source(e)}` : undefined;
      return r(`Opened ${pageName(e, products)}`, { sub: from });
    }
    case "product_view":
      return r(`Looked at ${pname}`, { sub: p ? formatINR(p.price) : undefined, product: p });
    case "add_to_cart":
      return r(`Added ${pname}${size} to the bag`, { tone: "good", product: p, sub: Number(d.quantity) > 1 ? `Quantity ${String(d.quantity)}` : undefined });
    case "remove_from_cart":
      return r(`Took ${pname}${size} out of the bag`, { tone: "bad", product: p });
    case "wishlist_add":
      return r(`Saved ${pname} to their wishlist`, { product: p });
    case "wishlist_remove":
      return r(`Removed ${pname} from their wishlist`, { product: p });
    case "search":
      return r(`Searched for “${String(d.q ?? "")}”`, {
        sub: Number(d.results) === 0 ? "Nothing found" : `${String(d.results)} pieces found`,
        tone: Number(d.results) === 0 ? "bad" : undefined,
      });
    case "whatsapp_click":
      return r(`Tapped “Order on WhatsApp” for ${pname}`, { tone: "good", product: p });
    case "checkout_start":
      return d.ok === false
        ? r("Pressed Pay, but could not continue", { tone: "bad", sub: String(d.error ?? "") })
        : r(`Filled in their details and pressed Pay`, { sub: [d.order, typeof d.total === "number" ? formatINR(d.total) : null].filter(Boolean).join(" · "), tone: "good" });
    case "payment_closed":
      return r("Closed the payment window without paying", { tone: "bad" });
    case "payment_failed":
      return r("Payment did not go through", { tone: "bad", sub: String(d.reason ?? "") });
    case "purchase":
      return r(`Paid ✓ ${String(d.order ?? "")}`, { tone: "good", sub: typeof d.total === "number" ? formatINR(d.total) : undefined });
    case "page_leave":
      return finalLeave
        ? r(`Left the shop from ${pageName(e, products)}`, { tone: "bad", sub: `${String(d.seconds ?? "?")}s on that page` })
        : r(`Switched away from the page`, { sub: `${String(d.seconds ?? "?")}s on it, then came back` });
    default:
      return r(e.type);
  }
}
