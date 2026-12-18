import type { Metadata } from "next";
import InfoPage from "@/components/InfoPage";

export const metadata: Metadata = { title: "Privacy", description: "How Swastik Gold handles your information." };

// SAMPLE POLICY: have it reviewed before launch.
export default function PrivacyPage() {
  return (
    <InfoPage
      title="Privacy"
      lead="We collect only what we need to deliver your order, and we never sell your information."
    >
      <ul>
        <li>Your name, phone, email and address are used to process and deliver your order.</li>
        <li>Payments are handled by our payment gateway; we never see or store your card details.</li>
        <li>Your bag and wishlist are kept in your own browser until you sign in.</li>
        <li>
          To improve the shop we record, on our own servers, which of our pages and pieces are viewed and what is added to
          the bag, against a random number stored in your browser. It is never shared or used to follow you on other sites.
        </li>
      </ul>
    </InfoPage>
  );
}
