// Google sign-in and one private document per learner, on Firebase.
// The library is served from this site and loads only for people who use an
// account. Google’s servers are first contacted when they choose to sign in.
import * as fb from "./vendor/firebase.js?v=mc8";

export function connect({ firebase, emulators }, onUser) {
  const app = fb.initializeApp(firebase);
  const auth = fb.initializeAuth(app, {
    persistence: [fb.indexedDBLocalPersistence, fb.browserLocalPersistence],
  });
  const db = fb.getFirestore(app);
  if (emulators) {
    fb.connectAuthEmulator(auth, emulators.auth, { disableWarnings: true });
    fb.connectFirestoreEmulator(db, emulators.host, emulators.port);
  }
  const progress = (uid) => fb.doc(db, "progress", uid);
  const provider = new fb.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  fb.onAuthStateChanged(auth, (user) =>
    onUser(user && { uid: user.uid, email: user.email ?? "" }),
  );
  return {
    signIn: () =>
      fb.signInWithPopup(auth, provider, fb.browserPopupRedirectResolver),
    signOut: () => fb.signOut(auth),
    // Read and replace the document in one step. `update` returns null to
    // leave it as it is, and may run again if another device wrote first.
    exchange: (uid, update) =>
      fb.runTransaction(db, async (tx) => {
        const snapshot = await tx.get(progress(uid));
        const next = update(snapshot.exists() ? snapshot.data() : null);
        if (next)
          tx.set(progress(uid), { ...next, updated: fb.serverTimestamp() });
      }),
    // Google asks who is there first, so an open browser isn't enough.
    async remove() {
      const user = auth.currentUser;
      await fb.reauthenticateWithPopup(
        user,
        provider,
        fb.browserPopupRedirectResolver,
      );
      await fb.deleteDoc(progress(user.uid));
      await fb.deleteUser(user);
    },
  };
}
