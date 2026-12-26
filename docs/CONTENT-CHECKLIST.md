# ALQEES Real Content Checklist

The store is built for a small starting catalog: about 8–12 products looks
full and premium, and it still works gracefully with only 4–8. Do not add
many fake products to look big.

Everything below is a later step to do together. Nothing here blocks using
or testing the website now.

## Products (add one at a time in `js/products.js`)

For each real product, prepare:
- [ ] Photos: front, back, dupatta and trouser (clear, bright, same style)
- [ ] Product code and name, for example `AQ-09 | 3 PC Lawn`
- [ ] Collection: winter or summer
- [ ] Fabric and pieces (shirt / dupatta / trouser details)
- [ ] Sizes available: Unstitched, S, M, L
- [ ] Price and old price (only if there is a real sale)
- [ ] Stock quantity
- [ ] Short, honest description

Then add one real product object in `js/products.js` following the
commented example there. The catalog is empty until then. Ratings must
also be removed or replaced; never publish invented reviews.

## Business details (fill in `ALQEES_CONFIG` in `js/products.js`)

- [ ] Public WhatsApp number (it will be visible to everyone)
- [x] Business email: alqees.store@gmail.com (set in config, shown in footer/contact)
- [x] Order confirmation email (EmailJS live 2026-12-26 via business Gmail; test email pending at launch test order)
- [ ] Instagram, Facebook and TikTok links
- [ ] Delivery charge
- [ ] Free delivery threshold, if any
- [ ] Delivery time in Pakistan
- [x] Exchange policy (decided 2026-12-26: no returns/refunds, damaged-only exchange within 7 days, same dress)
- [x] Return policy (none — covered by exchange policy above)

Until these are filled in, the website hides them or shows
"to be confirmed" instead of inventing details.

## Before real launch

- [ ] Add real products and real photos (catalog is currently empty)
- [x] Create the owner's own Firebase project (see `FIREBASE-SETUP.md`)
- [ ] Place one full test order on a phone and check tracking
- [ ] Confirm delivery charge and delivery time (exchange policy decided 2026-12-26: no returns/refunds, damaged-only exchange within 7 days, same dress)
- [ ] Decide about the `alqees.pk` domain only after the free site works;
      re-check availability and price on PKNIC before any payment
