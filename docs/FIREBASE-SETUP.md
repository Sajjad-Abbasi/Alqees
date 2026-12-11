# ALQEES Firebase Setup Guide

The store currently works with **local browser storage only**. Orders, profiles
and messages stay on the customer's own device. Nothing is sent to the old
template author's Firebase project.

Real online orders, real accounts and secure admin access need the owner's
**own** Firebase project. This must be done by Sajju with his own Google
account. Never share the account password in chat.

## Step-by-step setup (free Spark plan)

1. Go to https://console.firebase.google.com and sign in with your own Google account.
2. Click **Create a project**, name it `alqees` (or similar), and finish the wizard.
3. In the project, click the **Web** icon (`</>`) to register a web app named `ALQEES`.
4. Firebase will show a `firebaseConfig` object. Copy those values into
   `firebase.js` in this project, replacing the empty strings.
5. Open **Authentication** → **Get started** → enable **Email/Password**.
6. Open **Firestore Database** → **Create database** → start in production mode.
7. Open Firestore → **Rules**, paste the example rules below, replace
   `OWNER_EMAIL_HERE` with the owner's admin email, then click **Publish**.
8. Test with one test order and one test account before taking real orders.

## Example Firestore rules

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isOwner() {
      return request.auth != null
        && request.auth.token.email == "OWNER_EMAIL_HERE";
    }
    // Customers can create an order; only the owner can read/manage orders.
    match /orders/{orderId} {
      allow create: if true;
      allow read, update, delete: if isOwner();
    }
    // A signed-in customer can manage only their own profile.
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    // Contact messages: anyone can send, only the owner can read.
    match /messages/{messageId} {
      allow create: if true;
      allow read, update, delete: if isOwner();
    }
  }
}
```

## Important security notes

- The Admin page in this package is **not secure** by itself. It only shows
  orders saved in the current browser. Real security comes from Firebase
  Authentication plus the Firestore rules above.
- A Firebase web `apiKey` in `firebase.js` is a project identifier, not a
  password. The rules above are what protect customer data.
- Before real orders: place a test order, confirm it appears in Firestore,
  confirm a different account cannot read orders, then remove the test data.
- Keep the free Spark plan. Do not add billing unless a real need appears
  and the owner agrees first.
