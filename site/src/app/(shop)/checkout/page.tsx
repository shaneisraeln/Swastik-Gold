import type { Metadata } from "next";
import CheckoutForm from "@/components/CheckoutForm";
import { paymentMode } from "@/lib/orders/server";
import { razorpayTestMode } from "@/lib/razorpay";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  const mode = paymentMode();
  return (
    <div className="px-4 pb-24 pt-28 sm:px-6 lg:px-10">
      <h1 className="font-display mb-12 text-center text-5xl sm:text-6xl">Checkout</h1>
      <CheckoutForm mode={mode} testKeys={mode === "razorpay" && razorpayTestMode} />
    </div>
  );
}
