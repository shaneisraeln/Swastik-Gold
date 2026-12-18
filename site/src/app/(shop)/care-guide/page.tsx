import type { Metadata } from "next";
import InfoPage from "@/components/InfoPage";

export const metadata: Metadata = { title: "Care guide", description: "How to keep gold-plated jewellery bright." };

export default function CareGuidePage() {
  return (
    <InfoPage
      title="Care guide"
      lead="Gold plating is a thin, beautiful skin. With a little care it keeps its warmth for years."
    >
      <h2>Wearing</h2>
      <ul>
        <li>Put jewellery on last, after perfume, lotion and hairspray have dried.</li>
        <li>Take it off before bathing, swimming, exercise or sleep.</li>
        <li>Avoid contact with water, sweat and household chemicals.</li>
      </ul>
      <h2>Cleaning</h2>
      <ul>
        <li>Wipe gently with a soft, dry cloth after each wear.</li>
        <li>Never use polish, dips or abrasive cloths; they remove plating.</li>
      </ul>
      <h2>Storing</h2>
      <ul>
        <li>Keep each piece in its own pouch or a lined box, away from air and damp.</li>
        <li>A small sachet of silica gel in the box helps in humid months.</li>
      </ul>
    </InfoPage>
  );
}
