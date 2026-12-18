import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/auth";
import type { OrderRow } from "@/lib/orders/server";
import { formatINR } from "@/lib/site";
import { OrdersSetupNotice, StatusPills, formatWhen, ordersTableMissing } from "./parts";

export const instant = false;
export const metadata = { title: "Orders" };

type Row = Pick<OrderRow, "id" | "number" | "payment_status" | "fulfilment" | "customer_name" | "email" | "phone" | "address" | "total" | "created_at" | "paid_at"> & {
  order_items: { quantity: number }[];
};

const VIEWS = [
  { key: "topack", label: "To pack", hint: "Paid orders waiting to be packed or sent.", test: (o: Row) => o.payment_status === "paid" && (o.fulfilment === "new" || o.fulfilment === "packed") },
  { key: "shipped", label: "On the way", hint: "Sent, not yet marked delivered.", test: (o: Row) => o.payment_status === "paid" && o.fulfilment === "shipped" },
  { key: "delivered", label: "Delivered", hint: "", test: (o: Row) => o.fulfilment === "delivered" },
  { key: "closed", label: "Cancelled & refunds", hint: "", test: (o: Row) => o.payment_status === "refunded" || o.fulfilment === "cancelled" || o.fulfilment === "returned" },
  { key: "all", label: "All paid", hint: "", test: (o: Row) => o.payment_status !== "pending" },
  {
    key: "unpaid",
    label: "Unfinished",
    hint: "Customers who opened the payment window but did not pay. Nothing to send; useful only if someone says they paid.",
    test: (o: Row) => o.payment_status === "pending",
  },
] as const;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  const sp = await searchParams;
  const view = VIEWS.find((v) => v.key === one(sp.view)) ?? VIEWS[0];
  const q = (one(sp.q) ?? "").trim().toLowerCase();

  const { supabase } = await requireAdminPage();
  const { data, error } = await supabase
    .from("orders")
    .select("id, number, payment_status, fulfilment, customer_name, email, phone, address, total, created_at, paid_at, order_items(quantity)")
    .order("created_at", { ascending: false })
    .limit(1000);

  if (error) {
    return (
      <>
        <h1 className="font-display text-5xl">Orders</h1>
        {ordersTableMissing(error) ? (
          <OrdersSetupNotice />
        ) : (
          <p role="alert" className="mt-8 border border-oxblood/50 p-4 text-oxblood">Could not load orders: {error.message}</p>
        )}
      </>
    );
  }

  const orders = (data ?? []) as Row[];
  const inView = orders.filter(view.test);
  const shown = q
    ? inView.filter((o) =>
        [o.number, o.customer_name, o.email, o.phone, o.address?.city, o.address?.pincode].some((f) => f?.toLowerCase().includes(q)),
      )
    : inView;
  const href = (key: string) => `/admin/orders?view=${key}${q ? `&q=${encodeURIComponent(q)}` : ""}`;

  return (
    <>
      <h1 className="font-display text-5xl">Orders</h1>
      <p className="mt-1 italic text-ink-soft">Paid orders appear here the moment Razorpay confirms them.</p>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {VIEWS.map((v) => {
          const count = orders.filter(v.test).length;
          const active = v.key === view.key;
          return (
            <Link
              key={v.key}
              href={href(v.key)}
              aria-current={active ? "page" : undefined}
              className={`label-caps border px-3 py-1.5 text-[0.62rem] ${active ? "border-umber bg-umber text-parchment" : "border-gold/70 hover:border-umber"}`}
            >
              {v.label} · {count}
            </Link>
          );
        })}
      </div>

      <form action="/admin/orders" className="mt-4 flex max-w-md gap-2">
        <input type="hidden" name="view" value={view.key} />
        <input
          name="q"
          type="search"
          defaultValue={q}
          aria-label="Search orders"
          placeholder="Order number, name, phone, city…"
          className="field"
        />
        <button className="btn-gold px-4 text-ink">Search</button>
      </form>

      {view.hint && <p className="mt-4 font-ui text-xs text-ink-soft">{view.hint}</p>}

      {shown.length === 0 ? (
        <p className="mt-8 border-y border-gold/60 py-8 text-center italic text-ink-soft">
          {q ? "No orders match that search." : view.key === "topack" ? "Nothing to pack right now." : "No orders here yet."}
        </p>
      ) : (
        <ul className="mt-6 divide-y divide-gold/40 border-y border-gold/60">
          {shown.map((o) => {
            const pieces = o.order_items.reduce((n, i) => n + i.quantity, 0);
            return (
              <li key={o.id}>
                <Link
                  href={`/admin/orders/${o.id}`}
                  className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 py-3 hover:bg-placeholder/40 sm:grid-cols-[9rem_1fr_6rem_7rem_9rem] sm:px-2"
                >
                  <span>
                    <span className="font-display block text-xl">{o.number}</span>
                    <span className="font-ui block text-xs text-ink-soft">{formatWhen(o.paid_at ?? o.created_at)}</span>
                  </span>
                  <span className="text-right text-lg sm:order-4">{formatINR(o.total)}</span>
                  <span className="min-w-0 sm:order-2">
                    <span className="block truncate text-lg">{o.customer_name}</span>
                    <span className="font-ui block truncate text-xs text-ink-soft">
                      {o.address?.city}, {o.address?.state}
                    </span>
                  </span>
                  <span className="font-ui text-right text-xs text-ink-soft sm:order-3 sm:text-left">
                    {pieces} {pieces === 1 ? "piece" : "pieces"}
                  </span>
                  <span className="col-span-2 sm:order-5 sm:col-span-1 sm:text-right">
                    <StatusPills payment={o.payment_status} fulfilment={o.fulfilment} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
