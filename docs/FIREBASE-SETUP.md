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
Sign Up, Dashboard and Admin pages, so Home/Shop/Product stay light.

- Order IDs are `AQ-XXXXXX` (6 random characters from an unambiguous
  set, ~887 million combinations), short so customers can write them
  easily. Rules also accept the older long format during transition.
- Checkout writes the full order (with customer details) to
  `orders/{orderId}`, a public tracking copy (status, items, totals and a
  SHA-256 hash of the phone number only - no name, phone, city or address)
  to `tracking/{orderId}`, and also keeps a local copy. If an online write
  fails, the customer is told honestly on the success page.
- Track Order reads `tracking/{orderId}` only and verifies the entered
  phone number against its hash, then falls back to orders saved on the
  device. Full orders are never readable by the public.
- Contact writes to the `messages` collection, with a local fallback.
- Sign Up / Sign In use Firebase Email/Password accounts. Profile details
  (name, phone, city) are saved in `users/{uid}`. Passwords are never
  stored by the website.
- Admin shows online orders only to the owner account, with status updates
  (Pending, Confirmed, Shipped, Delivered, Cancelled) saved to both the
  `orders` and `tracking` documents in Firestore.
  Orders saved in the current browser are shown separately and are visible
  to anyone using that browser.

## Firestore rules (security hardening)

The exact rules to publish are in `docs/FIREBASE-RULES.txt`, with apply
steps. Summary:

- `orders/{orderId}`: anyone may create a valid new order (required fields,
  status must start as "Pending", sensible size limits); only the owner
  account can get, list, update or delete full orders. Customer name,
  phone and address are never publicly readable.
- `tracking/{orderId}`: anyone may create a valid tracking document (no
  customer field allowed, phone stored only as a SHA-256 hash) and read one
  by its exact order ID; only the owner can list, update or delete.
- `users/{userId}`: a signed-in customer can access only their own profile.
- `messages/{messageId}`: anyone may create a valid contact message
  (length limits against spam); only the owner can read/update/delete.

Apply order: publish the new rules in the Firebase console and push the
matching website package in the same sitting, then run the test below.
Until both are done, tracking for new orders may show the honest
"could not be set up yet" notice.

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function isOwner() {
      return request.auth != null
        && request.auth.token.email == "nwbsajjad@gmail.com";
    }
    function isValidOrderId(id) {
      return id is string
        && id.matches('^AQ-([ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}|[0-9]{8}-[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{10})$');
    }
    function validItems(items) {
      return items is list && items.size() >= 1 && items.size() <= 20;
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

    match /orders/{orderId} {
      allow create: if isValidOrderId(orderId)
        && request.resource.data.keys().hasAll([
             'id', 'createdAt', 'status', 'customer', 'paymentMethod',
             'items', 'subtotal', 'deliveryCharge', 'total',
             'deliveryNote', 'cloudSaved', 'serverCreatedAt'])
        && request.resource.data.keys().hasOnly([
             'id', 'createdAt', 'status', 'customer', 'paymentMethod',
             'items', 'subtotal', 'deliveryCharge', 'total',
             'deliveryNote', 'cloudSaved', 'serverCreatedAt'])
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
        && validMoney(request.resource.data.subtotal)
        && validMoney(request.resource.data.total)
        && validDelivery(request.resource.data)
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
      allow get, list, update, delete: if isOwner();
    }

    match /tracking/{orderId} {
      allow create: if isOwner()
        || (isValidOrderId(orderId)
        && request.resource.data.keys().hasAll([
             'id', 'status', 'items', 'subtotal', 'total',
             'deliveryCharge', 'deliveryNote', 'paymentMethod',
             'createdAt', 'serverCreatedAt', 'phoneHash'])
        && request.resource.data.keys().hasOnly([
             'id', 'status', 'items', 'subtotal', 'total',
             'deliveryCharge', 'deliveryNote', 'paymentMethod',
             'createdAt', 'serverCreatedAt', 'phoneHash'])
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
        && validMoney(request.resource.data.subtotal)
        && validMoney(request.resource.data.total)
        && validDelivery(request.resource.data));
      allow get: if true;
      allow list, update, delete: if isOwner();
    }

    match /users/{userId} {
      allow read, write: if request.auth != null
        && request.auth.uid == userId;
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

1. Publish the rules from `docs/FIREBASE-RULES.txt` and push the matching
   website package in the same sitting.
2. Place one test order and confirm it appears in Firestore `orders` and
   `tracking`, and that `tracking` contains no name, phone or address.
3. Track it from a different browser/device with order ID + phone; a wrong
   phone number must show "No order was found".
4. Create a test customer account and confirm it cannot see Admin orders.
5. Sign in to Admin with the owner account, change the test order status,
   and confirm Track Order shows the new status.
6. Delete the test order (both `orders` and `tracking`), test message and
   test account data.
6. Keep the free Spark plan. Do not add billing unless a real need appears
   and the owner agrees first.
