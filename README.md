# Your Project's Title...
Your project's description...

## Environments
- Preview: https://main--eds-batch2-ankita-jindal--ankita-jindal-adb09.aem.page/
- Live: https://main--eds-batch2-ankita-jindal--ankita-jindal-adb09.aem.live/

## Documentation

Before using the aem-boilerplate, we recommend you to go through the documentation on https://www.aem.live/docs/ and more specifically:
1. [Developer Tutorial](https://www.aem.live/developer/tutorial)
2. [The Anatomy of a Project](https://www.aem.live/developer/anatomy-of-a-project)
3. [Web Performance](https://www.aem.live/developer/keeping-it-100)
4. [Markup, Sections, Blocks, and Auto Blocking](https://www.aem.live/developer/markup-sections-blocks)

## Installation

```sh
npm i
```

## Linting

```sh
npm run lint
```

## Local development

Internal storefront links and data endpoints resolve dynamically for both
repository-root pages (for example `/products`) and legacy `//*`
paths, so the same scripts work in DA.live root and older local routes.

### Performance auditing

Use Lighthouse **Navigation** mode with the Performance category enabled.
Snapshot mode reports audit counts, not a page-load performance score.
For production-like local measurements, start a separate preview without the
development-only live-reload script:

```sh
npx -y @adobe/aem-cli up --port=3001 --no-livereload --no-open --stop-other=false
```

Audit `http://localhost:3001//` with the default mobile settings and the
desktop preset. This avoids stopping the usual development server on port 3000.
Alternatively, stop that server yourself and restart it with `--no-livereload`
to audit port 3000. Do not compare scores from different throttling settings.

The active banner gets high fetch priority before eager loading;
inactive banners use low priority. No image filename is hardcoded.
These changes preserve the storefront design.
Non-critical section loading is scheduled during browser idle time, and
consent checks are deferred, to reduce main-thread blocking without
changing storefront behavior.
The base stylesheet is requested through a preload hint, and the likely
hero LCP image is preloaded from authored markup before block decoration.
Lighthouse scores can still vary with network latency and other local workloads.

Carousel AEM media pictures use 480–1600px responsive candidates sized to the
storefront gutters; external images and distinct art-directed sources are kept
unchanged. Inactive image URLs are deferred before the first banner becomes
eager, because native lazy loading can fetch horizontally adjacent slides.
Activating a slide restores its image immediately and warms the next banner
at low priority after the active image loads. Autoplay, swipe and arrow controls
remain available, and slide positions use the current width after resizing.

An authored `footer` block on a page renders its own cells in the site's footer,
preserving contact links and legal text without loading another footer fragment.
It is moved out of the main content so the page has only one site footer.
Without a page-authored block, the shared footer loads `/footer` by default.
Existing page-authored `essence-footer` blocks are normalized to `footer` for compatibility.
A page's `footer` metadata can override this path. Author the shared footer page as
ordinary content (or a populated `footer` block). Do not put an empty `footer` block in that
fragment: it would request the same fragment recursively. Preview the footer
page in DA.live for local development and publish it for the live site.
The footer groups plain authored paragraphs into brand, `Contact Us`, and
`Copyright` sections without adding content or inventing links. Keep these
section labels to use the two-column layout; optional paragraphs can be omitted.
Contact details use a compact bordered panel with touch-friendly links; a contact-only
footer centers that panel above the legal row. Styling adds no assets or animations.
On wide screens the contact heading and details share a compact row; smaller
screens retain the stacked layout and 44px contact-link tap targets.
The legal row and footer columns stack on phones. Empty authored main sections
are hidden, and the last content section has no bottom margin before the footer.

Storefront layouts use mobile styles below 600px, tablet styles from 600px,
and desktop styles from 900px, with fluid grids between breakpoints. Small-screen
headings and gutters are reduced, cards can shrink to the available width, and
sticky cart/checkout summaries stay below the fixed navigation.

Product images and card content link to
`//product-details?collection=women&slug=rose-aurelia`. A slug is only unique
within a collection (`/products/women/rose-aurelia` and `/products/unisex/rose-aurelia`
both exist), so the details block passes both values to `findProductBySlug()` in
`scripts/query.js`, which uses `Array.find` on the indexed products. The page
supports direct visits and refresh; missing or unknown products show a
product-not-found message. Cards have a `Shop now`
link that opens the selected product's details. Add-to-cart remains on the
details page.

The details page uses `Home icon > Perfumes > Product name` breadcrumbs above
the product layout. Home opens `//` and Perfumes opens the listing.
The styled `Back to products` link returns to the referring listing, preserving
its filters, when the referrer is a same-origin listing URL. Direct visits and
visits from other pages return to `//products`, rather than leaving
the site via browser history. Navigation remains available for missing products
and catalog errors.

The details page quantity selector starts at one and cannot go below one.
Changing it does not modify the cart until `Add to cart` is clicked. Adding
uses the selected quantity (then resets it to one), combines units for an
existing product, and updates the header badge to the total units across all
cart products. The cart persists in local storage.
The product cards and product details page include a wishlist heart action.
Wishlist data persists in local storage per user profile (falling back to a
guest wishlist before checkout) and appears in My Account under `Your wishlist`.
Completing checkout moves any guest wishlist items to the saved user profile.

Author the DA.live page at `//product-details` with a `Product Details`
block. For existing pages authored with a `Products` block, auto-blocking converts
that block to `Product Details` on the `product-details` route before block loading.
The catalog remains unchanged on index pages. The details route renders only the
product identified by `collection` and `slug`, never the complete catalog.

Products come only from the Index Admin index served at `/query-index.json`
(no spreadsheet or `products.json`). The index includes `/products/**` and exposes
`title`, `description`, `image`, `keywords`, `product-id`, `category`,
`product-price`, `product-size`, `care-instructions`, `shipping-returns` and
`best-selling`. `scripts/query.js` pages through the index once per page load and
maps each `/products/{collection}/{slug}` row to a product. Add or change fields
in Index Admin, then re-publish the product pages to reindex them.

Category filters contain only unique, nonblank `category` values from the index.
On the home page, `Women` is selected by default. The home page shows only four
cards for the selected filter, and `View all products` links to the full listing.
`Bestsellers` still shows products whose `best-selling` metadata is `Yes`; it is
not a `category` value.

Each category initially shows at most four cards. When more are available,
`View all` links to `//products?category=...`, which uses the same
`Products` block to display all matching cards without a preview limit.
The selected category survives refresh. Visiting the listing without a category
shows all perfumes. Bestsellers retains its eight top-rated products.

On the listing, `All perfumes` renders 12 cards initially and appends up to 12
more when the load-more control approaches the viewport. The control also works
by click or keyboard, including in browsers without `IntersectionObserver`.
Loading stops at the end of the catalog; the progress message below the cards
shows how many cards are displayed out of the catalog total. Switching filters resets
batch loading. Categories and collections still render all their matching cards,
and the homepage still uses four-card previews. Card images use native lazy loading.
The listing has a breadcrumb above the banner: an accessible Home icon linking
to `//`, a chevron, and the current filter label. The icon uses a discreet,
borderless style with a 44px hit target. The banner contains only the title and
tagline, without a count badge.

The Collections navigation maps `New Arrivals` to
`//products?collection=New%20Arrival` and `Seasonal Edition`
(or `Seasonal Edits`) to
`//products?collection=Seasonal%20Edition`.
The index has no `Collection` field, so `collection` now matches the product's
path folder (`women`, `men` or `unisex`, case-insensitive) and other values show
no products. The listing preserves the collection on refresh. Selecting a
category, gender, Bestsellers, or All perfumes clears the collection selection.

The search button beside the cart opens a keyboard-accessible search dialog.
Submit a perfume name or fragrance family to open
`//products?q=...`. Search matches all entered words, ignoring case
and extra spaces, across name, category, gender and keywords. It uses the existing catalog request, without fetching catalog
data from the header. Searches survive refresh and can be refined with the
existing filters; All perfumes clears those filters but retains the search.
Search results use the existing 12-card pagination, and unmatched searches
display a no-results message. Escape or the close button dismisses the dialog.

The details page displays the product's size, its comma-separated `keywords` as
badges, and `description`. Purchase controls appear before longer descriptions.
Product specifications show product ID, category, gender and size, followed by
`care-instructions` and `shipping-returns` sections. Missing or blank fields are
omitted. Author the product page's `image` metadata to display a photo; the
details page shows "Image unavailable" when it is absent. Populate these fields
with verified product information; nothing is generated automatically.

Author each product page under `/products/{collection}/{slug}` in DA.live with
the metadata above, publish it, and the index picks it up.

1. Create a new repository based on the `aem-boilerplate` template
1. Add the [AEM Code Sync GitHub App](https://github.com/apps/aem-code-sync) to the repository
1. Install the [AEM CLI](https://github.com/adobe/helix-cli): `npm install -g @adobe/aem-cli`
1. Start AEM Proxy: `aem up` (opens your browser at `http://localhost:3000`)
1. Open the `eds-batch2-ankita-jindal` directory in your favorite IDE and start coding :)
