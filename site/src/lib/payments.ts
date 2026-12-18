// Payment adapter. v1 ships a MOCK so a test order completes end to end (PRD §15, phase 5).
//
// To go live with Razorpay (hosted checkout, card data never touches this site):
//  1. Add a route handler (e.g. app/api/razorpay/order/route.ts) that re-prices the cart from the
//     catalogue on the server, re-checks stock, and creates a Razorpay order with RAZORPAY_KEY_SECRET.
//  2. Load https://checkout.razorpay.com/v1/checkout.js and open it with NEXT_PUBLIC_RAZORPAY_KEY_ID
//     and the returned order id.
//  3. Verify the payment signature in a second route handler before marking the order paid.
// Only `startPayment` below needs to change; the checkout form calls nothing else.

export type PaymentMethod = "upi" | "card" | "netbanking"; // No cash on delivery (owner decision)

export const PAYMENT_METHODS: { id: PaymentMethod; label: string; hint: string }[] = [
  { id: "upi", label: "UPI", hint: "Google Pay, PhonePe, Paytm or any UPI app" },
  { id: "card", label: "Credit or debit card", hint: "Visa, Mastercard, RuPay" },
  { id: "netbanking", label: "Net banking", hint: "All major Indian banks" },
];

export type PaymentResult = { ok: true; status: "paid" | "pending" } | { ok: false; error: string };

export async function startPayment(method: PaymentMethod, amount: number): Promise<PaymentResult> {
  void method;
  void amount;
  await new Promise((r) => setTimeout(r, 1400)); // simulate the gateway round trip
  return { ok: true, status: "paid" };
}
