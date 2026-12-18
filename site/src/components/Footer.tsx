import Link from "next/link";
import { getCategories } from "@/lib/catalog";
import { site, whatsappLink } from "@/lib/site";
import { InstagramIcon, WhatsAppIcon } from "./Icons";
import { Ornament } from "./Ornament";

export default async function Footer() {
  const categories = await getCategories();
  return (
    <footer className="surface-dark">
      <div className="mx-auto max-w-[1440px] px-4 pb-10 pt-16 sm:px-6 lg:px-10">
        <div className="text-center">
          <Link href="/" className="font-display text-4xl text-gold sm:text-5xl">
            Swastik Gold
          </Link>
          <p className="mx-auto mt-4 max-w-md italic text-parchment/80">{site.tagline}</p>
          <Ornament className="mt-8" />
        </div>

        <div className="mt-10 grid gap-10 text-center sm:grid-cols-3 sm:text-left">
          <nav aria-label="Collections">
            <h2 className="label-caps text-gold">Collections</h2>
            <ul className="mt-4 space-y-2">
              {categories.map((c) => (
                <li key={c.slug}>
                  <Link href={`/${c.slug}`} className="link-quiet">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Information">
            <h2 className="label-caps text-gold">The house</h2>
            <ul className="mt-4 space-y-2">
              <li><Link href="/about" className="link-quiet">About</Link></li>
              <li><Link href="/care-guide" className="link-quiet">Care guide</Link></li>
              <li><Link href="/shipping-and-returns" className="link-quiet">Shipping and returns</Link></li>
              <li><Link href="/contact" className="link-quiet">Contact</Link></li>
              <li><Link href="/privacy" className="link-quiet">Privacy</Link></li>
            </ul>
          </nav>
          <div>
            <h2 className="label-caps text-gold">Write to us</h2>
            <ul className="mt-4 flex justify-center gap-5 sm:justify-start">
              <li>
                <a href={site.instagram} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 link-quiet">
                  <InstagramIcon /> Instagram
                </a>
              </li>
              <li>
                <a href={whatsappLink("Hello Swastik Gold")} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 link-quiet">
                  <WhatsAppIcon /> WhatsApp
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 border-t border-gold/40 pt-6 text-center">
          <p className="label-caps text-parchment/80">All pieces are imitation jewellery · gold-plated brass, not solid gold</p>
          <p className="mt-3 text-sm text-parchment/60">© Swastik Gold</p>
        </div>
      </div>
    </footer>
  );
}
