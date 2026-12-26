# ALQEES — Women's Clothing Store

ALQEES is a women's clothing store for Pakistan, starting with a small,
carefully chosen Winter and Summer collection. Customers can order each
design unstitched, or stitched in S, M or L at one clear stitched price.
Payment is Cash on Delivery.

**Live website:** https://alqees.pages.dev/ (Cloudflare Pages)
- **Backup:** https://sajjad-abbasi.github.io/Alqees/ (GitHub Pages)

> The catalog is currently empty while the first real collection is
> prepared. The website shows a "First Collection Coming Soon" state
> until real products are added in `js/products.js`.

## Features

- Responsive storefront (phone, tablet, laptop, desktop) with a clean
  black-and-white design
- Shop with Winter / Summer collections, search, filters and sorting
- Product pages with photo gallery, zoom, size selection and instant
  price update (Unstitched vs S/M/L stitched price)
- Cart drawer, wishlist and Cash on Delivery checkout
- Short order IDs (for example `AQ-K7M3PX`) that are easy for customers
  to write and track
- Order tracking by order ID and phone number
- Order confirmation email via EmailJS (live, sent from the business
  email alqees.store@gmail.com; test email pending at launch test order)
- Customer accounts, dashboard and contact page
- Owner-only admin page for online orders and order status updates
- About, FAQ, Size Guide, Privacy, Shipping and Exchange policy pages
- Lightweight and fast: plain HTML/CSS/JavaScript, deferred scripts,
  lazy-loaded responsive WebP images, no heavy framework

## Technology

- HTML, CSS and vanilla JavaScript (no build step)
- Hosted free on GitHub Pages
- Firebase (free Spark plan): Authentication and Firestore database in
  the Doha region (`me-central1`) for orders, tracking, accounts and
  messages
- Firestore security rules protect customer data: full orders are
  readable only by the store owner, and the public tracking copy contains
  no name, phone number or address

## Project Structure

```text
index.html              Home page
404.html                Custom not-found page
firebase.js             Firebase configuration for this store
css/                    Stylesheets (alqees.css, Shop.css)
js/products.js          Product data and store settings (edit here)
js/alqees.js            Shared store logic, cart, order IDs
js/                     Page logic (Product, Checkout, Admin, ...)
pages/                  Shop, Product, Checkout, TrackOrder, Admin,
                        About, FAQ, SizeGuide, Privacy, ShippingPolicy,
                        Exchange, Contact, auth, dashboard, ...
assests/images/         Product and site images (folder name as-is)
docs/                   Setup and launch guides
```

## Adding Real Products

Product data lives in `js/products.js`. To add a product, copy an
existing product entry and change its code, name, category
(`winter` or `summer`), fabric, pieces, description, stock, price and
image file names. The `price` field is the Unstitched price; S, M and L
share one stitched price set by `ALQEES_SIZE_PRICE_ADD` in the same file.
Set `stock` to `0` to show a product as Sold Out. That catalog number
is only the fallback: live per-size stock lives in Firestore
(`inventory/{productId}`) and is managed in Admin under "Stock (Live
Inventory)" - click "Initialize Stock from Catalog" once, then set
real Unstitched/S/M/L numbers. Checkout subtracts stock automatically
per size when an order is placed, and cancelling an order in Admin
returns it.

For photos, export responsive WebP sizes (480px, 800px and 1200px wide)
instead of uploading camera-original files, so the site stays fast on
slow connections. See `docs/PERFORMANCE.md`.

Store settings such as delivery charge, delivery time, WhatsApp number
and policies are also configured in `js/products.js`. Empty values are
hidden or shown as "to be confirmed" until real values are set.

## Coming Soon Guard / Launch Switch

The store currently runs with `launchMode: "coming-soon"` in
`js/products.js`: Add to Cart / Buy Now show "Coming Soon", checkout is
closed, and the placeholder WhatsApp number is hidden. To open the
store at real launch, change that one line to `launchMode: "live"`
after real products, the real WhatsApp number, and delivery/exchange
settings are in place. Then replace files, commit and push as usual.

## Firebase Note

The Firebase web configuration in `firebase.js` is a public project
identifier, not a password. Real protection comes from Firebase
Authentication and the Firestore security rules (see
`docs/FIREBASE-RULES.txt` and `docs/FIREBASE-SETUP.md`). Only the store
owner account can read full online orders.

## Attribution

This project started from an open-source fashion store template
(Future_Fits) and was extensively rebuilt for ALQEES: new design,
collections, product data, checkout, order tracking, admin and security
rules. Credit to the original template author for the starting point.
ALQEES branding, content and business logic are original to this store.

## Tests

Run the zero-dependency checks before pushing:

```
node tests/run-tests.js
```

Covers size pricing, cart totals/quantity cap, coming-soon guard, order IDs,
phone hash, tracking privacy, internal links, Firestore rules file sanity,
sitemap and canonical tags.
