/*
  ALQEES Firebase configuration template.

  IMPORTANT:
  - This file replaces the old template author's Firebase config.
  - Nothing is connected yet. The store currently works with local
    browser storage only, so no order or login is sent anywhere.
  - The owner must create his OWN free Firebase project with his OWN
    Google account, then paste that project's config below.
  - Never use another person's Firebase project for real orders.
  - A Firebase web config is not a password, but Firestore security
    rules must be set correctly before real customer data is stored.
  See docs/FIREBASE-SETUP.md for the full English setup guide.
*/
const ALQEES_FIREBASE_CONFIG = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: ""
};
const ALQEES_FIREBASE_ENABLED = Boolean(
  ALQEES_FIREBASE_CONFIG.apiKey && ALQEES_FIREBASE_CONFIG.projectId
);
