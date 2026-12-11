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

- Checkout writes each order to `orders/{orderId}` and also keeps a local
  copy. If the online write fails, the customer is told honestly on the
  success page.
- Track Order reads `orders/{orderId}` and checks the phone number matches,
  then falls back to orders saved on the device.
- Contact writes to the `messages` collection, with a local fallback.
- Sign Up / Sign In use Firebase Email/Password accounts. Profile details
  (name, phone, city) are saved in `users/{uid}`. Passwords are never
  stored by the website.
- Admin shows online orders only to the owner account, with status updates
  (Pending, Confirmed, Shipped, Delivered, Cancelled) saved to Firestore.
  Orders saved in the current browser are shown separately and are visible
  to anyone using that browser.

## Firestore rules in use

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isOwner() {
      return request.auth != null
        && request.auth.token.email == "nwbsajjad@gmail.com";
    }
    match /orders/{orderId} {
      allow create: if true;
      allow get: if true;
      allow list, update, delete: if isOwner();
    }
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /messages/{messageId} {
      allow create: if true;
      allow read, update, delete: if isOwner();
    }
  }
}
```

Note: single-order `get` is allowed so customers can track an order by ID;
the website also checks the phone number before showing it. Listing all
orders, changing status and deleting are owner-only.

## Before real orders

1. Place one test order and confirm it appears in Firestore `orders`.
2. Track it from a different browser/device with order ID + phone.
3. Create a test customer account and confirm it cannot see Admin orders.
4. Sign in to Admin with the owner account and change the test order status.
5. Delete the test order, test message and test account data.
6. Keep the free Spark plan. Do not add billing unless a real need appears
   and the owner agrees first.
