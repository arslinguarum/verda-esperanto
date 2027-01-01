// The only parts of Firebase that Verda uses. Build with npm run firebase.
export { initializeApp } from "firebase/app";
export {
  initializeAuth,
  connectAuthEmulator,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  signInWithPopup,
  reauthenticateWithPopup,
  onAuthStateChanged,
  signOut,
  deleteUser,
} from "firebase/auth";
export {
  getFirestore,
  connectFirestoreEmulator,
  doc,
  runTransaction,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore/lite";
