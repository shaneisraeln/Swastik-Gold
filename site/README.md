# Swastik Gold website

Imitation-jewellery store built from `../Swastik Gold website PRD.md`.
Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 · Motion.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

## Catalogue and admin panel (Supabase)

The owner edits products, prices, photos and categories at **`/admin`**. Data lives in
[Supabase](https://supabase.com) (Postgres + Storage). Without Supabase settings the site runs on the
sample catalogue in `src/data/catalog.json` and `/admin` shows setup steps.

### One-time setup

1. Create a Supabase project (region: Mumbai, `ap-south-1`).
2. In **SQL Editor**, run `supabase/migrations/0001_catalog.sql`. It creates the tables, the security
   rules and the public `catalog` photo bucket.
3. In **Authentication → Sign In / Providers → Email**, turn off **Allow new users to sign up**.
   (Only listed admins can change anything either way; this just keeps strangers from creating logins.)
4. Copy `.env.example` to `.env.local` and fill it in from **Project Settings → API**.
   The service role key is only for the scripts below. Never commit it or give it a `NEXT_PUBLIC_` name.
5. Create the owner's login: `npm run admin:create -- owner@example.com` (asks for a password, 10+ characters).
   Run it again for each extra admin.
6. Optional: `npm run seed` loads the sample categories and pieces (marked **SAMPLE** in the admin) so the
   shop isn't empty. It refuses to run once categories exist.
7. On Vercel, add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `NEXT_PUBLIC_SITE_URL`
   (not the service role key), then redeploy.

### Using the admin

- **Overview** (`/admin`): live, hidden and sold-out counts, a to-do list (sample pieces, pieces without
  photos or description, hidden categories) and recent edits. Every count opens the matching list.
- **Products:** search, filter (Live, Hidden, Sold out, Featured, No photos, No description, Sample), sort.
  Click a price to change it in place; Live/Hidden and In stock/Sold out switch with one click. The ⋯ menu
  duplicates a piece. **Tick several pieces** to show, hide, mark in stock or sold out, feature, move to another
  category, change prices (set, ± %, ± ₹, optional rounding to ₹10) or delete them together.
  "Download as a spreadsheet" exports what is shown (or ticked).
- **Add a piece:** photos first; "Save & add another" keeps the category for the next one; Ctrl+S saves; the
  page warns before leaving with unsaved changes. Large phone photos are shrunk in the browser before upload.
- **Add many** (`/admin/products/bulk`):
  - *From photos:* choose a category and starting price, drop in any number of photos. Files named
    `jhumka-1.jpg`, `jhumka-2.jpg` become one piece called "Jhumka"; camera names (IMG_2041) are left for you
    to name. Adjust names and prices on the grid, then add them (hidden by default, with a one-click "show all").
  - *From a spreadsheet:* download the template, fill it in Excel or Google Sheets, then choose the CSV or paste
    the cells. Rows are checked before import. Existing pieces can be skipped, updated (only the filled-in
    columns change) or added again. Export → edit → import with "Update" is the quickest way to change many
    prices or stock levels.
- **Categories:** reorder (sets the menu and home-page order), show/hide, banner thumbnails, live counts and
  "+ Piece" to add straight into a category. A category can only be deleted once it has no pieces.
- **Photo sizes** (PRD §10): product photos 1200×1500 (4:5), optional feature photo 1800×1200 (3:2), category
  banner 2400×1350, home section 1080×1920 (phone) and 2400×1350 (desktop). JPG, PNG, WebP or AVIF.
- Replace or delete every **SAMPLE** piece before launch.

Business details (WhatsApp number, Instagram, email, delivery fees) are in `src/lib/site.ts`.

## Where things are

| Area | File |
| --- | --- |
| Design tokens, textures, buttons | `src/app/globals.css` |
| Loader (once per session) | `src/components/Loader.tsx`, `LoaderController.tsx` |
| Home sections / product list | `src/components/FullScreenSection.tsx`, `src/app/(shop)/page.tsx` |
| Category catalogue | `src/components/Catalogue.tsx`, `NewsletterEntry.tsx` |
| Product page | `src/app/(shop)/[category]/[product]/page.tsx` |
| Cart, wishlist, orders (browser storage) | `src/lib/store.tsx`, `src/components/CartDrawer.tsx` |
| Checkout + payment (mock) | `src/components/CheckoutForm.tsx`, `src/lib/payments.ts` |
| Real 404s for unknown URLs | `src/proxy.ts` (add new top-level pages to its list) |
| Catalogue loading (cached, refreshed on admin save) | `src/lib/catalog.ts` |
| Admin pages / save actions | `src/app/admin/`, `src/lib/admin/actions.ts` |
| Database schema and security rules | `supabase/migrations/0001_catalog.sql` |
| Style guide (phase 1 check) | `/style-guide` |

## Not done yet (needs a backend or owner input)

- **Razorpay:** `src/lib/payments.ts` is a mock that always succeeds. The steps to go live are in that file.
- **Receipts** open the customer's WhatsApp or email app with the receipt filled in; sending automatically needs a server.
- **Customer login** (F14, P2) is not built.
- **Orders** are stored only in the customer's browser. With payments, they should be saved to Supabase and
  listed in the admin.
