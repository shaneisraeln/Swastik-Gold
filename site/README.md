# Swastik Gold website

Imitation-jewellery store built from `../Swastik Gold website PRD.md`.
Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 · Motion.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

## Changing products, prices and photos (no code)

Everything lives in **`src/data/catalog.json`**.

- **Photo:** put the file in `public/images/...` and set the image's `src`, e.g.
  `"src": "/images/products/rajwadi-kada-1.jpg"`. A `null` src (or a broken one) shows the placeholder.
  Upload one large original; the site serves resized AVIF/WebP automatically.
- **Sizes to supply** (PRD §10): home sections 1080×1920 (`homeImage.mobile`) and 2400×1350 (`homeImage.desktop`),
  category banners 2400×1350, product photos 1200×1500 (4:5), optional `featureImage` 1800×1200 (3:2) for featured products.
- **Alt text:** the `alt` next to each `src`.
- **Product:** edit `name`, `price` (₹), `story`, `description`, `details`, `variants` (with stock), `inStock`, `featured`.
  A new product needs a unique `id` and `slug`. Its URL is `/<category>/<slug>`.
- Every starter product has `"sample": true`. Replace them all before launch.

Business details (WhatsApp number, Instagram, email, delivery fees) are in `src/lib/site.ts`.

## Where things are

| Area | File |
| --- | --- |
| Design tokens, textures, buttons | `src/app/globals.css` |
| Loader (once per session) | `src/components/Loader.tsx`, `LoaderController.tsx` |
| Home sections / product list | `src/components/FullScreenSection.tsx`, `src/app/page.tsx` |
| Category catalogue | `src/components/Catalogue.tsx`, `NewsletterEntry.tsx` |
| Product page | `src/app/[category]/[product]/page.tsx` |
| Cart, wishlist, orders (browser storage) | `src/lib/store.tsx`, `src/components/CartDrawer.tsx` |
| Checkout + payment (mock) | `src/components/CheckoutForm.tsx`, `src/lib/payments.ts` |
| Real 404s for unknown URLs | `src/proxy.ts` (add new top-level pages to its list) |
| Style guide (phase 1 check) | `/style-guide` |

## Not done yet (needs a backend or owner input)

- **Razorpay:** `src/lib/payments.ts` is a mock that always succeeds. The steps to go live are in that file.
- **Receipts** open the customer's WhatsApp or email app with the receipt filled in; sending automatically needs a server.
- **Login by phone OTP / email** (F14, P2) and **admin panel** (F15) wait for the store backend (Shopify headless or Medusa).
- Orders are stored only in the customer's browser until that backend exists.
