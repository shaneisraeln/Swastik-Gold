import { FULFILMENT, PAYMENT_STATUS, type Fulfilment, type PaymentStatus } from "@/lib/orders/shared";

/** True when 0002_orders.sql has not been run yet. */
export function ordersTableMissing(error: { code?: string; message?: string } | null): boolean {
  return Boolean(error && (error.code === "PGRST205" || error.code === "42P01" || /orders/.test(error.message ?? "") && /not find|does not exist/.test(error.message ?? "")));
}

export function OrdersSetupNotice() {
  return (
    <div className="mt-8 border border-gold p-6">
      <p className="font-display text-2xl">Orders are not switched on yet</p>
      <p className="mt-2">
        In Supabase, open <strong>SQL Editor</strong>, paste the contents of <code>supabase/migrations/0002_orders.sql</code> and
        press <strong>Run</strong>. Then reload this page.
      </p>
    </div>
  );
}

const when = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});

export function formatWhen(iso: string): string {
  return when.format(new Date(iso));
}

export function StatusPills({ payment, fulfilment }: { payment: PaymentStatus; fulfilment: Fulfilment }) {
  const pill = "label-caps inline-block border px-2 py-1 text-[0.58rem]";
  if (payment === "pending") return <span className={`${pill} border-ink/30 text-ink-soft`}>{PAYMENT_STATUS.pending}</span>;
  const tone =
    fulfilment === "new" ? "border-oxblood/70 bg-oxblood/10 text-oxblood"
    : fulfilment === "packed" ? "border-umber text-ink"
    : fulfilment === "shipped" ? "border-gold bg-gold/15 text-ink"
    : fulfilment === "delivered" ? "border-ink/30 text-ink-soft"
    : "border-ink/30 text-ink-soft";
  return (
    <span className="inline-flex flex-wrap justify-end gap-1">
      <span className={`${pill} ${tone}`}>{FULFILMENT[fulfilment]}</span>
      {payment === "refunded" && <span className={`${pill} border-ink/30 text-ink-soft`}>{PAYMENT_STATUS.refunded}</span>}
    </span>
  );
}
