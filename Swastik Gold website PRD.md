# Swastik Gold: website PRD

Dec 16, 2026 · @sham

## 1. Product overview

Swastik Gold is an online store for imitation jewellery that should feel like an old family jeweller's shop: dark, warm, quiet and expensive. The site sells through big images and very little text. All photos are supplied by the customer, so every image starts as a placeholder.

| Item | Decision |
| --- | --- |
| Brand | Swastik Gold (wordmark only, no symbol) |
| Product | Imitation / gold-plated jewellery, sold online |
| Mood | Rustic, vintage, elite, minimal |
| Core idea | Full-screen product sections, then a newsletter-style catalogue |
| Devices | Mobile first, then tablet and desktop |
| Images | Customer-supplied; placeholders built in from day one |
| Currency | INR (₹), assumed; confirm |
| Launch categories | Bracelets, Chains, Earrings, Bangles (assumed; confirm) |

## 2. Goals, non-goals and success metrics

The site must make an imitation-jewellery brand look like a premium one, and make buying simple.

**Goals**

- Create a first impression strong enough that visitors stay past the loader.
- Let a visitor reach any category in one tap from the home page.
- Make browsing feel like reading a printed catalogue, not scrolling a marketplace.
- Keep the site easy to update: the owner swaps photos and prices without a developer.

**Non-goals for v1**

- No marketplace, multi-vendor or reseller features.
- No AI try-on, 3D or AR.
- No blog or loyalty programme.
- No multi-currency or multi-language.

**Success metrics** (starting targets, to be tuned after launch)

| Metric | Target |
| --- | --- |
| Loader to home page bounce rate | Under 25% |
| Home to category click-through | Over 40% |
| Mobile page load (LCP) | Under 2.5 s on 4G |
| Add-to-cart rate from product page | Over 8% |
| Checkout completion | Over 45% |

## 3. Users and key journeys

Most visitors will arrive from Instagram or WhatsApp on a phone, so the mobile journey decides whether the site works.

| Persona | Wants | Behaviour |
| --- | --- | --- |
| Style-led shopper (18–35) | Statement pieces that look real gold | Arrives from Instagram, browses images, buys fast |
| Gift buyer | A safe, good-looking present | Goes straight to a category, checks price and delivery |
| Occasion buyer | Sets for weddings and festivals | Compares several pieces, saves favourites |

**Key journeys**

1. Open link, see loader, land on the home page, tap a section's button, reach the category page.
2. On a category page, scroll the catalogue, open a product, add to cart.
3. Open cart, enter address, pay by UPI or card, see confirmation.
4. Save pieces to the wishlist and return later.

## 4. Design direction

The look is an antique jeweller's ledger crossed with a vintage printed magazine: aged paper, dark wood, brass, ink. Nothing glossy, nothing neon, no heavy gradients.

**Colour**

| Role | Name | Hex |
| --- | --- | --- |
| Page background | Aged parchment | #EFE6D2 |
| Dark sections, loader | Deep umber | #1C140D |
| Primary text | Ink brown | #2B1E14 |
| Accent, lines, buttons | Antique gold | #A67C2E |
| Rare highlight | Oxblood | #5B1F1A |

**Typography**

- Brand and big headings: a high-contrast italic serif (Playfair Display Italic or Bodoni Moda Italic).
- Body and catalogue text: Cormorant Garamond or EB Garamond.
- Menu and small labels: the same serif in small caps with wide letter spacing. No sans-serif except tiny UI text such as form hints.

**Texture and detail**

- Subtle paper grain over parchment sections (about 4% opacity noise).
- Thin double rules and small ornamental dividers, like a printed page.
- Photos get a soft sepia-warm grade and a faint vignette, applied with CSS so the customer's originals stay untouched.
- Square corners everywhere. Buttons are outlined in gold and fill on hover.

**Motion**

- Slow and soft: 600–900 ms ease-out, fade and small upward drift.
- No bouncing, spinning or flashy effects.
- Respect the reduced-motion setting by switching animation to simple fades.

## 5. Site map and navigation

The structure is shallow: home, four category pages, product pages, and the shopping pages.

- Home
  - Loader
  - Four full-screen product sections
  - Simple product list
- Category pages (one per category: Bracelets, Chains, Earrings, Bangles)
  - Top banner
  - Newsletter-style catalogue
- Product page
- Wishlist
- Cart (drawer)
- Checkout
- Order confirmation
- Account (login, orders)
- Info pages: About, Care guide, Shipping and returns, Contact

**Top menu bar**

- Left: Swastik Gold wordmark in small italic.
- Centre: Bracelets · Chains · Earrings · Bangles, in small caps.
- Right: search, wishlist, cart with count, account.
- Over a full-screen photo it is transparent with light text; after scrolling it becomes a thin parchment bar with a gold bottom rule.
- Mobile: wordmark and cart visible, the rest in a full-screen menu that opens with a slow fade.

## 6. Loading screen

The first thing a visitor sees is the brand name, tall and stretched, on a dark screen with nothing else.

| Aspect | Spec |
| --- | --- |
| Background | Solid deep umber #1C140D, optional faint grain |
| Text | "Swastik Gold" in italic high-contrast serif, antique gold |
| Stretch | Letters stretched vertically (CSS scaleY about 2.2, or a condensed italic font) so the name looks tall and narrow |
| Size | Fills about 60% of screen height on mobile; one line on desktop, two lines (Swastik / Gold) on mobile |
| Animation | Letters fade in one by one, left to right, over about 1.2 s |
| Exit | After the page is ready, the text lifts slightly and fades, and the screen splits open upwards to reveal the home page |
| Duration | 2–3 s total; ends as soon as the page is ready, never waits longer than needed |
| Frequency | Once per session; skipped on later page views |
| Skip | Tap anywhere to skip |
| Fallback | With reduced motion or no JavaScript, show the home page directly |

**Acceptance:** the loader appears within 200 ms, never causes layout shift, and does not delay the home page's first image.

## 7. Home page

After the loader, the home page is four full-screen product sections followed by a simple product list. Each section is one category, one big photo and one button.

**Full-screen product sections (x4)**

| Aspect | Spec |
| --- | --- |
| Height | 100% of the viewport (100svh), one section per screen, with gentle scroll snapping |
| Background | One large product photo (placeholder at first), warm-graded, with a dark gradient at the bottom for legibility |
| Centre | Category name in italic serif (for example "Bracelets") and, below it, one outlined gold button "Explore" |
| Button action | Opens that category's page |
| Extras | Small section counter (01 / 04) at the left edge, thin gold rule above the name |
| Motion | Photo zooms very slowly (scale 1.00 to 1.06 over 8 s); name and button fade up when the section enters |
| Order | Bracelets, Chains, Earrings, Bangles (confirm) |

**Simple product list (after section 4)**

- Heading "The Collection" with a thin double rule.
- A plain grid of 8 products: 4 across on desktop, 2 across on mobile.
- Each card: photo on parchment, product name, price. No badges, ratings or sale stickers.
- Hover (desktop) swaps to a second photo and shows a small "Add to wishlist" text link.
- A final link "View all pieces" leading to a full list page.

**Footer:** brand wordmark, short line about the brand, links (About, Care guide, Shipping and returns, Contact), Instagram and WhatsApp, and a line stating that all pieces are imitation jewellery.

## 8. Category page

Every category page (Bracelets, Chains, Earrings, Bangles) uses one template: a banner photo on top, then the products laid out like a newsletter or old magazine, with drop caps.

**Top banner**

- Full-width photo, about 70% of screen height, with a dark gradient and the menu bar over it.
- Category name in large italic serif, one short line beneath it, and a small "scroll" cue.
- Banner photo is a placeholder until the customer supplies one.

**Newsletter-style catalogue**

Products are shown as numbered entries, not as a shop grid. Think of a printed catalogue page.

| Element | Spec |
| --- | --- |
| Intro | A short opening paragraph with a large drop cap in antique gold, set between thin double rules |
| Entry | Photo plus text block: number (No. 01), product name in italic, a two-line description whose first letter is a drop cap, price, "View piece" link |
| Layout, desktop | Two columns with a thin vertical rule between them; photos alternate left and right, and some entries span both columns as a feature |
| Layout, mobile | One column; photo above text; rules between entries |
| Photo style | Placeholder with warm grade, thin gold frame, small caption line below ("Plate 01") |
| Dividers | Small ornament between every few entries |
| Footer of page | "More from the collection" with links to the other three categories |

**Behaviour**

- Minimal filter row at the top of the catalogue: Sort (newest, price) and Price range. No sidebar.
- Entries fade in on scroll; images lazy-load.
- Every entry links to its product page.
- A category with no products shows a quiet "Coming soon" note, not an empty grid.

## 9. Product page, cart, checkout, wishlist and account

**Product page**

- Left: large photo with thumbnails and tap-to-zoom. Right: name, price, short story paragraph with a drop cap, details, add to cart.
- Details list: material and plating, size or length, weight, care note, and a clear line "Imitation jewellery".
- Variants only where needed (for example bangle size 2.4 / 2.6 / 2.8).
- Below: "You may also like" with four pieces from the same category.
- Sticky add-to-cart bar on mobile.

**Cart**

- Slide-in drawer from the right, parchment background.
- Lines show photo, name, size, quantity, price; subtotal; delivery note; "Checkout" button.

**Checkout**

- One page: contact, address, delivery, payment.
- Payment options: UPI, cards, net banking, cash on delivery (optional, confirm).
- Guest checkout allowed; account creation optional after purchase.
- Confirmation page with order number and an email or WhatsApp receipt.

**Wishlist and account**

- Heart link on cards and product pages; wishlist saved in the browser for guests and in the account for logged-in users.
- Login by phone OTP or email; account shows orders and saved addresses.

## 10. Placeholder image system

The customer provides every photo later, so the build must work fully with placeholders and switch to real photos by changing one data file or one upload, with no layout changes.

**Placeholder look**

- Flat warm tone (#D9CBAE) with a thin gold border and a small centred label such as "Banner · 16:9" or "Product · 4:5".
- Same size and aspect ratio as the final image, so nothing shifts when real photos arrive.

**Image slots**

| Slot | Where | Ratio | Minimum size |
| --- | --- | --- | --- |
| Home section photo (x4) | Home, full screen | 9:16 mobile, 16:9 desktop (two crops) | 1080 x 1920 and 2400 x 1350 |
| Category banner (x4) | Category page top | 16:9 | 2400 x 1350 |
| Product main photo | Cards, catalogue, product page | 4:5 | 1200 x 1500 |
| Product extra photos | Product page, hover swap | 4:5 | 1200 x 1500 |
| Feature photo | Catalogue entries spanning both columns | 3:2 | 1800 x 1200 |

**Rules**

- Every image has alt text, editable in the data file.
- The site serves resized WebP or AVIF versions automatically; the owner uploads one original.
- A missing photo always falls back to its placeholder, never a broken icon.
- Photo guidance for the customer: same lighting, same background tone and a consistent crop across all products, because consistency is what makes the site look elite.

## 11. Content and data model

Content lives in data, not in page code, so the owner can add products without touching the design. v1 starts with a JSON file; a store backend replaces it later.

| Entity | Fields |
| --- | --- |
| Category | id, name, slug, banner image, one-line intro, home-section image, order |
| Product | id, name, slug, category, price (₹), short story, details, material, sizes or variants, images (list), in stock, featured, created date |
| Variant | product id, label (for example size), stock count |
| Cart item | product id, variant, quantity |
| Order | id, items, address, contact, payment status, delivery status, total, date |
| Customer | id, phone or email, saved addresses, wishlist |

**Starter content for placeholders:** 4 categories, 8 products per category (32 in total), each with a made-up name, price and two-line description, clearly marked as sample so none of it ships by accident.

## 12. Functional requirements

Priority: P0 must ship in v1, P1 should ship in v1, P2 can follow.

| ID | Requirement | Priority |
| --- | --- | --- |
| F1 | Loader with stretched italic brand name, once per session, skippable | P0 |
| F2 | Home page with four full-screen sections, each with a centre button to its category | P0 |
| F3 | Sticky top menu with the four categories, cart and wishlist | P0 |
| F4 | Simple product list on the home page after the four sections | P0 |
| F5 | Category page template: banner then newsletter-style drop-cap catalogue | P0 |
| F6 | Placeholder image component with fixed aspect ratios and automatic fallback | P0 |
| F7 | Product page with gallery, details, variants and add to cart | P0 |
| F8 | Cart drawer with quantity edit and subtotal | P0 |
| F9 | Checkout with address and online payment | P0 |
| F10 | Order confirmation and receipt by email or WhatsApp | P1 |
| F11 | Wishlist (browser-stored for guests) | P1 |
| F12 | Sort and price filter on category pages | P1 |
| F13 | Search by product name | P1 |
| F14 | Account with login and order history | P2 |
| F15 | Simple admin to add products, prices and photos | P1 |
| F16 | Info pages: About, Care guide, Shipping and returns, Contact | P1 |
| F17 | WhatsApp order button as an alternative to checkout | P2 |

## 13. Non-functional requirements

| Area | Requirement |
| --- | --- |
| Performance | LCP under 2.5 s on mid-range phones over 4G; total home page weight under 1.5 MB before lazy-loaded images; fonts limited to two families, preloaded |
| Responsive | Designed at 390 px first, then 768 px and 1440 px; full-screen sections use 100svh so mobile browser bars do not cut them |
| Accessibility | WCAG AA contrast (gold text only on dark backgrounds), keyboard-reachable menu and buttons, visible focus ring, alt text on all images, reduced-motion support |
| SEO | Server-rendered pages, one H1 per page, clean URLs (/bracelets, /bracelets/product-name), product structured data, Open Graph images for sharing |
| Security | HTTPS only, payments through a hosted gateway so card data never touches the site, input validation on forms, rate-limited login |
| Privacy | Cookie notice only if analytics are used; a short privacy policy page |
| Reliability | Checkout never loses the cart on refresh; stock checked again at payment |
| Browser support | Last two versions of Chrome, Safari, Edge, Firefox; iOS Safari 15+ |

## 14. Tech stack and architecture

The stack favours fast mobile pages and an easy way to run the store without writing code.

| Layer | Choice | Why |
| --- | --- | --- |
| Front end | Next.js with TypeScript | Server rendering for SEO and speed |
| Styling | Tailwind CSS with design tokens for the palette and fonts | Consistent look, fast iteration |
| Animation | Framer Motion for the loader and fades; CSS for the slow image zoom | Smooth, controllable motion |
| Fonts | Google Fonts, self-hosted | Speed and privacy |
| Images | Next.js image optimisation, WebP/AVIF | Small files from large originals |
| Products and orders | JSON file for v1; Shopify headless or Medusa later | Lets the owner manage stock without code |
| Payments | Razorpay (UPI, cards, net banking) | Common in India |
| Hosting | Vercel | Simple deploys and global CDN |
| Analytics | Plausible or Google Analytics | Basic traffic and funnel numbers |

**Component list:** Loader, TopMenu, FullScreenSection, ProductCard, ProductList, CategoryBanner, NewsletterEntry, DropCap, PlaceholderImage, ProductGallery, CartDrawer, CheckoutForm, Footer.

## 15. Phases, milestones and acceptance

| Phase | Scope | Done when |
| --- | --- | --- |
| 1. Foundation | Design tokens, fonts, PlaceholderImage, TopMenu, Footer | Style guide page shows colours, type and placeholders correctly |
| 2. Home | Loader, four full-screen sections, simple product list | A visitor can load, scroll all four sections and tap any button to its category |
| 3. Category template | Banner and newsletter catalogue with drop caps, sort and price filter | All four categories render from data on mobile and desktop |
| 4. Shopping | Product page, cart drawer, wishlist, search | A visitor can add products and see the right totals |
| 5. Checkout | Address, payment gateway, confirmation | A test order completes end to end |
| 6. Content and launch | Real photos, real prices, info pages, SEO, performance pass | Lighthouse 90+ on mobile, owner signs off on photos and copy |

**Global acceptance checks**

- Every screen matches the rustic, vintage look in section 4 with no marketplace-style clutter.
- No layout shift when placeholders are replaced by real photos.
- Everything works at 390 px width.

## 16. Risks, open questions and build prompt

**Risks**

| Risk | Effect | Mitigation |
| --- | --- | --- |
| Customer photos vary in lighting and background | Site looks uneven, not elite | Photo guide in section 10; consistent CSS grade |
| Stretched italic loader looks odd on small screens | Weak first impression | Test on 360 px width; two-line version on mobile |
| Full-screen sections cut off by mobile browser bars | Buttons hidden | Use 100svh and test on iOS Safari |
| Heavy images slow the page | Visitors leave | Automatic resizing, lazy loading, size budget |
| Brand name contains "Gold" | Buyers may assume real gold | "Imitation jewellery" shown on product pages and footer |

**Open questions**

- [ ] Final four categories and their order on the home page?
- [ ] Selling in INR only, and which payment methods (cash on delivery?)
- [ ] Does the owner want a simple admin panel at launch or edit a data file?
- [ ] Is there an existing logo or only the text name?
- [ ] Who supplies the photos, and by when?

**Ready-to-paste build prompt** (give this to the AI builder together with this PRD)

```text
Build the Swastik Gold imitation-jewellery e-commerce website exactly as
specified in the attached PRD. Mobile first, Next.js + TypeScript +
Tailwind + Framer Motion.

Look: rustic, vintage, elite, minimal. Parchment #EFE6D2, deep umber
#1C140D, antique gold #A67C2E. Italic high-contrast serif for headings,
Cormorant Garamond for body. Paper grain, thin double rules, square
corners, slow soft motion. Nothing glossy or marketplace-like.

Build in this order and show me each step before moving on:
1. Design tokens, fonts and a PlaceholderImage component.
2. Loader: dark screen, brand name tall and stretched in italic, letters
   fade in one by one, then the screen lifts open. Once per session.
3. Home: four 100svh product sections (Bracelets, Chains, Earrings,
   Bangles) with a centre "Explore" button each, then a simple 4x2
   product list.
4. Category template: banner photo on top, then a newsletter-style
   catalogue with numbered entries, drop caps and alternating photos.
5. Product page, cart drawer, wishlist, checkout (mock payment).

Use placeholders for every photo with the fixed aspect ratios in the PRD.
Use 8 sample products per category stored in one JSON file.
Show "Imitation jewellery" on product pages and the footer.
```
