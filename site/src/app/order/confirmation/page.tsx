import type { Metadata } from "next";
import OrderConfirmation from "./OrderConfirmation";

export const metadata: Metadata = { title: "Thank you", robots: { index: false } };

export default function ConfirmationPage() {
  return (
    <div className="px-4 pb-24 pt-28 sm:px-6">
      <OrderConfirmation />
    </div>
  );
}
