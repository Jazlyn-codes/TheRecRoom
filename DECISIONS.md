# Decisions

Design and security decisions for TheRecRoom, newest at the bottom.
Each entry: the decision, why, and what we didn't choose.

## 2026-12-15 — Login is email + password only
**Why:** Logging in by username means looking up the email for a username before the person is signed in, which requires emails to be publicly readable.
**Not chosen:** Login with username or email (the earlier version did this).

## 2026-12-15 — User emails and the users collection are never public
**Why:** Emails are personal data; a public collection lets anyone download every student's email.
**Not chosen:** Public profiles collection with emails in it.

## 2026-12-15 — Usernames are reserved in usernames/{lowercase-username} holding only { uid }
**Why:** Document IDs are unique, so the rules can guarantee no duplicates. Lowercase keys make "Alice" and "alice" the same name. Holding only the uid keeps it safe to read.
**Not chosen:** Querying users by username (needs a public, listable collection and can't prevent duplicates).

## 2026-12-15 — Friendly error messages, never raw Firebase error.message
**Why:** Raw messages confuse users and reveal how the app works.
**Not chosen:** Showing Firebase's messages directly.

## 2026-12-15 — No secrets in VITE_ variables
**Why:** Vite copies every VITE_ variable into the code sent to the browser, where anyone can read it.
**Not chosen:** Keeping server keys in .env with a VITE_ prefix.

## 2026-12-15 — Firestore rules live in firestore.rules, deny by default, with tests
**Why:** Rules are the only real protection (the browser can be bypassed). Keeping them in the repo means they're reviewed, versioned, and tested.
**Not chosen:** Editing rules only in the Firebase console.

## 2026-12-15 — Anyone can look up a single usernames/{name} document
**Why:** Signup checks whether a name is taken before the account exists, while the person is signed out. The document holds only a random uid. Listing all usernames stays blocked.
**Not chosen:** Signed-in only, which would mean creating the account first and deleting it if the name is taken.

## 2026-12-15 — Profile and username are written together in one batch, enforced by the rules
**Why:** A batch is all-or-nothing, and the rules (via getAfter) refuse either document without the other, so there's never a profile without a username or the reverse. If the batch fails, the new auth account is deleted.
**Not chosen:** Two separate writes (can leave half-made accounts); a Cloud Function (needs a paid plan and more setup).

## 2026-12-15 — Users docs store { username, createdAt } only; no email
**Why:** Firebase Auth already stores the email privately; copying it into Firestore just creates another place it could leak.
**Not chosen:** Keeping email in users/{uid} as the earlier version did.

## 2026-12-16 — Log real Firebase errors to the console in development only
**Why:** Friendly messages hid the real cause of a signup failure (rules not published). Logging under `import.meta.env.DEV` shows the cause while building, and Vite leaves it out of the published app.
**Not chosen:** No logging (slower debugging); logging in production too (shows internal details to anyone).

## 2026-12-16 — Show-password eye button, starting hidden
**Why:** Fewer typos, especially on phones; hidden by default in case someone is looking over the user's shoulder. On Signup one toggle reveals both fields so they can be compared.
**Not chosen:** A single "Show password" checkbox (works, but looks dated); no toggle.

