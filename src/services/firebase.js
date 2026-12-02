import { initializeApp } from 'firebase/app'
import { getAuth, setPersistence, browserLocalPersistence } from 'firebase/auth'
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore'

// Config comes from .env.local (VITE_ prefix makes Vite expose it to the browser).
// These keys are not secrets — Firebase security rules protect the data.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

// Fail early with a clear message instead of Firebase's cryptic "auth/invalid-api-key".
const missingKeys = Object.entries(firebaseConfig)
  .filter(([, value]) => !value)
  .map(([key]) => key)
if (missingKeys.length > 0) {
  throw new Error(
    `Firebase config is missing: ${missingKeys.join(', ')}. ` +
      'Copy .env.example to .env.local, fill in the values and restart `npm run dev`.',
  )
}

export const app = initializeApp(firebaseConfig)

export const auth = getAuth(app)

// Keep the user signed in after closing the browser.
setPersistence(auth, browserLocalPersistence)

// Firestore with a persistent local cache (IndexedDB): documents we have read
// stay on the device, so previously viewed tasks/sprints work offline.
// The multi-tab manager lets several open tabs share that cache.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
})
