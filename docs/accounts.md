# Learner accounts

Accounts are optional. They stay hidden, and nothing is loaded or sent, until `dist/account-config.js` is filled in. Learners without an account keep their progress in the browser, as before.

## Set up Firebase

The free Spark plan needs no payment card. Check the [current limits](https://firebase.google.com/pricing).

1. In the [Firebase console](https://console.firebase.google.com/), create a project. Learners see its ID in Google’s sign-in window, so choose something like `verda-esperanto`. Leave Google Analytics off. The privacy notice says there isn’t any.
2. Under Authentication, enable the Google provider. Learners can see the support email you choose.
3. In Authentication, open Settings, then Authorized domains, and add `arslinguarum.github.io`.
4. Create a Firestore database named `(default)` in production mode and in a European Union location, such as `eur3`. The location can’t be changed later, and the privacy notice promises it.
5. Replace the contents of the Firestore Rules tab with [`firestore.rules`](../firestore.rules) and publish them.
6. In Project settings, add a web app without Firebase Hosting and copy its configuration to `dist/account-config.js`, with the name and public contact address of whoever is responsible for the data.

The web configuration, including `apiKey`, [isn’t a secret](https://firebase.google.com/docs/projects/api-keys). Service account keys and OAuth client secrets are. Never add those.

Before opening accounts to the public, have the privacy notice in `dist/account-text.js` reviewed for the countries you serve. It isn’t legal advice, and nothing checks a learner’s age.

## How it works

- `dist/sync.js` keeps `verda.v1` and one document, `progress/{uid}`, the same. It syncs on opening the site, every two minutes while there are changes, and when the tab is hidden.
- `dist/merge.js` merges against the last state both sides shared, kept in `verda.v1.sync`. Separate study adds up. A word removed on one device is removed on the others, unless it was reviewed there in the meantime.
- On a first sign-in there is no shared state. Lessons and words are combined, and the larger number of minutes counts for each day, because both copies may include the same ones.
- Signing out saves first and then clears the browser’s copy. If saving fails, the session stays open.
- Progress linked to one account is never merged into another.
- Deleting the account removes the document and the Firebase user. Devices that were signed in keep their local copy.

## Development

`npm test` covers merging and syncing with a simulated cloud. `dist/vendor/firebase.js` is built with `npm run firebase` from `scripts/firebase-entry.mjs`. To check the access rules with the [Firebase CLI](https://firebase.google.com/docs/cli) and Java:

```sh
firebase emulators:exec --project demo-verda --only auth,firestore "node checks/rules.mjs"
```

To try the interface against the emulators, temporarily add `emulators: { auth: "http://127.0.0.1:9099", host: "127.0.0.1", port: 8080 }` to the configuration.
