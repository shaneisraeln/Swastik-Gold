import type { Metadata } from "next";
import InfoPage from "@/components/InfoPage";
import { site, whatsappLink } from "@/lib/site";

export const metadata: Metadata = { title: "Contact", description: "Write to Swastik Gold on WhatsApp, Instagram or email." };

export default function ContactPage() {
  return (
    <InfoPage
      title="Contact"
      lead="We are happy to help with sizes, gifting, bulk orders for weddings, or anything about a piece you have bought."
    >
      <ul>
        <li>
          WhatsApp:{" "}
          <a href={whatsappLink("Hello Swastik Gold")} target="_blank" rel="noopener noreferrer" className="link-quiet">
            message us
          </a>{" "}
          (fastest, usually within a few hours)
        </li>
        <li>
          Instagram:{" "}
          <a href={site.instagram} target="_blank" rel="noopener noreferrer" className="link-quiet">
            follow and message us
          </a>
        </li>
        <li>
          Email:{" "}
          <a href={`mailto:${site.email}`} className="link-quiet">
            {site.email}
          </a>
        </li>
      </ul>
      <p className="italic text-ink-soft">Monday to Saturday, 10 am to 7 pm IST.</p>
    </InfoPage>
  );
}
