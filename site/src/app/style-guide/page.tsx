import type { Metadata } from "next";
import DropCap from "@/components/DropCap";
import PlaceholderImage from "@/components/PlaceholderImage";
import { DoubleRule, Ornament, RuledHeading } from "@/components/Ornament";

export const metadata: Metadata = { title: "Style guide", robots: { index: false } };

const colours = [
  { name: "Aged parchment", hex: "#EFE6D2", role: "Page background", cls: "bg-parchment" },
  { name: "Deep umber", hex: "#1C140D", role: "Dark sections, loader", cls: "bg-umber" },
  { name: "Ink brown", hex: "#2B1E14", role: "Primary text", cls: "bg-ink" },
  { name: "Antique gold", hex: "#A67C2E", role: "Accent, lines, buttons", cls: "bg-gold" },
  { name: "Oxblood", hex: "#5B1F1A", role: "Rare highlight", cls: "bg-oxblood" },
  { name: "Placeholder", hex: "#D9CBAE", role: "Image placeholder", cls: "bg-placeholder" },
];

const slots = [
  { label: "Home section · 9:16", ratio: "9 / 16", w: "w-32" },
  { label: "Banner · 16:9", ratio: "16 / 9", w: "w-80" },
  { label: "Product · 4:5", ratio: "4 / 5", w: "w-40" },
  { label: "Feature · 3:2", ratio: "3 / 2", w: "w-64" },
];

/** Phase 1 acceptance: colours, type and placeholders (PRD §15). */
export default function StyleGuidePage() {
  return (
    <div className="px-4 pb-24 pt-28 sm:px-6 lg:px-10">
      <RuledHeading as="h1">Style guide</RuledHeading>

      <section className="mx-auto mt-16 max-w-5xl">
        <h2 className="label-caps text-ink-soft">Colour</h2>
        <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {colours.map((c) => (
            <li key={c.hex} className="border border-gold/50">
              <div className={`h-24 ${c.cls}`} />
              <div className="p-3">
                <p className="font-display text-xl">{c.name}</p>
                <p className="font-ui text-xs text-ink-soft">{c.hex} · {c.role}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto mt-16 max-w-5xl">
        <h2 className="label-caps text-ink-soft">Type</h2>
        <div className="mt-6 space-y-6">
          <p className="font-display text-7xl">Swastik Gold</p>
          <p className="font-display text-4xl">Heading, Playfair Display Italic</p>
          <p className="text-xl">Body, Cormorant Garamond. The quick brown fox jumps over the lazy dog. ₹1,290</p>
          <p className="label-caps">Menu and labels · small caps, wide tracking</p>
          <p className="font-ui text-xs text-ink-soft">Tiny UI text, form hints only</p>
          <DropCap className="max-w-2xl text-xl">
            Drop caps open every catalogue entry, set in antique gold like the first letter of a printed page.
          </DropCap>
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-5xl">
        <h2 className="label-caps text-ink-soft">Rules and ornaments</h2>
        <DoubleRule className="mt-6" />
        <Ornament className="mt-8" />
      </section>

      <section className="mx-auto mt-16 max-w-5xl">
        <h2 className="label-caps text-ink-soft">Buttons</h2>
        <div className="mt-6 flex flex-wrap gap-4">
          <button className="btn-gold text-ink">Outlined</button>
          <button className="btn-solid">Primary</button>
        </div>
        <div className="surface-dark mt-6 flex flex-wrap gap-4 p-8">
          <button className="btn-gold text-parchment">Explore</button>
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-5xl">
        <h2 className="label-caps text-ink-soft">Image placeholders</h2>
        <div className="mt-6 flex flex-wrap items-end gap-6">
          {slots.map((s) => (
            <div key={s.label} className={s.w}>
              <PlaceholderImage image={{ src: null, alt: s.label }} ratio={s.ratio} label={s.label} />
            </div>
          ))}
          <div className="w-40">
            <PlaceholderImage image={{ src: "/does-not-exist.jpg", alt: "Broken image falls back" }} ratio="4 / 5" label="Broken src → fallback" />
          </div>
        </div>
      </section>
    </div>
  );
}
