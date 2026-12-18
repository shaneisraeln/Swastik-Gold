import type { Metadata } from "next";
import InfoPage from "@/components/InfoPage";

export const metadata: Metadata = { title: "About", description: "The story of Swastik Gold." };

// SAMPLE COPY: replace with the owner's own story before launch.
export default function AboutPage() {
  return (
    <InfoPage
      title="About"
      lead="Swastik Gold began with a simple wish: that beautiful jewellery should feel like an heirloom, even when it is made to be worn every day and priced for every occasion."
    >
      <p>
        Our pieces are imitation jewellery: brass, carefully cast and finished by hand, then plated in gold. We take our
        shapes from old family jewellery boxes: temple motifs, domed jhumkas, engraved kadas. We finish them with the
        same patience a jeweller would give to gold.
      </p>
      <h2>What we promise</h2>
      <ul>
        <li>Honest descriptions: every piece is clearly marked as imitation jewellery.</li>
        <li>Consistent quality: each piece is checked by hand before it is packed.</li>
        <li>Fair prices for pieces made to last through many festivals.</li>
      </ul>
    </InfoPage>
  );
}
