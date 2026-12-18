// Business details. Replace the placeholders before launch.
export const site = {
  name: "Swastik Gold",
  tagline: "Imitation jewellery with the warmth of an old family jeweller.",
  currency: "INR",
  // TODO(owner): real WhatsApp business number in international format, digits only (e.g. 919800000000).
  whatsappNumber: "",
  instagram: "https://instagram.com/",
  email: "hello@example.com",
  freeDeliveryOver: 1499,
  deliveryFee: 79,
  expressSurcharge: 120, // added to the standard charge for 2–3 day delivery
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
};

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function whatsappLink(text: string): string {
  const base = site.whatsappNumber ? `https://wa.me/${site.whatsappNumber}` : "https://wa.me/";
  return `${base}?text=${encodeURIComponent(text)}`;
}
