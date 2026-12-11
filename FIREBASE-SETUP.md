# Turn on real accounts (free)

This makes sign in work on any phone and backs up everyone's miles. It is free (Firebase "Spark" plan). No card needed.

1. Go to https://console.firebase.google.com and sign in with a Google account.
2. Click **Create a project**. Name it `Vanguard`. Turn Google Analytics **off**. Click **Create**.
3. On the left, click **Build → Authentication → Get started**. Click **Email/Password**, switch it **on**, click **Save**.
4. On the left, click **Build → Firestore Database → Create database**. Pick location **europe-west2 (London)**. Pick **Start in production mode**. Click **Create**.
5. In Firestore, open the **Rules** tab. Delete what is there, paste the text from `firestore.rules` in this repo, click **Publish**.
6. Click the **gear ⚙ → Project settings**. Under **Your apps**, click the **</>** (web) button. Name it `Vanguard web`. Click **Register app**.
7. You will see a box with `const firebaseConfig = { ... }`. Copy everything between the `{` and `}` and send it to Claude.
8. In **Authentication → Settings → Authorized domains**, click **Add domain** and add `chrisalex88.github.io`.

That's it. Claude pastes the config into the app (`FIREBASE_CONFIG` in `test-app/index.html`).
The config is not a secret: it is meant to be in the web page. The rules in step 5 keep each person's data private.
