# TheRecRoom — project rules

## About the project
- Vite + React (JavaScript) PWA for on-campus college students. Firebase Auth + Firestore.
- This is my first project. I'm learning as we build, so teaching matters as much as working code.

## Decisions already made (don't change these without asking me)
- Login is email + password only. Usernames are unique display names, never used to log in.
- Never make user emails or the users collection publicly readable.
- Usernames are reserved in usernames/{lowercase-username}, holding only { uid }.
- Show friendly error messages, never raw Firebase error.message.
- No secrets in VITE_ variables (Vite puts them in the browser).
- Firestore rules live in firestore.rules in the repo, deny by default, with tests.

## How to work with me
- One feature at a time. Before coding, give a short plan: what you'll change and why.
- After coding, list every file you created or changed as a clickable link, with one line
  on what changed in each. Show the important parts of the changes.
- Explain the reasoning behind each decision in plain language: the problem it solves,
  what could go wrong without it, and any trade-off. Define new terms the first time.
- End with "How to test it": steps I can follow in the browser to check it works.
- End with "Concepts to know": 2–4 key ideas from this change, one or two sentences each.
- If there's a real choice to make (security, data design, user experience), stop and
  ask me, explaining the options, instead of picking for me.

## Code comments
- Comment like a good developer: explain WHY, not WHAT. The code shows what it does;
  comments explain the reason, the risk avoided, or anything surprising.
- Add a short comment at the top of each file explaining its job in the app.
- Comment every security rule and every security-related check: what it protects.
- Don't comment obvious lines (no "// set the username" above setUsername).

## Changelog and decisions
- Keep CHANGELOG.md in "Keep a Changelog" format. After each feature, add a short entry
  under "Unreleased" (Added / Changed / Fixed / Security), written for users, not developers.
- Keep DECISIONS.md. When we make a design or security decision, add an entry:
  date, the decision, why, and what we didn't choose. Keep each entry to a few lines.
- Start DECISIONS.md with the decisions already listed in this file.
- Write clear commit messages: a short summary line, then a sentence on why.
