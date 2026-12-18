// Browser side of Razorpay Checkout. Card and UPI details are entered in Razorpay's own window and
// never touch this site. The server creates the order (startCheckout) and verifies the result
// (confirmPayment) in src/lib/orders/actions.ts.

const SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";

type RazorpaySuccess = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };

type RazorpayInstance = {
  open(): void;
  on(event: "payment.failed", cb: (r: { error?: { description?: string } }) => void): void;
};

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

let loading: Promise<boolean> | null = null;

/** Loads checkout.js once. Safe to call early (e.g. when the checkout page opens) to save time later. */
export function loadRazorpay(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  loading ??= new Promise<boolean>((resolve) => {
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => resolve(Boolean(window.Razorpay));
    s.onerror = () => {
      loading = null; // allow a retry
      s.remove();
      resolve(false);
    };
    document.body.appendChild(s);
  });
  return loading;
}

export type GatewayResult =
  | { status: "paid"; response: RazorpaySuccess }
  | { status: "closed"; lastError?: string }
  | { status: "unavailable" };

export async function openRazorpay(opts: {
  keyId: string;
  orderId: string;
  amount: number;
  number: string;
  shopName: string;
  prefill: { name: string; email: string; contact: string };
}): Promise<GatewayResult> {
  if (!(await loadRazorpay()) || !window.Razorpay) return { status: "unavailable" };
  const Razorpay = window.Razorpay;

  return new Promise<GatewayResult>((resolve) => {
    let lastError: string | undefined;
    const rzp = new Razorpay({
      key: opts.keyId,
      order_id: opts.orderId,
      amount: opts.amount,
      currency: "INR",
      name: opts.shopName,
      description: `Order ${opts.number}`,
      prefill: opts.prefill,
      notes: { order: opts.number },
      theme: { color: "#1C140D" },
      handler: (response: RazorpaySuccess) => resolve({ status: "paid", response }),
      modal: {
        ondismiss: () => resolve({ status: "closed", lastError }),
        confirm_close: true,
      },
    });
    // Razorpay keeps its window open after a failed attempt so the customer can try another way.
    rzp.on("payment.failed", (r) => {
      lastError = r.error?.description;
    });
    rzp.open();
  });
}
