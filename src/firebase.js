// Connects the app to Firebase and exports `auth` (sign-in) and `db`
// (Firestore) for every page to use.
//
// With `npm run dev:emulators`, it connects to the local Firebase emulators
// instead of the real project, so testing never creates real accounts or
// sends real emails.

// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
//import { getAnalytics } from "firebase/analytics";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";

// Set to "true" in .env.emulator, which Vite loads for `vite --mode emulator`.
const useEmulators = import.meta.env.VITE_USE_EMULATORS === 'true'

//changed to match .env file for vite environment config
const firebaseConfig = useEmulators
  // A "demo-" project ID can't reach any real Firebase project, so even a
  // mistake in emulator mode can't touch real data.
  ? { apiKey: 'demo-api-key', authDomain: 'demo-therecroom.firebaseapp.com', projectId: 'demo-therecroom' }
  : {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID
    };

// Initialize Firebase *NEEDED DO NOT REMOVE*
const app = initializeApp(firebaseConfig);
//const analytics = getAnalytics(app);
export const auth = getAuth(app) //object for firebase authentication
export const db = getFirestore(app);  //object for firebase database

if (useEmulators) {
  // Ports match firebase.json.
  // Firebase's own "emulator mode" banner is pinned to the bottom of the page,
  // on top of our tab bar, so it's off and the tab title says it instead.
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  document.title = `[Emulator] ${document.title}`
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}
