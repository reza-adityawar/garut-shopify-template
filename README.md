# garut-shopify

A minimalist, image-led **Shopify Online Store 2.0** theme designed around an editorial paper-boutique aesthetic: achromatic chrome (`#ffffff`, `#f2f2f2`, `#e3e3e3`, `#171717`), flat surfaces with zero box-shadows, compact editorial typography, and restrained chromatic punctuation (`#f4debb` Buttercream & `#f9cb86` Amber Tag) so your product photography carries every color moment.

> **Free to use & share** — built for Shopify merchants, designers, and developers.

---

## Key Features

- **Shopify Online Store 2.0 Architecture** — Modular JSON templates (`index`, `collection`, `list-collections`, `product`, `cart`, `search`, `page`, `404`) and fully customizable Liquid sections with `{% schema %}` settings.
- **Sticky Announcement Bar** — Single-line horizontally scrollable bar at the top with customizable messages and links.
- **Slide-Down Mega Menu & Predictive Search Drawer** — Clean top bar (`Shop` + `Search` left, centered wordmark `garut`, Wishlist / Account / Bag right) with live Shopify `/search/suggest.json` product previews.
- **AJAX Slide-Over Cart Drawer** — Live `/cart/add.js` & `/cart/change.js` integration, free-shipping progress bar, and configurable quantity-deal tiers (`3 items = 5% off`, `5 items = 10% off`, `10+ items = 15% off`).
- **Wishlist Persistence** — Stroke-only heart toggle on every product card synced across sessions via `localStorage`.
- **Editorial Showcase & Statement Sections** — Full-bleed hero banner, overlapping category editorial cards, inline newsletter card, and manifesto statement with animated inline geometric shapes (`circle`, `cloud`, `flower`).
- **Social Proof & Video Story Carousels** — Horizontal `scroll-snap` rails with prev/next controls, inner multi-slide dots, and synchronized video loop durations (`data-loop-duration`).
- **3-Column Product Comparison Grid** — Built-in comparison cards with specs, hover image swap, and one-click `Add`.
- **Floating `WANT 15% OFF?` Pill Chip & Modal** — Persistent bottom-right pill chip opening a buttercream newsletter signup & copyable discount-code modal.
- **Accessible & Motion-Safe** — Keyboard focus styles, `aria-*` attributes, skip-to-content link, and full `@media (prefers-reduced-motion: reduce)` support.

---

## Design System Tokens

| Token | Value | Role |
|---|---|---|
| `--color-ink` | `#171717` | Primary text, primary CTA, active focus |
| `--color-paper-white` | `#ffffff` | Page canvas, product card surface |
| `--color-bone` | `#f2f2f2` | Secondary surfaces, dividers |
| `--color-ash` | `#e3e3e3` | Hairline borders, outlined buttons, input borders |
| `--color-graphite` | `#a1a1a1` | Compare-at strikethrough prices |
| `--color-iron` | `#858585` | Helper copy, captions, placeholders |
| `--color-buttercream` | `#f4debb` | Newsletter & accent card surface |
| `--color-amber-tag` | `#f9cb86` | Discount badges & floating promo chip |

- **Container max-width:** `1280px`
- **Radii:** `4px` (nav & inputs), `12px` (cards, buttons & images), `16px` (accent panels), `9999px` (pill badges)
- **Elevation:** Flat (`box-shadow: none`), separated strictly by surface contrast and `1px` hairline borders.

---

## Included Templates & Sections

### Templates (`templates/`)
- `index.json` — Homepage editorial layout
- `collection.json` — Filterable & sortable 4-column collection grid
- `list-collections.json` — All collections directory (`/collections`)
- `product.json` — Product detail page with gallery, variant selector, quantity tiers & specs card
- `cart.json` — Full cart page
- `search.json` — Product search results
- `page.json` — Standard CMS page
- `404.json` — Minimal 404 page

### Sections (`sections/`)
- `announcement-bar.liquid`
- `header.liquid` (`header-group.json`)
- `editorial-showcase.liquid`
- `editorial-statement.liquid`
- `social-proof-carousel.liquid`
- `notebook-comparison.liquid`
- `featured-collection.liquid`
- `newsletter-banner.liquid`
- `footer.liquid` (`footer-group.json`)
- `main-collection.liquid`, `main-list-collections.liquid`, `main-product.liquid`, `main-cart.liquid`, `main-search.liquid`, `main-page.liquid`, `main-404.liquid`

---

## Installation

### Option 1: Upload ZIP in Shopify Admin (No CLI required)
1. Download or create a `.zip` containing **only** the Shopify theme directories (`assets/`, `config/`, `layout/`, `locales/`, `sections/`, `snippets/`, `templates/`) at the archive root.
2. In your **Shopify Admin**, go to **Online Store → Themes**.
3. Click **Add theme → Upload zip file** and select the `.zip` file.
4. Click **Customize** to link your collections and products, then click **Publish**.

### Option 2: Push via Shopify CLI
```bash
shopify theme push --store=your-store.myshopify.com --path=.
```

To push directly to your live theme:
```bash
shopify theme push --store=your-store.myshopify.com --path=. --live
```

### Option 3: Connect via GitHub (Shopify GitHub Integration)
1. Push this repository to your GitHub account.
2. In **Shopify Admin → Online Store → Themes**, click **Add theme → Connect from GitHub**.
3. Select this repository and branch (`main`).

---

## Customization Guide

Open **Shopify Admin → Online Store → Themes → Customize**:
- **Theme Settings → Colors:** Adjust chrome and accent tokens.
- **Theme Settings → Typography:** Pick a geometric sans font (defaults to `Plus Jakarta Sans` with `Circular` font-family hook if you upload licensed `Circular` WOFF2 files to `assets/`).
- **Theme Settings → Cart & Quantity Deals:** Set your free shipping threshold and toggle quantity discount tiers.
- **Theme Settings → Floating Discount Chip:** Customize the `Want 15% off?` chip copy and welcome discount code (`MISHMASH15` by default).
- **Header & Footer:** Assign your Shopify Navigation menus (`Shop by`, `Products`, and the 4 footer columns) or use the built-in default links.
- **Homepage Sections:** Replace fallback images/videos in **Editorial Showcase**, **Notebook Comparison**, **Featured Collection** (assign a real Shopify Collection), and **Social Proof Carousel** (`image_picker`, `video_asset`, or external MP4 `video_url`).

---

## Theme Validation

Checked with Shopify CLI (`shopify theme check`):
- **34 files inspected with no offenses found.**

---

## License

Free to use, modify, and distribute for personal and commercial Shopify stores.
*(If you replace the bundled demo media in `assets/`, remember to remove unused assets to keep your theme bundle lightweight.)*
