# ALQEES Firebase Setup

The owner's own Firebase project is created and connected:

- Project: `alqees-store` (project ID `alqees-store`), free Spark plan, no billing.
- Firestore location: Doha, Qatar (`me-central1`). Customer data is not stored in India.
- An earlier test project with a Mumbai database is no longer used by the website. The owner may delete it later; deleting it is not required for the store to work.
- Web app `ALQEES` is registered; its web config is in `firebase.js`.
  A Firebase web config is a public project identifier, not a password.
  Customer data is protected by Authentication plus Firestore rules.
- Authentication: Email/Password sign-in enabled.
- Firestore Database: created in production mode in Doha, Qatar (`me-central1`).
- Never share the owner account password in chat.

## How the website uses Firebase

The Firebase SDK loads only on Checkout, Track Order, Contact, Sign In,
Sign Up, Dashboard and Admin pages. On Home/Shop/Product it is
lazy-loaded in the background only to fetch live per-size stock
(inventory) after the page has rendered, and for the footer newsletter
form only when a visitor actually subscribes; first paint never waits
for Firebase, and any failure falls back to the static catalog stock.

- Order IDs are `AQ-XXXXXX` (6 random characters from an unambiguous
  set, ~887 million combinations), short so customers can write them
  easily. Rules also accept the older long format during transition.
- Checkout writes the full order (with customer details, plus `uid`
  when signed in or null for guest, and empty `courierTracking` /
  `confirmationNote`) to `orders/{orderId}`, a public tracking copy
  (status, items, totals, courier number and a SHA-256 hash of
  orderId + phone only - no name, phone, city or address) to
  `tracking/{orderId}`, and per-size inventory decrements, all in ONE
  Firestore transaction. Either everything saves or nothing does.
  Products without an inventory document yet use the static catalog
  stock and are not decremented. If live stock is insufficient the
  order is refused with a clear message and the cart is kept. A
  failed cloud save stays in a localStorage outbox and retries with
  the SAME order ID on the next checkout visit / when back online,
  so retries and double-taps cannot create duplicate orders or
  decrement stock twice (the transaction first checks the public
  tracking doc, which commits atomically with the order).
- Track Order reads `tracking/{orderId}` only and verifies the entered
  phone against its salted hash (the old unsalted hash is also
  accepted for orders placed before Phase 2), shows the courier
  tracking number when the owner has added one, then falls back to
  orders saved on the device. Full orders are never readable by the
  public; a signed-in customer can read only orders stamped with
  their own uid, which powers the dashboard cloud order history.
- Live stock lives in `inventory/{productId}` as
  `{productId, code, stock:{Unstitched,S,M,L}, lastOrderId, updatedAt}`.
  Anyone may read it (Shop/Product show per-size sold-out states).
  The owner creates/edits it in Admin ("Initialize Stock from
  Catalog" once, then per-size numbers). Checkout may only decrease
  it by exactly the ordered qty, enforced by rules against the order
  created in the same transaction. Cancelling an order in Admin
  returns its items to stock; un-cancelling subtracts them again.
- Contact writes to the `messages` collection, with a local fallback.
- Sign Up / Sign In use Firebase Email/Password accounts. Profile details
  (name, phone, city) are saved in `users/{uid}`. Passwords are never
  stored by the website.
- Admin shows online orders only to the owner account, newest first by
  the server timestamp (`serverCreatedAt`, with a client-side sort
  fallback for older orders), with search (ID/name/phone/city/courier)
  and a status filter. Status (Pending, Confirmed, Shipped,
  Delivered, Cancelled), courier tracking number and a private
  confirmation note are saved to `orders` and (status + courier only)
  `tracking` in one atomic batch (merge-set, so tracking is created
  for older orders that do not have one yet).
  Orders saved in the current browser are shown separately and are visible
  to anyone using that browser.
- The footer newsletter form writes `{email, createdAt, serverCreatedAt}`
  to the `newsletter` collection and shows "Thank you" only after that
  write succeeds; on failure it says so and keeps the form for a retry.
  A copy is also kept in the visitor's browser (`alqeesNewsletter`).
  Only the owner can read the list in Firestore.

## Firestore rules (security hardening)

The exact rules to publish are in `docs/FIREBASE-RULES.txt`, with apply
steps. Summary:

- Owner check (`isOwner()`): the exact owner email only. The
  `email_verified == true` requirement is intentionally NOT included
  yet: the owner account's verified status could not be confirmed in
  Firebase Console, and requiring it could lock Admin out. Re-add it
  to `isOwner()` only AFTER the owner verifies their email through
  the store's new email verification flow and Admin access is
  re-tested.
- `orders/{orderId}`: anyone may create a valid new order (required fields,
  status must start as "Pending", `uid` null for guest or the caller's
  own uid, courier/note empty, sensible size limits). The owner can
  get/list/delete and update only status/courierTracking/
  confirmationNote; a signed-in customer can get/list only orders
  with their own uid. Customer name, phone and address are never
  publicly readable. Item validation: 1-20
  items, and each of the first 8 items must be exactly
  `{id, code, name, size, qty, price}` with size in Unstitched/S/M/L,
  qty an integer 1-10, price Rs. 100-1,000,000 (sample prices are
  Rs. 2,799-8,999 plus Rs. 1,500 stitched, so the Rs. 100 floor blocks
  Rs. 0 / tampered-cheap items). Totals arithmetic: `total` must equal
  `subtotal + deliveryCharge` (null delivery counts as 0), and for up
  to 8 items `subtotal` must be at least the sum of `price x qty`.
- `tracking/{orderId}`: anyone may create a valid tracking document (no
  customer field allowed, phone stored only as a salted SHA-256 hash,
  courier number empty at create, same item and totals validation as
  orders) and read one by its exact order ID; only the owner can list
  or delete, and owner updates may touch only tracking fields with a
  valid status. The owner may also create tracking directly so Admin
  can repair older orders.
- `inventory/{productId}`: anyone may read live per-size stock. Only
  the owner may create/delete or set stock freely. A checkout update
  may change only stock/lastOrderId/updatedAt, may only decrease each
  size, by exactly the qty of that product/size in the order created
  in the same transaction (rules read it back with `getAfter`), and
  never below zero.
- `users/{userId}`: a signed-in customer can access only their own
  profile, whitelisted to `name, email, phone, city, createdAt` with
  type/length checks (`createdAt` may be an ISO string or a timestamp).
- `newsletter/{entryId}`: anyone may create one entry with exactly
  `{email, createdAt, serverCreatedAt}` and a valid-looking email;
  only the owner can read, update or delete the list.
- `messages/{messageId}`: anyone may create a valid contact message
  (length limits against spam); only the owner can read/update/delete.

Known rules limitations (accepted for now, COD + owner confirmation
call is the backstop):

- Firestore rules cannot loop over a list, so only the first 8 items
  are individually validated. An order with 9-20 items still passes
  the size cap, the totals arithmetic and `subtotal > 0`, but items
  9-20 are not shape/range checked. Real carts are expected to stay
  well under 8 distinct items; check any large order by hand.
- Rules have no product catalog, so a price inside Rs. 100-1,000,000
  cannot be proven correct, and `subtotal` may be higher than the
  items sum. The owner verifies items and total against the product
  list before confirming/dispatching every COD order.
- Public create (orders, tracking, messages, newsletter) still has no
  rate limit. App Check is the planned fix - see below. The same
  applies to stock: a fake COD order reserves real stock until the
  owner cancels it (cancelling restocks), so confirm orders promptly.
- For carts with more than 8 distinct items the exact-qty stock
  check falls back to decrease-only (max 10 per size), matching the
  item-validation limit above.

Apply order: (1) verify the owner email, (2) publish the new rules in
the Firebase console, (3) push the matching website package in the
same sitting, then (4) run the test below, including one test order
after publishing. Until both rules and site are updated, new orders
or newsletter signups may be rejected and the site will say so
honestly instead of pretending they saved.

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function isOwner() {
      return request.auth != null
        && request.auth.token.email == "nwbsajjad@gmail.com";
        // NOTE: email_verified check intentionally NOT included yet -
        // the owner account's verified status could not be confirmed in
        // Firebase Console, and requiring it could lock Admin out.
        // Re-add `&& request.auth.token.email_verified == true` above
        // only AFTER the owner verifies their email through the store's
        // email verification flow and Admin access is re-tested.
    }
    function isValidOrderId(id) {
      return id is string
        && id.matches('^AQ-([ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}|[0-9]{8}-[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{10})$');
    }
    function validEmail(email) {
      return email is string
        && email.size() >= 5 && email.size() <= 120
        && email.matches('^[^@ ]+@[^@ ]+[.][^@ ]+$');
    }
    // One order/tracking item, exactly as js/alqees.js createOrder()
    // builds it: {id, code, name, size, qty, price} and nothing else.
    // Sample prices are Rs. 2,799-8,999 (+ Rs. 1,500 stitched), so the
    // Rs. 100 floor blocks Rs. 0 / tampered-cheap items while leaving
    // room for a future low-price product; qty is capped at 10 in cart.
    function validItem(item) {
      return item is map
        && item.keys().hasAll(['id', 'code', 'name', 'size', 'qty', 'price'])
        && item.keys().hasOnly(['id', 'code', 'name', 'size', 'qty', 'price'])
        && ((item.id is number && item.id >= 1 && item.id <= 100000)
            || (item.id is string && item.id.size() >= 1 && item.id.size() <= 20))
        && item.code is string
        && item.code.size() >= 1 && item.code.size() <= 30
        && item.name is string
        && item.name.size() >= 1 && item.name.size() <= 120
        && item.size in ['Unstitched', 'S', 'M', 'L']
        && item.qty is int && item.qty >= 1 && item.qty <= 10
        && item.price is number && item.price >= 100 && item.price <= 1000000;
    }
    // Firestore rules cannot loop over a list, so the first 8 items are
    // fully validated one by one. Items 9-20 (size is capped at 20) are
    // NOT individually validated - a known limit; see FIREBASE-SETUP.md.
    // Real carts are expected to stay well under 8 distinct items.
    function validItems(items) {
      return items is list && items.size() >= 1 && items.size() <= 20
        && validItem(items[0])
        && (items.size() < 2 || validItem(items[1]))
        && (items.size() < 3 || validItem(items[2]))
        && (items.size() < 4 || validItem(items[3]))
        && (items.size() < 5 || validItem(items[4]))
        && (items.size() < 6 || validItem(items[5]))
        && (items.size() < 7 || validItem(items[6]))
        && (items.size() < 8 || validItem(items[7]));
    }
    // Sum of price*qty over the validated items (first 8). Only used
    // when items.size() <= 8, where every item was validated above.
    function validatedItemsSum(items) {
      return items[0].price * items[0].qty
        + (items.size() >= 2 ? items[1].price * items[1].qty : 0)
        + (items.size() >= 3 ? items[2].price * items[2].qty : 0)
        + (items.size() >= 4 ? items[3].price * items[3].qty : 0)
        + (items.size() >= 5 ? items[4].price * items[4].qty : 0)
        + (items.size() >= 6 ? items[5].price * items[5].qty : 0)
        + (items.size() >= 7 ? items[6].price * items[6].qty : 0)
        + (items.size() >= 8 ? items[7].price * items[7].qty : 0);
    }
    function validMoney(value) {
      return value is number && value >= 0 && value < 10000000;
    }
    function validDelivery(data) {
      return (data.deliveryCharge == null
              || (data.deliveryCharge is number
                  && data.deliveryCharge >= 0
                  && data.deliveryCharge <= 100000))
        && data.deliveryNote is string && data.deliveryNote.size() <= 200;
    }
    // Totals must agree with each other and (for up to 8 items) cover
    // the validated items. This cannot prove prices match the real
    // catalog - rules have no catalog - so the owner still verifies
    // the total against the product list before confirming an order.
    function validTotals(data) {
      return validMoney(data.subtotal)
        && validMoney(data.total)
        && data.total == data.subtotal
             + (data.deliveryCharge == null ? 0 : data.deliveryCharge)
        && (data.items.size() <= 8
              ? data.subtotal >= validatedItemsSum(data.items)
              : data.subtotal > 0);
    }

    function validStockMap(stock) {
      return stock is map
        && stock.keys().hasAll(['Unstitched', 'S', 'M', 'L'])
        && stock.keys().hasOnly(['Unstitched', 'S', 'M', 'L'])
        && stock.Unstitched is int && stock.Unstitched >= 0 && stock.Unstitched <= 10000
        && stock.S is int && stock.S >= 0 && stock.S <= 10000
        && stock.M is int && stock.M >= 0 && stock.M <= 10000
        && stock.L is int && stock.L >= 0 && stock.L <= 10000;
    }
    // Qty of one product+size across the first 8 validated order items.
    function orderQtyFor(items, productId, size) {
      return (items.size() >= 1 && items[0].id == productId && items[0].size == size ? items[0].qty : 0)
        + (items.size() >= 2 && items[1].id == productId && items[1].size == size ? items[1].qty : 0)
        + (items.size() >= 3 && items[2].id == productId && items[2].size == size ? items[2].qty : 0)
        + (items.size() >= 4 && items[3].id == productId && items[3].size == size ? items[3].qty : 0)
        + (items.size() >= 5 && items[4].id == productId && items[4].size == size ? items[4].qty : 0)
        + (items.size() >= 6 && items[5].id == productId && items[5].size == size ? items[5].qty : 0)
        + (items.size() >= 7 && items[6].id == productId && items[6].size == size ? items[6].qty : 0)
        + (items.size() >= 8 && items[7].id == productId && items[7].size == size ? items[7].qty : 0);
    }
    function validStatus(status) {
      return status in ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];
    }

    match /orders/{orderId} {
      allow create: if isValidOrderId(orderId)
        && request.resource.data.keys().hasAll([
             'id', 'createdAt', 'status', 'uid', 'courierTracking',
             'confirmationNote', 'customer', 'paymentMethod',
             'items', 'subtotal', 'deliveryCharge', 'total',
             'deliveryNote', 'cloudSaved', 'serverCreatedAt'])
        && request.resource.data.keys().hasOnly([
             'id', 'createdAt', 'status', 'uid', 'courierTracking',
             'confirmationNote', 'customer', 'paymentMethod',
             'items', 'subtotal', 'deliveryCharge', 'total',
             'deliveryNote', 'cloudSaved', 'serverCreatedAt'])
        && (request.resource.data.uid == null
            || (request.auth != null
                && request.resource.data.uid == request.auth.uid))
        && request.resource.data.courierTracking == ''
        && request.resource.data.confirmationNote == ''
        && request.resource.data.id == orderId
        && request.resource.data.status == 'Pending'
        && request.resource.data.createdAt is string
        && request.resource.data.createdAt.size() >= 10
        && request.resource.data.createdAt.size() <= 40
        && request.resource.data.serverCreatedAt is timestamp
        && request.resource.data.paymentMethod is string
        && request.resource.data.paymentMethod.size() <= 50
        && request.resource.data.cloudSaved is bool
        && validItems(request.resource.data.items)
        && validDelivery(request.resource.data)
        && validTotals(request.resource.data)
        && request.resource.data.customer is map
        && request.resource.data.customer.keys().hasAll(
             ['name', 'phone', 'city', 'address', 'note', 'email'])
        && request.resource.data.customer.keys().hasOnly(
             ['name', 'phone', 'city', 'address', 'note', 'email'])
        && request.resource.data.customer.name is string
        && request.resource.data.customer.name.size() >= 3
        && request.resource.data.customer.name.size() <= 100
        && request.resource.data.customer.phone is string
        && request.resource.data.customer.phone.size() >= 10
        && request.resource.data.customer.phone.size() <= 20
        && request.resource.data.customer.city is string
        && request.resource.data.customer.city.size() >= 2
        && request.resource.data.customer.city.size() <= 60
        && request.resource.data.customer.address is string
        && request.resource.data.customer.address.size() >= 10
        && request.resource.data.customer.address.size() <= 500
        && request.resource.data.customer.note is string
        && request.resource.data.customer.note.size() <= 500
        && request.resource.data.customer.email is string
        && request.resource.data.customer.email.size() <= 120;
      // Owner: full read/list/delete. Signed-in customer: only orders
      // stamped with their own uid (dashboard cloud history; the
      // dashboard query is where uid == own uid, which rules can prove).
      allow get, list: if isOwner()
        || (request.auth != null && resource.data.uid == request.auth.uid);
      // Owner may change only the fulfilment fields, nothing else.
      allow update: if isOwner()
        && request.resource.data.diff(resource.data).affectedKeys()
             .hasOnly(['status', 'courierTracking', 'confirmationNote'])
        && validStatus(request.resource.data.status)
        && request.resource.data.courierTracking is string
        && request.resource.data.courierTracking.size() <= 80
        && request.resource.data.confirmationNote is string
        && request.resource.data.confirmationNote.size() <= 300;
      allow delete: if isOwner();
    }

    match /tracking/{orderId} {
      // Owner bypass: Admin creates/merges tracking for older orders
      // whose status is no longer "Pending" (status sync batch).
      allow create: if isOwner()
        || (isValidOrderId(orderId)
        && request.resource.data.keys().hasAll([
             'id', 'status', 'items', 'subtotal', 'total',
             'deliveryCharge', 'deliveryNote', 'paymentMethod',
             'createdAt', 'serverCreatedAt', 'courierTracking', 'phoneHash'])
        && request.resource.data.keys().hasOnly([
             'id', 'status', 'items', 'subtotal', 'total',
             'deliveryCharge', 'deliveryNote', 'paymentMethod',
             'createdAt', 'serverCreatedAt', 'courierTracking', 'phoneHash'])
        && request.resource.data.courierTracking == ''
        && !('customer' in request.resource.data)
        && request.resource.data.id == orderId
        && request.resource.data.status == 'Pending'
        && request.resource.data.phoneHash is string
        && request.resource.data.phoneHash.matches('^[0-9a-f]{64}$')
        && request.resource.data.createdAt is string
        && request.resource.data.createdAt.size() >= 10
        && request.resource.data.createdAt.size() <= 40
        && request.resource.data.serverCreatedAt is timestamp
        && request.resource.data.paymentMethod is string
        && request.resource.data.paymentMethod.size() <= 50
        && validItems(request.resource.data.items)
        && validDelivery(request.resource.data)
        && validTotals(request.resource.data));
      allow get: if true;
      allow list, delete: if isOwner();
      // Owner syncs status/courier from Admin (set+merge of the public
      // payload). Only tracking fields may change, status must stay
      // valid, and no customer/PII field can ever be added.
      allow update: if isOwner()
        && request.resource.data.diff(resource.data).affectedKeys()
             .hasOnly(['id', 'status', 'items', 'subtotal', 'total',
                       'deliveryCharge', 'deliveryNote', 'paymentMethod',
                       'createdAt', 'serverCreatedAt', 'courierTracking',
                       'phoneHash'])
        && !('customer' in request.resource.data)
        && validStatus(request.resource.data.status)
        && request.resource.data.courierTracking is string
        && request.resource.data.courierTracking.size() <= 80;
    }

    match /inventory/{productId} {
      // Live per-size stock. Public read (Shop/Product show it).
      allow get, list: if true;
      // Owner creates/edits/deletes freely (Admin stock editor +
      // Initialize Stock). Shape is still validated.
      allow create: if isOwner()
        && request.resource.data.keys().hasAll(
             ['productId', 'code', 'stock', 'lastOrderId', 'updatedAt'])
        && request.resource.data.keys().hasOnly(
             ['productId', 'code', 'stock', 'lastOrderId', 'updatedAt'])
        && request.resource.data.productId is int
        && request.resource.data.code is string
        && request.resource.data.code.size() <= 30
        && validStockMap(request.resource.data.stock)
        && request.resource.data.lastOrderId is string
        && request.resource.data.updatedAt is timestamp;
      allow delete: if isOwner();
      allow update: if isOwner()
        ? (request.resource.data.keys().hasOnly(
             ['productId', 'code', 'stock', 'lastOrderId', 'updatedAt'])
           && validStockMap(request.resource.data.stock))
        : (
          // Customer checkout decrement, in the same transaction that
          // creates the order named by lastOrderId. Only stock,
          // lastOrderId and updatedAt may change; every size may only
          // decrease, by exactly the ordered qty for this product
          // (first 8 items; larger carts fall back to max-10 decrease),
          // and never below zero (validStockMap enforces >= 0).
          request.resource.data.diff(resource.data).affectedKeys()
            .hasOnly(['stock', 'lastOrderId', 'updatedAt'])
          && validStockMap(request.resource.data.stock)
          && isValidOrderId(request.resource.data.lastOrderId)
          && request.resource.data.updatedAt is timestamp
          && getAfter(/databases/$(database)/documents/orders/$(request.resource.data.lastOrderId)).data.status == 'Pending'
          && request.resource.data.stock.Unstitched <= resource.data.stock.Unstitched
          && request.resource.data.stock.S <= resource.data.stock.S
          && request.resource.data.stock.M <= resource.data.stock.M
          && request.resource.data.stock.L <= resource.data.stock.L
          && (getAfter(/databases/$(database)/documents/orders/$(request.resource.data.lastOrderId)).data.items.size() > 8
              ? (resource.data.stock.Unstitched - request.resource.data.stock.Unstitched <= 10
                 && resource.data.stock.S - request.resource.data.stock.S <= 10
                 && resource.data.stock.M - request.resource.data.stock.M <= 10
                 && resource.data.stock.L - request.resource.data.stock.L <= 10)
              : (resource.data.stock.Unstitched - request.resource.data.stock.Unstitched
                   == orderQtyFor(getAfter(/databases/$(database)/documents/orders/$(request.resource.data.lastOrderId)).data.items, resource.data.productId, 'Unstitched')
                 && resource.data.stock.S - request.resource.data.stock.S
                   == orderQtyFor(getAfter(/databases/$(database)/documents/orders/$(request.resource.data.lastOrderId)).data.items, resource.data.productId, 'S')
                 && resource.data.stock.M - request.resource.data.stock.M
                   == orderQtyFor(getAfter(/databases/$(database)/documents/orders/$(request.resource.data.lastOrderId)).data.items, resource.data.productId, 'M')
                 && resource.data.stock.L - request.resource.data.stock.L
                   == orderQtyFor(getAfter(/databases/$(database)/documents/orders/$(request.resource.data.lastOrderId)).data.items, resource.data.productId, 'L')))
        );
    }

    match /users/{userId} {
      // Own profile only, whitelisted fields exactly as js/Sign-up.js
      // writes them. createdAt may be the current ISO string or a
      // server timestamp if sign-up is upgraded later.
      allow get: if request.auth != null
        && request.auth.uid == userId;
      allow create, update: if request.auth != null
        && request.auth.uid == userId
        && request.resource.data.keys().hasAll(
             ['name', 'email', 'phone', 'city', 'createdAt'])
        && request.resource.data.keys().hasOnly(
             ['name', 'email', 'phone', 'city', 'createdAt'])
        && request.resource.data.name is string
        && request.resource.data.name.size() >= 3
        && request.resource.data.name.size() <= 100
        && validEmail(request.resource.data.email)
        && request.resource.data.phone is string
        && request.resource.data.phone.size() <= 20
        && request.resource.data.city is string
        && request.resource.data.city.size() <= 60
        && ((request.resource.data.createdAt is string
              && request.resource.data.createdAt.size() >= 10
              && request.resource.data.createdAt.size() <= 40)
            || request.resource.data.createdAt is timestamp);
      allow delete: if request.auth != null
        && request.auth.uid == userId;
    }

    match /newsletter/{entryId} {
      // Footer newsletter signup: anyone may add one validated email,
      // only the owner can read, change or delete the list.
      allow create: if request.resource.data.keys().hasAll(
             ['email', 'createdAt', 'serverCreatedAt'])
        && request.resource.data.keys().hasOnly(
             ['email', 'createdAt', 'serverCreatedAt'])
        && validEmail(request.resource.data.email)
        && request.resource.data.createdAt is string
        && request.resource.data.createdAt.size() >= 10
        && request.resource.data.createdAt.size() <= 40
        && request.resource.data.serverCreatedAt is timestamp;
      allow get, list, update, delete: if isOwner();
    }

    match /messages/{messageId} {
      allow create: if request.resource.data.keys().hasAll([
             'name', 'phone', 'subject', 'message',
             'createdAt', 'serverCreatedAt'])
        && request.resource.data.keys().hasOnly([
             'name', 'phone', 'subject', 'message',
             'createdAt', 'serverCreatedAt'])
        && request.resource.data.name is string
        && request.resource.data.name.size() >= 3
        && request.resource.data.name.size() <= 100
        && request.resource.data.phone is string
        && request.resource.data.phone.size() <= 20
        && request.resource.data.subject is string
        && request.resource.data.subject.size() <= 120
        && request.resource.data.message is string
        && request.resource.data.message.size() >= 5
        && request.resource.data.message.size() <= 2000
        && request.resource.data.createdAt is string
        && request.resource.data.createdAt.size() >= 10
        && request.resource.data.createdAt.size() <= 40
        && request.resource.data.serverCreatedAt is timestamp;
      allow read, update, delete: if isOwner();
    }
  }
}
```

## Before real orders

1. Owner check is the exact owner email only for now (no
   `email_verified` requirement yet - see the note under
   "Firestore rules" above; re-add it after the owner verifies their
   email through the store's verification flow and Admin is re-tested).
2. Publish the rules from `docs/FIREBASE-RULES.txt` and push the matching
   website package in the same sitting.
3. In Admin, click "Initialize Stock from Catalog" once and set real
   per-size stock for the test product. Place one test order AFTER
   publishing (signed in as a test customer) and confirm it appears in
   Firestore `orders` (with that customer's `uid`) and `tracking`
   (no name, phone or address), and that inventory decreased by
   exactly the ordered qty per size. Also test one multi-item order
   (2-3 items, mixed sizes) and one guest order (`uid` null).
4. Track it from a different browser/device with order ID + phone; a wrong
   phone number must show "No order was found". Set a size's stock to
   0 in Admin and confirm Shop/Product show it sold out.
5. Create a test customer account and confirm it cannot see Admin orders,
   that its dashboard shows its own cloud orders (and not the guest
   order), and that its `users/{uid}` profile saved with only the
   whitelisted fields.
6. Sign in to Admin with the owner account, confirm orders are
   newest-first, search/filter them, set status Shipped plus a courier
   tracking number and confirmation note, and confirm Track Order
   shows the new status and courier number. Then cancel the test
   order and confirm its stock returned to inventory.
7. Submit the footer newsletter form once from the Home page (no Firebase
   pre-loaded there) and confirm the entry appears in Firestore
   `newsletter`; the thank-you message must appear only after saving.
8. Delete the test order (both `orders` and `tracking`), test message,
   test newsletter entry and test account data.
9. Keep the free Spark plan. Do not add billing unless a real need appears
   and the owner agrees first.

## App Check (pending console step, not yet done)

Public create endpoints (orders, tracking, messages, newsletter) have
no rate limit, so scripted fake COD orders could burn the free quota.
Planned fix, owner console work, in this order:

1. Firebase Console -> App Check -> register the web app with
   reCAPTCHA v3 (free) and add the App Check SDK init to the site.
2. Leave Firestore enforcement in **monitor mode first** (do not
   enforce immediately) and watch the App Check metrics for a few
   days of normal use, including a guest test order, a contact
   message and a newsletter signup.
3. Only enforce once legitimate traffic shows as verified; enforcing
   too early can silently block real guest checkout.
