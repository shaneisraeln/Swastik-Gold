import type { Metadata } from "next";
import InfoPage from "@/components/InfoPage";
import { formatINR, site } from "@/lib/site";

export const metadata: Metadata = { title: "Shipping and returns", description: "Delivery times, charges and our return policy." };

// SAMPLE POLICY: confirm terms with the owner before launch.
export default function ShippingPage() {
  return (
    <InfoPage
      title="Shipping and returns"
      lead="Every order is packed by hand in a gift-ready box and sent with a tracked courier across India."
    >
      <h2>Delivery</h2>
      <ul>
        <li>Standard delivery: 4–7 working days. Free on orders over {formatINR(site.freeDeliveryOver)}, otherwise {formatINR(site.deliveryFee)}.</li>
        <li>Express delivery: 2–3 working days in most cities.</li>
      </ul>
      <h2>Returns</h2>
      <ul>
        <li>Returns are accepted within 7 days of delivery for unworn pieces in their original packaging.</li>
        <li>Earrings cannot be returned for hygiene reasons, unless they arrive damaged.</li>
        <li>If a piece arrives damaged, write to us on WhatsApp within 48 hours with a photo and we will replace it.</li>
      </ul>
    </InfoPage>
  );
}
