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

## 2026-12-16 — Any email can sign up, for now
**Why:** Simpler while building and testing. A school-only restriction can be added later and enforced in the rules.
**Not chosen:** Limiting signup to the school's email domain.

## 2026-12-16 — Google users choose their own username on first sign-in
**Why:** Same checks and race protection as Signup, and the name is one the person actually wants. They can't use the app until they pick one.
**Not chosen:** Auto-generating a username from their Google name (changing it later safely would need extra work).

## 2026-12-16 — Build the signed-in-user foundation before Google sign-in
**Why:** Google sign-in needs to know who's signed in and whether they have a profile yet. Two smaller features are easier to learn from and test.
**Not chosen:** Building both in one feature.

## 2026-12-16 — Require a verified email before using the app
**Why:** Proves the person owns the email, so nobody can sign up with someone else's address (or a fake one) and use the app as them. Matters more once students post and message each other. Doing it now means no unverified accounts pile up that we'd have to deal with later.
**How:** Guards check, in order: signed out → /Login, email/password user not verified → /verify-email, no profile → /choose-username, else show the page. Google accounts count as verified (Google already confirmed the email). Guards only decide what's shown; future collections must also check `request.auth.token.email_verified` in firestore.rules. The profile and username are still saved at signup, before verifying, so the name is reserved straight away.
**Not chosen:** Letting unverified users in for now (less friction while testing, but weaker and harder to switch on later).

## 2026-12-16 — Test locally with the Firebase emulators under a demo project
**Why:** `npm run emulators` + `npm run dev:emulators` gives fake Auth and Firestore with verification links shown in the terminal, so testing never creates real accounts or sends real emails. The "demo-" project ID can't reach real Firebase, even by mistake.
**Not chosen:** Testing only against the real project with Gmail plus-addresses (still fine for a final check).

## 2026-12-16 — Forgot Password shows the same message whether or not an account exists
**Why:** A different message for unknown emails would let anyone test a list of emails to see which students use the app (account enumeration). Firebase's email enumeration protection is on for the project too, so the server doesn't reveal it either.
**Not chosen:** "No account with that email" (friendlier for typos, but leaks who has signed up). Known gap: Signup still says "email already in use"; hiding that would need a different signup flow.

## 2026-12-16 — "Remember me" starts checked; unticked means session-only sign-in
**Why:** Most students sign in on their own phone, where logging in every time is annoying. Unticked uses Firebase session persistence, so on a shared computer closing the tab signs you out; a hint under the box reminds people. Signup always remembers (people sign up on their own device).
**Not chosen:** Unchecked by default (safer in labs, but phone users would keep getting logged out); remembering the last choice per device (extra complexity for little gain).

## 2026-12-26 — Three test layers; browser tests wait until the Games screens exist
**Why:** `npm test` (unit: plain functions, no Firebase), `npm run test:rules` (security rules on the emulator), `npm run test:integration` (real Firebase SDK against the Auth + Firestore emulators, doing what our pages do). Playwright browser tests come after the Games screens are built, so they're written once against pages that won't change much.
**Not chosen:** Calling the Firebase-calling tests "e2e" (they don't click through pages); adding Playwright now (the screens are still changing).

## 2026-12-26 — Games data model: games/{gameId} with a players subcollection
**Why:** Each game is its own document so it can be listed and queried. Players are a subcollection (one doc per student, ID = their uid) so each student writes only their own record, rules can check "you can only add yourself", and joining never rewrites a shared list. Activities are stored as fixed IDs (`ping_pong`), with labels kept in `src/games/gameModel.js`.
**Not chosen:** A `players` array on the game (anyone joining would rewrite the whole game doc, rules can't easily check who was added, and concurrent joins clash); top-level `players` collection (no benefit yet).

## 2026-12-26 — Store hostUsername (and each player's username) as a copy, verified by the rules
**Why:** The games list can show "hosted by Skater_1" without reading every host's profile, and users/{uid} stays private. The rules check the copy matches the real profile. Usernames can't change yet; if that's added, copies will need updating.
**Not chosen:** Looking up each username from users/{uid} when showing a game (more reads, and it would require profiles to be readable by others).

## 2026-12-26 — maxPlayers enforced with a playerCount field
**Why:** Rules can't count documents in a subcollection. Joining/leaving changes playerCount by exactly 1 in the same batch as the player record, and the rules check it stays within maxPlayers. Races for the last spot are safe: the second batch sees the full count and is refused.
**Not chosen:** Checking only in the screens (anyone could over-fill a game); a Cloud Function (paid plan, more setup).

## 2026-12-26 — Host is player #1; games are cancelled, never deleted; up to 14 days ahead
**Why:** A 4-player game hosted by someone who's playing has 3 spots, which matches how students think about it. The host can't leave, only cancel. Cancelling sets status to 'cancelled' so people who joined see what happened, and the players subcollection is never orphaned. 14 days covers this week and next without clutter.
**Not chosen:** Host as organizer only; deleting games (players' records would be left behind, and games would just vanish); 7 or 30 days, or no limit.

## 2026-12-26 — Game rules require a verified email AND a profile
**Why:** The email_verified flag comes from the sign-in token, which can't be faked from the browser, and requiring a profile keeps out accounts that never finished signup.
**Not chosen:** Signed in only (unverified or half-made accounts could read and post).

## 2026-12-27 — Cancelled games stay listed until their start time; hosts can remove one only if nobody else joined
**Why:** People who joined need to see that the game is off. Removing sets status to 'removed' instead of deleting, so player records aren't orphaned. The rules enforce both the order (cancel first) and "host is the only player". Can be loosened once players get cancellation notices.
**Not chosen:** Hiding cancelled games straight away (players might still show up); letting hosts remove any cancelled game; really deleting the document.

## 2026-12-27 — Games stay listed for one hour after they start, marked "Started · come watch"
**Why:** Newcomers can find a game to watch and meet people before joining one. Joining still closes at the start time.
**Not chosen:** Dropping games from the list at their start time.

## 2026-12-27 — Live listeners for the games list and details; a one-time read for the edit form
**Why:** Other people change spots and players while you're looking, so those screens must stay current. The edit form needs starting values once, and live updates could overwrite what the host is typing.
**Not chosen:** One-time reads with a refresh button (spots go stale); listeners everywhere.

## 2026-12-27 — Game changes use transactions, not batches
**Why:** A transaction reads the latest game first, so we can say why something failed ("someone took the last spot"). It also fails when offline; a batch would wait and could join someone to a game much later.
**Not chosen:** Batches with increment() (simpler and work offline, but give vague errors and delayed joins).

## 2026-12-27 — Next: "Watch" button, then in-app notices
**Why:** Smaller steps are easier to test and learn from. In-app notices (e.g. "Pool was cancelled") need no server.
**Not chosen:** Building Watch with these screens; phone push notifications first (need Cloud Functions on the paid plan). Per-game chat is a later idea that also needs reporting and moderation.

## 2026-12-31 — Bright orange theme with near-black text, set in one place
**Why:** Bright orange (#ff7a1a) stands out, but white text on it is hard to read (2.6:1; the standard is 4.5:1), so text on it is near-black and orange text on white uses a darker shade. All colours are CSS variables in `src/index.css`.
**Not chosen:** Burnt orange with white text (calmer, and closer to the red used for Cancel).

## 2026-12-31 — Subtle movement only, off when the device asks for reduced motion
**Why:** Small reactions make taps feel responsive without slowing down people who open the app many times a day. No animation library needed.
**Not chosen:** Confetti and bouncing icons (tiring over time, and harder to keep smooth on older phones).
