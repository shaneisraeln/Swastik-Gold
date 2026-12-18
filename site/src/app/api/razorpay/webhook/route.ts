import { revalidateTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/catalog";
import { markPaid } from "@/lib/orders/server";
import { webhookConfigured, webhookSignatureValid, type RazorpayPayment } from "@/lib/razorpay";
import { serviceConfigured } from "@/lib/supabase/service";

// Razorpay → this site, server to server. Marks an order paid even if the customer closed the page
// before the browser could confirm it. Set up in Razorpay Dashboard → Accounts & Settings → Webhooks:
// URL https://<your domain>/api/razorpay/webhook, events payment.captured and order.paid.

type WebhookBody = {
  event?: string;
  payload?: { payment?: { entity?: RazorpayPayment } };
};

export async function POST(request: Request) {
  if (!webhookConfigured || !serviceConfigured) {
    return Response.json({ error: "Webhook not configured" }, { status: 503 });
  }

  const raw = await request.text();
  if (!webhookSignatureValid(raw, request.headers.get("x-razorpay-signature") ?? "")) {
    return Response.json({ error: "Bad signature" }, { status: 400 });
  }

  let body: WebhookBody;
  try {
    body = JSON.parse(raw) as WebhookBody;
  } catch {
    return Response.json({ error: "Bad body" }, { status: 400 });
  }

  const payment = body.payload?.payment?.entity;
  if ((body.event === "payment.captured" || body.event === "order.paid") && payment?.order_id && payment.status === "captured") {
    try {
      const order = await markPaid(payment.order_id, payment.id, payment.method, payment.amount);
      if (order) revalidateTag(CATALOG_TAG, "max");
    } catch (e) {
      // A non-2xx reply makes Razorpay retry later.
      console.error("webhook markPaid failed", payment.order_id, e instanceof Error ? e.message : e);
      return Response.json({ error: "Could not record payment" }, { status: 500 });
    }
  }

  return Response.json({ ok: true });
}
