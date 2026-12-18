import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/auth";
import { formatINR, site } from "@/lib/site";
import { formatWhen } from "../orders/parts";
import {
  OUTCOMES,
  RANGES,
  duration,
  outcome,
  percent,
  rangeStart,
  source,
  tableMissing,
  visitorLabel,
  type EventRow,
  type Outcome,
  type ProductInfo,
  type RangeKey,
  type SessionRow,
} from "./shared";
import { loadProducts } from "./products";

export const instant = false;
export const metadata = { title: "Analytics" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const FILTERS: { key: "all" | Outcome; label: string }[] = [
  { key: "all", label: "All visits" },
  { key: "bought", label: OUTCOMES.bought },
  { key: "checkout", label: OUTCOMES.checkout },
  { key: "bag", label: OUTCOMES.bag },
  { key: "products", label: OUTCOMES.products },
  { key: "bounced", label: OUTCOMES.bounced },
];

export default async function AnalyticsPage({ searchParams }: PageProps<"/admin/analytics">) {
  const sp = await searchParams;
  const range = (RANGES.find((r) => r.key === one(sp.range))?.key ?? "7d") as RangeKey;
  const filter = FILTERS.find((f) => f.key === one(sp.show))?.key ?? "all";
  const { supabase } = await requireAdminPage();

  const now = new Date();
  const from = rangeStart(range, now).toISOString();
  const to = new Date(now.getTime() + 60_000).toISOString();

  const [sessRes, prodRes, evRes, liveRes, paidRes, products] = await Promise.all([
    supabase.rpc("analytics_sessions", { p_from: from, p_to: to }),
    supabase.rpc("analytics_products", { p_from: from, p_to: to }),
    supabase
      .from("analytics_events")
      .select("session_id, type, product_id, data, created_at")
      .in("type", ["add_to_cart", "search"])
      .gte("created_at", from)
      .order("created_at", { ascending: false })
      .limit(5000),
    supabase.from("analytics_events").select("session_id").gte("created_at", new Date(now.getTime() - 5 * 60_000).toISOString()).limit(2000),
    supabase.from("orders").select("total").neq("payment_status", "pending").gte("paid_at", from),
    loadProducts(supabase),
  ]);

  const error = sessRes.error ?? prodRes.error ?? evRes.error;
  if (error) {
    return (
      <>
        <h1 className="font-display text-5xl">Analytics</h1>
        {tableMissing(error) ? (
          <div className="mt-8 border border-gold p-6">
            <p className="font-display text-2xl">Analytics is not switched on yet</p>
            <p className="mt-2">
              In Supabase, open <strong>SQL Editor</strong>, paste the contents of <code>supabase/migrations/0003_analytics.sql</code> and
              press <strong>Run</strong>. Visits are recorded from then on.
            </p>
          </div>
        ) : (
          <p role="alert" className="mt-8 border border-oxblood/50 p-4 text-oxblood">Could not load analytics: {error.message}</p>
        )}
      </>
    );
  }

  const sessions = (sessRes.data ?? []) as SessionRow[];
  const events = (evRes.data ?? []) as Pick<EventRow, "session_id" | "type" | "product_id" | "data" | "created_at">[];
  const live = new Set((liveRes.data ?? []).map((r) => r.session_id)).size;
  const revenue = (paidRes.data ?? []).reduce((n, o) => n + (o.total as number), 0);
  const paidOrders = (paidRes.data ?? []).length;

  const visitors = new Set(sessions.map((s) => s.visitor_id)).size;
  const total = sessions.length;
  const viewed = sessions.filter((s) => s.products_viewed > 0).length;
  const bagged = sessions.filter((s) => s.added > 0).length;
  const checkedOut = sessions.filter((s) => s.checkout).length;
  const bought = sessions.filter((s) => s.bought).length;

  const funnel = [
    { step: "Visited the shop", n: total },
    { step: "Looked at a product", n: viewed },
    { step: "Added to bag", n: bagged },
    { step: "Started checkout", n: checkedOut },
    { step: "Paid", n: bought },
  ];

  // Abandoned: started checkout but did not pay (with the customer's details), and bags never taken to checkout.
  const leftAtCheckout = sessions.filter((s) => s.checkout && !s.bought);
  const leftWithBag = sessions.filter((s) => s.added > 0 && !s.checkout && !s.bought);
  const addedBySession = new Map<string, string[]>();
  for (const e of events) {
    if (e.type !== "add_to_cart" || !e.product_id) continue;
    const list = addedBySession.get(e.session_id) ?? [];
    if (!list.includes(e.product_id)) list.push(e.product_id);
    addedBySession.set(e.session_id, list);
  }
  const bagNames = (sessionId: string) =>
    (addedBySession.get(sessionId) ?? []).map((id) => products.get(id)?.name ?? "A removed piece").join(", ");

  const productRows = ((prodRes.data ?? []) as { product_id: string; views: number; visits: number; added: number; sold: number }[])
    .filter((r) => products.has(r.product_id))
    .sort((a, b) => b.views - a.views || b.added - a.added)
    .slice(0, 15);

  const sources = countBy(sessions, (s) => source(s));
  const devices = countBy(sessions, (s) => s.device ?? "unknown");
  const cities = countBy(sessions.filter((s) => s.city), (s) => s.city!);
  const searches = countBy(
    events.filter((e) => e.type === "search"),
    (e) => String(e.data?.q ?? "").toLowerCase(),
    (e) => Number(e.data?.results ?? 0) === 0,
  );

  const shown = filter === "all" ? sessions : sessions.filter((s) => outcome(s) === filter);
  const href = (patch: { range?: string; show?: string }) => {
    const q = new URLSearchParams({ range: patch.range ?? range });
    const show = patch.show ?? filter;
    if (show !== "all") q.set("show", show);
    return `/admin/analytics?${q}`;
  };

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-5xl">Analytics</h1>
          <p className="mt-1 italic text-ink-soft">
            Who came, what they looked at, and where they stopped.{" "}
            <span className="not-italic">
              <span aria-hidden className={`mr-1 inline-block h-2 w-2 rounded-full ${live ? "bg-oxblood" : "bg-ink/30"}`} />
              {live} {live === 1 ? "visitor" : "visitors"} on the shop now
            </span>
          </p>
        </div>
        <nav aria-label="Period" className="flex flex-wrap gap-2">
          {RANGES.map((r) => (
            <Link
              key={r.key}
              href={href({ range: r.key })}
              aria-current={r.key === range ? "page" : undefined}
              className={`label-caps border px-3 py-1.5 text-[0.62rem] ${r.key === range ? "border-umber bg-umber text-parchment" : "border-gold/70 hover:border-umber"}`}
            >
              {r.label}
            </Link>
          ))}
        </nav>
      </div>

      <dl className="mt-8 grid grid-cols-2 gap-px border border-gold/60 bg-gold/40 lg:grid-cols-4">
        {[
          { label: "Visitors", value: visitors, note: `${total} visits` },
          { label: "Added to bag", value: bagged, note: `${percent(bagged, total)} of visits` },
          { label: "Paid orders", value: paidOrders, note: `${percent(bought, total)} of visits bought` },
          { label: "Sales", value: formatINR(revenue), note: paidOrders ? `${formatINR(Math.round(revenue / paidOrders))} per order` : "No sales yet" },
        ].map((s) => (
          <div key={s.label} className="bg-parchment p-5 [background-image:var(--grain)]">
            <dt className="label-caps text-ink-soft">{s.label}</dt>
            <dd className="font-display mt-1 text-4xl">{s.value}</dd>
            <dd className="font-ui text-xs text-ink-soft">{s.note}</dd>
          </div>
        ))}
      </dl>

      <Section title="Steps to buying" note="How many visits reached each step, and how many carried on to the next.">
        <table className="w-full text-left">
          <thead>
            <tr className="label-caps text-[0.6rem] text-ink-soft">
              <th className="py-2 font-normal">Step</th>
              <th className="py-2 text-right font-normal">Visits</th>
              <th className="py-2 text-right font-normal">Of all visits</th>
              <th className="py-2 text-right font-normal">Carried on from the step before</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gold/40">
            {funnel.map((f, i) => (
              <tr key={f.step}>
                <td className="py-2 text-lg">{f.step}</td>
                <td className="font-display py-2 text-right text-2xl">{f.n}</td>
                <td className="py-2 text-right">{percent(f.n, total)}</td>
                <td className="py-2 text-right text-ink-soft">{i === 0 ? "" : percent(f.n, funnel[i - 1].n)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="Left at checkout" note="Filled in their details and opened payment, but did not pay. A friendly WhatsApp often wins these back.">
        {leftAtCheckout.length === 0 ? (
          <Empty>No unfinished checkouts in this period.</Empty>
        ) : (
          <ul className="divide-y divide-gold/40 border-y border-gold/60">
            {leftAtCheckout.slice(0, 30).map((s) => (
              <li key={s.session_id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                <span className="min-w-0 flex-1">
                  <Link href={`/admin/analytics/visit/${s.session_id}`} className="text-lg hover:text-oxblood">{visitorLabel(s)}</Link>
                  <span className="font-ui block text-xs text-ink-soft">
                    {formatWhen(s.started_at)} · {s.order_total ? formatINR(s.order_total) : ""} {bagNames(s.session_id) && `· ${bagNames(s.session_id)}`}
                  </span>
                </span>
                {s.phone && (
                  <a
                    href={`https://wa.me/91${s.phone}?text=${encodeURIComponent(`Hello ${s.customer_name?.split(" ")[0] ?? ""}, this is ${site.name}. We saw your order${s.order_number ? ` ${s.order_number}` : ""} was not completed. Can we help you finish it?`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="label-caps link-quiet"
                  >
                    WhatsApp ↗
                  </a>
                )}
                <Link href={`/admin/analytics/visit/${s.session_id}`} className="label-caps link-quiet">Journey →</Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Left with a full bag" note="Added pieces to the bag but never went to checkout. We do not know who these are unless they come back.">
        {leftWithBag.length === 0 ? (
          <Empty>No abandoned bags in this period.</Empty>
        ) : (
          <ul className="divide-y divide-gold/40 border-y border-gold/60">
            {leftWithBag.slice(0, 30).map((s) => (
              <li key={s.session_id}>
                <Link href={`/admin/analytics/visit/${s.session_id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 hover:text-oxblood">
                  <span className="min-w-0 flex-1">
                    <span className="block text-lg">{bagNames(s.session_id) || `${s.added} piece(s)`}</span>
                    <span className="font-ui block text-xs text-ink-soft">
                      {visitorLabel(s)} · {formatWhen(s.started_at)} · {source(s)} · {s.device ?? ""}
                    </span>
                  </span>
                  <span className="label-caps text-ink-soft">Journey →</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Pieces" note="Most viewed in this period. “Added” counts pieces put in a bag; “Sold” counts paid orders.">
        {productRows.length === 0 ? (
          <Empty>No product views yet.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-left">
              <thead>
                <tr className="label-caps text-[0.6rem] text-ink-soft">
                  <th className="py-2 font-normal">Piece</th>
                  <th className="py-2 text-right font-normal">Views</th>
                  <th className="py-2 text-right font-normal">Added</th>
                  <th className="py-2 text-right font-normal">Sold</th>
                  <th className="py-2 text-right font-normal">Added after viewing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold/40">
                {productRows.map((r) => {
                  const p = products.get(r.product_id) as ProductInfo;
                  return (
                    <tr key={r.product_id}>
                      <td className="py-2">
                        <Link href={`/admin/products/${p.id}`} className="hover:text-oxblood">{p.name}</Link>
                        <span className="font-ui block text-xs text-ink-soft">{formatINR(p.price)}</span>
                      </td>
                      <td className="py-2 text-right">{r.views}</td>
                      <td className="py-2 text-right">{r.added}</td>
                      <td className="py-2 text-right">{r.sold}</td>
                      <td className="py-2 text-right text-ink-soft">{percent(Math.min(r.added, r.visits), r.visits)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <div className="grid gap-x-10 lg:grid-cols-3">
        <Section title="Came from">
          <CountList rows={sources} total={total} />
        </Section>
        <Section title="Devices">
          <CountList rows={devices} total={total} />
        </Section>
        <Section title="Cities">
          {cities.length ? <CountList rows={cities.slice(0, 8)} total={total} /> : <Empty>Shown once the site is on Vercel.</Empty>}
        </Section>
      </div>

      <Section title="Searched for" note="What visitors typed in search. Words with no results may be pieces worth stocking.">
        {searches.length === 0 ? (
          <Empty>No searches in this period.</Empty>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {searches.slice(0, 30).map((s) => (
              <li key={s.key} className={`border px-3 py-1 ${s.flag ? "border-oxblood/60 text-oxblood" : "border-gold/70"}`}>
                {s.key} <span className="font-ui text-xs text-ink-soft">×{s.n}{s.flag ? " · nothing found" : ""}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Every visit" note="Newest first. Open one to see each step that visitor took.">
        <div className="mb-3 flex flex-wrap gap-2">
          {FILTERS.map((f) => {
            const n = f.key === "all" ? total : sessions.filter((s) => outcome(s) === f.key).length;
            return (
              <Link
                key={f.key}
                href={href({ show: f.key })}
                aria-current={f.key === filter ? "page" : undefined}
                className={`label-caps border px-3 py-1.5 text-[0.6rem] ${f.key === filter ? "border-umber bg-umber text-parchment" : "border-gold/70 hover:border-umber"}`}
              >
                {f.label} · {n}
              </Link>
            );
          })}
        </div>
        {shown.length === 0 ? (
          <Empty>No visits here yet.</Empty>
        ) : (
          <ul className="divide-y divide-gold/40 border-y border-gold/60">
            {shown.slice(0, 150).map((s) => {
              const o = outcome(s);
              return (
                <li key={s.session_id}>
                  <Link
                    href={`/admin/analytics/visit/${s.session_id}`}
                    className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 py-3 hover:bg-placeholder/40 sm:grid-cols-[10rem_1fr_auto] sm:px-2"
                  >
                    <span className="sm:order-1">
                      <span className="block text-lg">{visitorLabel(s)}</span>
                      <span className="font-ui block text-xs text-ink-soft">
                        {formatWhen(s.started_at)}
                        {s.visit_number > 1 ? ` · visit ${s.visit_number}` : " · first visit"}
                      </span>
                    </span>
                    <span className={`label-caps border px-2 py-1 text-[0.56rem] sm:order-3 ${o === "bought" ? "border-gold bg-gold/15" : o === "checkout" || o === "bag" ? "border-oxblood/60 text-oxblood" : "border-ink/30 text-ink-soft"}`}>
                      {OUTCOMES[o]}
                    </span>
                    <span className="font-ui col-span-2 text-xs text-ink-soft sm:order-2 sm:col-span-1">
                      {source(s)} · {s.device ?? "?"}
                      {s.city ? ` · ${s.city}` : ""} · {s.pages} {s.pages === 1 ? "page" : "pages"} · {s.products_viewed} {s.products_viewed === 1 ? "piece" : "pieces"} viewed
                      {s.added ? ` · ${s.added} added` : ""} · {duration(s.started_at, s.ended_at)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        {shown.length > 150 && <p className="mt-2 font-ui text-xs text-ink-soft">Showing the newest 150 of {shown.length}.</p>}
      </Section>

      <p className="mt-10 font-ui text-xs text-ink-soft">
        Your own visits count too. To leave a phone or computer out, open{" "}
        <a href={`${site.url}/?notrack=1`} target="_blank" rel="noopener" className="link-quiet">{site.url.replace(/^https?:\/\//, "")}/?notrack=1</a>{" "}
        once on it (and <code>?notrack=0</code> to undo).
      </p>
    </>
  );
}

function countBy<T>(rows: T[], key: (r: T) => string, flag?: (r: T) => boolean) {
  const m = new Map<string, { key: string; n: number; flag: boolean }>();
  for (const r of rows) {
    const k = key(r);
    if (!k) continue;
    const e = m.get(k) ?? { key: k, n: 0, flag: false };
    e.n++;
    if (flag?.(r)) e.flag = true;
    m.set(k, e);
  }
  return [...m.values()].sort((a, b) => b.n - a.n);
}

function CountList({ rows, total }: { rows: { key: string; n: number }[]; total: number }) {
  if (!rows.length) return <Empty>Nothing yet.</Empty>;
  return (
    <ul className="divide-y divide-gold/40 border-y border-gold/60">
      {rows.map((r) => (
        <li key={r.key} className="flex items-baseline justify-between gap-3 py-2">
          <span className="truncate capitalize">{r.key}</span>
          <span className="font-ui whitespace-nowrap text-xs text-ink-soft">
            {r.n} · {percent(r.n, total)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="font-display text-3xl">{title}</h2>
      {note && <p className="mb-3 mt-1 font-ui text-xs text-ink-soft">{note}</p>}
      <div className={note ? "" : "mt-3"}>{children}</div>
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="border-y border-gold/60 py-5 text-center italic text-ink-soft">{children}</p>;
}
