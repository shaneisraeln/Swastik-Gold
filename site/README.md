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
   The service role key is for the scripts below and for saving orders on the server. Never commit it or give
   it a `NEXT_PUBLIC_` name.
5. Create the owner's login: `npm run admin:create -- owner@example.com` (asks for a password, 10+ characters).
   Run it again for each extra admin.
6. Optional: `npm run seed` loads the sample categories and pieces (marked **SAMPLE** in the admin) so the
   shop isn't empty. It refuses to run once categories exist.
7. On Vercel, add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `NEXT_PUBLIC_SITE_URL`,
   plus the payment settings below, then redeploy. For a demo or staging copy also add `NO_INDEX=1`, which keeps
   it out of search engines (remove it and redeploy for the real launch).

## Admin on its own address

Set `ADMIN_HOST` to the admin's address, e.g. `admin.swastikgold.in` (on Vercel: add that domain to the same
project, or a second `*.vercel.app` name such as `swastik-gold-admin.vercel.app`). Then:

- `https://admin.swastikgold.in` opens the admin (sign in at `/admin/login` there);
- `/admin` on the shop's address answers "not found";
- shop pages opened from the admin go to the shop's address (`NEXT_PUBLIC_SITE_URL`).

Locally, `ADMIN_HOST=admin.localhost:3000` and open http://admin.localhost:3000. Without `ADMIN_HOST` the admin
stays at `<shop>/admin`.

## Analytics

**Admin → Analytics** shows, for today / 7 / 30 / 90 days: visitors, visits, the steps to buying (visited →
looked at a product → added to bag → started checkout → paid), checkouts left unpaid (with the customer's name and
a WhatsApp button), bags left without checkout (with the pieces), the most viewed pieces with adds and sales,
where visitors came from (Instagram, Google, WhatsApp, `utm_source` links…), devices, cities (on Vercel),
searches (including ones that found nothing) and every visit. Open a visit to see each step that visitor took,
in order, and their other visits.

- One-time setup: run `supabase/migrations/0003_analytics.sql` in the Supabase SQL Editor.
- Recorded by the shop itself (`src/lib/analytics.ts` → `/api/track` → `analytics_events`); no cookies and no
  third parties. Visitors are anonymous (a random id in their browser) until they start a checkout.
- Bots and the admin are not counted. To leave your own phone or computer out, open `<shop>/?notrack=1` once on it.
- Tag links you share, e.g. `https://swastikgold.in/?utm_source=instagram`, to see which ones bring buyers.

## Payments (Razorpay)

Customers pay by UPI, card, net banking or wallet in Razorpay's own window; card and UPI details never touch
this site. No cash on delivery.

How an order works:

1. **Pay** → the server re-prices the bag from the database, re-checks stock, saves a *pending* order and opens
   a Razorpay order for exactly that amount (browser prices are never trusted).
2. The customer pays in the Razorpay window. Closing it or a failed attempt keeps the bag; pressing Pay again
   reuses the same order.
3. The server checks Razorpay's signature, reads the payment back from Razorpay (capturing it if needed) and
   marks the order **paid**. Sized pieces (e.g. bangle sizes) lose stock at this moment.
4. If the customer closes the page right after paying, the **webhook** marks the order paid instead. Either path
   can run first; an order is only ever marked paid once.

### Switching payments on

1. In Supabase **SQL Editor**, run `supabase/migrations/0002_orders.sql` (orders tables and security rules).
2. In the Razorpay Dashboard switch to **Test Mode**, then **Account & Settings → API Keys → Generate Key**.
   Put the Key Id and Key Secret in `.env.local` as `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`, and make sure
   `SUPABASE_SERVICE_ROLE_KEY` is set. Restart `npm run dev`.
3. Try a test order with Razorpay's test card or UPI (`success@razorpay`). It appears in **Admin → Orders**.
4. Webhook (needs the site on a public address, so do this once it is on Vercel): **Account & Settings →
   Webhooks → Add New Webhook**, URL `https://<your domain>/api/razorpay/webhook`, a secret of your choice,
   events **payment.captured** and **order.paid**. Put the same secret in `RAZORPAY_WEBHOOK_SECRET`.
5. On Vercel add `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` and
   `SUPABASE_SERVICE_ROLE_KEY` as environment variables (never with a `NEXT_PUBLIC_` name), then redeploy.
6. Going live: once Razorpay has activated the account (KYC), generate **Live Mode** keys, swap them in on
   Vercel, add the webhook again in Live Mode, and redeploy. Keep payment capture on **automatic** (the default).

Without Razorpay keys, a local copy (`npm run dev`) runs a pretend checkout that takes no money and saves
nothing, and a deployed site shows **Order on WhatsApp** instead of Pay.

### Using the admin

- **Overview** (`/admin`): orders to pack, live, hidden and sold-out counts, a to-do list (orders to send,
  sample pieces, pieces without photos or description, hidden categories) and recent edits.
- **Orders:** tabs for To pack, On the way, Delivered, Cancelled & refunds, All paid and Unfinished (payment
  window opened but not paid; nothing to send). Search by order number, name, phone or city. Each order shows
  the pieces (sizes and quantities), the address with a copy button for the courier, the Razorpay payment,
  and buttons to mark it packed → shipped (with courier and tracking number) → delivered. Ready-made WhatsApp
  messages thank the customer or send tracking. Cancel, return, undo and "mark refunded" are under *More*.
  Refunds themselves are issued in the Razorpay dashboard.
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
| Checkout form, Razorpay window | `src/components/CheckoutForm.tsx`, `src/lib/payments.ts` |
| Order creation and payment check (server) | `src/lib/orders/actions.ts`, `src/lib/razorpay.ts` |
| Razorpay webhook | `src/app/api/razorpay/webhook/route.ts` |
| Orders admin | `src/app/admin/(panel)/orders/`, `src/lib/admin/orders.ts` |
| Real 404s for unknown URLs | `src/proxy.ts` (add new top-level pages to its list) |
| Catalogue loading (cached, refreshed on admin save) | `src/lib/catalog.ts` |
| Admin pages / save actions | `src/app/admin/`, `src/lib/admin/actions.ts` |
| Database schema and security rules | `supabase/migrations/0001_catalog.sql`, `0002_orders.sql`, `0003_analytics.sql` |
| Analytics (recording / reports) | `src/lib/analytics.ts`, `src/components/PageTracker.tsx`, `src/app/api/track/`, `src/app/admin/(panel)/analytics/` |
| Separate admin address | `src/proxy.ts` (`ADMIN_HOST`) |
| Fonts (headings: Anton, Paceon style) | `src/app/layout.tsx`, `src/app/globals.css` |
| Style guide (phase 1 check) | `/style-guide` |

## Not done yet (needs a backend or owner input)

- **Receipts:** Razorpay emails the customer a payment receipt; the shop's own order email is not sent
  automatically yet (the confirmation page offers WhatsApp and email buttons).
- **Customer login** (F14, P2) is not built. A customer's order history lives in their browser.
- **Cancelling** an order does not put size stock back automatically.
