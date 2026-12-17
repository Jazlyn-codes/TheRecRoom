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
