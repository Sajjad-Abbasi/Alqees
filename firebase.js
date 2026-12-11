/*
  ALQEES Firebase configuration (owner's own project: alqees-store, Firestore in Doha, Qatar (me-central1)).

  - This web config is a public project identifier, not a password.
    Customer data is protected by Firebase Authentication plus the
    Firestore security rules (see docs/FIREBASE-SETUP.md).
  - The Firebase SDK is loaded only on pages that need it (Checkout,
    Track Order, Contact, Sign In, Sign Up, Dashboard, Admin) so the
    Home, Shop and Product pages stay light and fast.
  - If Firebase cannot load (offline or blocked), every page falls
    back to local browser storage with an honest notice.
*/
const ALQEES_FIREBASE_CONFIG = {
  apiKey: "AIzaSyB_iPb26tfihs1o1NP726C39oUbJg39UmY",
  authDomain: "alqees-store.firebaseapp.com",
  projectId: "alqees-store",
  storageBucket: "alqees-store.firebasestorage.app",
  messagingSenderId: "817234250188",
  appId: "1:817234250188:web:9d9dadf2dc0d3f3daf7569"
};
const ALQEES_OWNER_EMAIL = "nwbsajjad@gmail.com";
const ALQEES_FIREBASE_ENABLED = Boolean(
  ALQEES_FIREBASE_CONFIG.apiKey && ALQEES_FIREBASE_CONFIG.projectId
);

let _alqeesFirebaseCache = undefined;
/* Returns {auth, db} when the SDK is available, otherwise null. */
function alqeesFirebase(){
  if (_alqeesFirebaseCache !== undefined) return _alqeesFirebaseCache;
  try {
    if (!ALQEES_FIREBASE_ENABLED || typeof firebase === "undefined") {
      _alqeesFirebaseCache = null;
      return null;
    }
    if (!firebase.apps.length) firebase.initializeApp(ALQEES_FIREBASE_CONFIG);
    _alqeesFirebaseCache = {
      auth: firebase.auth ? firebase.auth() : null,
      db: firebase.firestore ? firebase.firestore() : null
    };
  } catch (error) {
    _alqeesFirebaseCache = null;
  }
  return _alqeesFirebaseCache;
}
function alqeesServerTimestamp(){
  try {
    return firebase.firestore.FieldValue.serverTimestamp();
  } catch (error) {
    return new Date().toISOString();
  }
}
function alqeesAuthError(error){
  const code = (error && error.code) || "";
  const messages = {
    "auth/email-already-in-use": "An account with this email already exists. Please sign in instead.",
    "auth/invalid-email": "Please add a valid email address.",
    "auth/weak-password": "Please choose a stronger password (at least 6 characters).",
    "auth/user-not-found": "No account was found for this email. Please create an account first.",
    "auth/wrong-password": "The password is incorrect. Please try again.",
    "auth/invalid-credential": "The email or password is incorrect. Please try again.",
    "auth/too-many-requests": "Too many attempts. Please wait a little and try again.",
    "auth/network-request-failed": "No internet connection. Please check your connection and try again.",
    "auth/operation-not-allowed": "Email sign-in is not enabled yet. Please contact ALQEES."
  };
  return messages[code] || "Something went wrong. Please check your internet connection and try again.";
}
if (typeof window !== "undefined") {
  window.alqeesFirebase = alqeesFirebase;
  window.alqeesServerTimestamp = alqeesServerTimestamp;
  window.alqeesAuthError = alqeesAuthError;
}
