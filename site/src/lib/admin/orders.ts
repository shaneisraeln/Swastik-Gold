"use server";

import { FULFILMENT, type Fulfilment } from "@/lib/orders/shared";
import { requireAdminAction } from "./auth";

export type OrderPatch = {
  fulfilment?: Fulfilment;
  courier?: string;
  tracking?: string;
  note?: string;
  refunded?: boolean;
};

/** Packing, shipping and notes. Payment status only ever moves paid → refunded here (after a refund in Razorpay). */
export async function updateOrder(id: string, patch: OrderPatch): Promise<{ ok: true } | { ok: false; error: string }> {
  const { supabase } = await requireAdminAction();
  const update: Record<string, string> = {};
  if (patch.fulfilment !== undefined) {
    if (!(patch.fulfilment in FULFILMENT)) return { ok: false, error: "Unknown status." };
    update.fulfilment = patch.fulfilment;
  }
  if (patch.courier !== undefined) update.courier = String(patch.courier).trim().slice(0, 80);
  if (patch.tracking !== undefined) update.tracking = String(patch.tracking).trim().slice(0, 120);
  if (patch.note !== undefined) update.note = String(patch.note).trim().slice(0, 2000);

  let query = supabase.from("orders").update(patch.refunded ? { ...update, payment_status: "refunded" } : update).eq("id", id);
  if (patch.refunded) query = query.eq("payment_status", "paid");
  const { data, error } = await query.select("id");
  if (error) return { ok: false, error: `Could not save: ${error.message}` };
  if (!data?.length) return { ok: false, error: "This order could not be changed. Reload the page and try again." };
  return { ok: true };
}
