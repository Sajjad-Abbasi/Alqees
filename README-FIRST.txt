ALQEES Complete Store Package
=============================

All website text is in English. The store is designed for a small starting
catalog of about 8-12 products and still looks complete with fewer.

WHAT IS INCLUDED
- Home: hero slider, collections, starting collection, trust section
- Shop: category / price / rating filters, sorting, search
- Product page: photo gallery with thumbnails and zoom, sizes
  (Unstitched / S / M / L), quantity, Add to Cart, Buy Now,
  description / shipping / exchange sections, related products,
  sticky mobile Add to Cart bar
- Cart drawer with size variants, quantity + / -, remove, subtotal
- Checkout: Cash on Delivery form with validation, order ID,
  success page, order tracking by order ID + mobile number
- My Account dashboard: profile, orders, wishlist, cart
- Contact page, Sign In and Sign Up pages (passwords are never saved)
- Admin page: local orders, status change, export orders as JSON
  (not secure online admin - see docs/FIREBASE-SETUP.md)
- SEO titles/descriptions, favicon, robots.txt, sitemap.xml, 404.html
- firebase.js is now an empty template for the owner's OWN project.
  Nothing is sent to the old template author's Firebase project.
  Orders currently save in the customer's browser only.
- The catalog is empty (no sample products) until real products are
  added. Edit js/products.js to add them. See docs/CONTENT-CHECKLIST.md.

HOW TO INSTALL
1. Extract the zip file.
2. Copy everything inside the extracted folder.
3. Paste into your project folder: E:\ALQees\Alqees\
4. When Windows asks, choose "Replace the files in the destination".
   Keep the existing assests folder (exact spelling) - product photos
   already in your repo are reused, so they are not in this zip.
5. In VS Code, use Save All if any file is open.
6. Right-click index.html and choose Open with Live Server.
7. In the browser, press Ctrl+Shift+R for a hard refresh.
8. Test using the checklist below, on desktop and on your phone
   (Chrome DevTools device toolbar, or the live link after pushing).
9. If everything looks correct, run in the VS Code terminal:
   git add .
   git commit -m "Alqees complete women store"
   git push
10. Wait 1-2 minutes, then open https://alqees.pages.dev/ (Cloudflare) or https://sajjad-abbasi.github.io/Alqees/ (GitHub Pages backup). See docs/CLOUDFLARE-SETUP.md.
    on your phone and test again.

TEST CHECKLIST
[ ] Home looks full and premium; hero slides change; arrows and dots work
[ ] Phone: hamburger menu opens; search finds a product
[ ] Product card photo/title opens the product page
[ ] Product page: thumbnails, zoom, size, quantity all work
[ ] Add to Cart with two different sizes = two separate cart lines
[ ] Cart drawer quantity + / - and remove work; subtotal updates
[ ] Buy Now goes to checkout with the selected size
[ ] Checkout rejects an empty name, short phone and short address
[ ] Placing an order shows a success page with an order ID
[ ] Track Order finds the order with the same ID + mobile number,
    and rejects a wrong number
[ ] Dashboard shows profile, orders, wishlist and cart
[ ] Admin page shows the test order; status can be changed;
    Export Orders downloads a JSON file
[ ] Shop filters and sorting work; empty categories look graceful
[ ] No horizontal scrolling on phone, tablet or laptop
[ ] Old checkout links (CheckPage / Shipping / Payment / Invoice)
    redirect to the new checkout

LATER, TOGETHER (not needed to test now)
- Real products and photos, one at a time (docs/CONTENT-CHECKLIST.md)
- Public WhatsApp number, delivery charge/time (exchange policy is set: no returns/refunds, damaged-only exchange within 7 days, same dress)
- Real products/settings are still to be added later (see above)
- Domain alqees.pk decision and payment, only after the free site works
- Applying these files and pushing to GitHub

Old unused CSS/JS files from the template may remain in your repo.
They are harmless. They can be cleaned up later after the new site
is confirmed working.

PERFORMANCE
- This package is optimized for fast opening and low RAM use.
- Product images use small 480px WebP files; hero/product pages use 800px WebP files.
- Read docs/PERFORMANCE.md before adding real product photos.

THEME
- Black and white theme only, with grey shades for borders and secondary text.
- Solid colors only, with no blur effects, so the site stays fast and uses little RAM.

COLLECTIONS
- For now ALQEES shows Winter and Summer collections, plus New In and Shop All.
- Size pricing: Unstitched is the base price; S/M/L all add the same stitching charge (same stitched price) and the price changes instantly before Add to Cart. Edit charges in js/products.js.
- Read docs/COLLECTIONS.md before adding new collections.

FIREBASE
- The owner's own Firebase project (alqees-store, free Spark plan) is connected.
- Firestore location is Doha, Qatar (me-central1), not India. An earlier Mumbai test project is unused and may be deleted by the owner later; it is not required.
- Checkout orders, order tracking, contact messages, customer accounts and
  owner-only Admin online orders use Firebase, with local fallback if offline.
- The Firebase SDK loads only on pages that need it, so Home/Shop stay fast.
- Read docs/FIREBASE-SETUP.md for rules and the pre-launch test checklist.
