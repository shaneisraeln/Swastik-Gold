import Link from "next/link";
import { notFound } from "next/navigation";
import { Panel } from "@/components/admin/Fields";
import PlaceholderImage from "@/components/PlaceholderImage";
import { requireAdminPage } from "@/lib/admin/auth";
import { methodLabel } from "@/lib/orders/shared";
import type { OrderItemRow, OrderRow } from "@/lib/orders/server";
import { formatINR } from "@/lib/site";
import { StatusPills, formatWhen } from "../parts";
import { CopyAddress, OrderActions } from "./OrderActions";

export const instant = false;
export const metadata = { title: "Order" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function OrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { supabase } = await requireAdminPage();
  const [o, it] = await Promise.all([
    supabase.from("orders").select("*").eq("id", id).maybeSingle(),
    supabase.from("order_items").select("*").eq("order_id", id).order("id"),
  ]);
  if (!o.data) notFound();
  const order = o.data as OrderRow;
  const items = (it.data ?? []) as OrderItemRow[];
  const a = order.address;
  const addressText = [order.customer_name, a.line1, a.line2, `${a.city}, ${a.state} ${a.pincode}`, `Phone ${order.phone}`]
    .filter(Boolean)
    .join("\n");

  return (
    <>
      <Link href="/admin/orders" className="label-caps link-quiet text-ink-soft">← Orders</Link>
      <div className="mb-8 mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-5xl">{order.number}</h1>
          <p className="mt-1 italic text-ink-soft">
            {order.paid_at ? `Paid ${formatWhen(order.paid_at)}` : `Started ${formatWhen(order.created_at)}, not paid`}
            {" · "}
            {order.delivery === "express" ? "Express delivery (2–3 days)" : "Standard delivery (4–7 days)"}
          </p>
        </div>
        <StatusPills payment={order.payment_status} fulfilment={order.fulfilment} />
      </div>

      {order.payment_status === "pending" && (
        <p className="mb-6 border border-oxblood/50 p-4 text-oxblood">
          This customer did not finish paying. Do not send anything unless the payment shows as captured in Razorpay.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <Panel title="Pieces" aside={<span className="font-ui text-xs text-ink-soft">{items.reduce((n, i) => n + i.quantity, 0)} in all</span>}>
            <ul className="divide-y divide-gold/40">
              {items.map((i) => (
                <li key={i.id} className="flex items-center gap-4 py-3 first:pt-0">
                  <span className="w-14 shrink-0">
                    <PlaceholderImage image={{ src: i.image, alt: i.name }} ratio="4 / 5" label="" sizes="56px" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="font-display block text-xl leading-tight">
                      {i.product_id ? <Link href={`/admin/products/${i.product_id}`} className="hover:text-oxblood">{i.name}</Link> : i.name}
                    </span>
                    <span className="font-ui block text-xs text-ink-soft">
                      {i.variant ? `Size ${i.variant} · ` : ""}
                      {i.quantity} × {formatINR(i.price)}
                    </span>
                  </span>
                  <span className="whitespace-nowrap text-lg">
                    {i.quantity > 1 && <span className="font-display mr-3 text-2xl text-oxblood">×{i.quantity}</span>}
                    {formatINR(i.price * i.quantity)}
                  </span>
                </li>
              ))}
            </ul>
            <dl className="space-y-1 border-t border-gold/60 pt-3">
              <div className="flex justify-between"><dt className="text-ink-soft">Pieces</dt><dd>{formatINR(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-soft">Delivery charged</dt><dd>{order.shipping ? formatINR(order.shipping) : "Free"}</dd></div>
              <div className="flex justify-between border-t border-gold/60 pt-2 text-xl"><dt className="label-caps self-center">Total</dt><dd>{formatINR(order.total)}</dd></div>
            </dl>
          </Panel>

          <OrderActions
            order={{
              id: order.id,
              number: order.number,
              name: order.customer_name,
              phone: order.phone,
              fulfilment: order.fulfilment,
              payment: order.payment_status,
              courier: order.courier,
              tracking: order.tracking,
              note: order.note,
            }}
          />
        </div>

        <div className="space-y-6">
          <Panel title="Ship to">
            <address className="whitespace-pre-line not-italic leading-relaxed">{addressText}</address>
            <CopyAddress text={addressText} />
            <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-gold/50 pt-4">
              <a href={`tel:+91${order.phone}`} className="label-caps link-quiet">Call</a>
              <a href={`mailto:${order.email}?subject=${encodeURIComponent(`Your Swastik Gold order ${order.number}`)}`} className="label-caps link-quiet break-all">
                {order.email}
              </a>
            </div>
          </Panel>

          <Panel title="Payment">
            <dl className="space-y-2">
              <div><dt className="label-caps text-ink-soft">Status</dt><dd className="text-lg">{order.payment_status === "paid" ? "Paid" : order.payment_status === "refunded" ? "Refunded" : "Not paid"}</dd></div>
              {order.payment_status !== "pending" && (
                <div><dt className="label-caps text-ink-soft">Method</dt><dd className="text-lg">{methodLabel(order.payment_method)}</dd></div>
              )}
              {order.razorpay_payment_id && (
                <div>
                  <dt className="label-caps text-ink-soft">Razorpay payment</dt>
                  <dd>
                    <a
                      href={`https://dashboard.razorpay.com/app/payments/${order.razorpay_payment_id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link-quiet font-ui text-sm"
                    >
                      {order.razorpay_payment_id} ↗
                    </a>
                  </dd>
                </div>
              )}
            </dl>
            <p className="font-ui text-xs text-ink-soft">
              Refunds are made in the Razorpay dashboard (open the payment, then Issue refund). Afterwards mark the order refunded below.
            </p>
          </Panel>
        </div>
      </div>
    </>
  );
}
