// Decides where a person has to go before they can use the app's private
// pages. Every route guard uses this one function, so the order of the checks
// lives in exactly one place:
//   1. signed out          → /Login
//   2. email not verified  → /verify-email
//   3. no profile yet      → /choose-username
//   4. all set             → null (show the page they asked for)
//
// These checks only decide which page to SHOW. They don't protect data: a
// person can skip them with the browser dev tools. firestore.rules has to
// protect anything that only verified users should be able to touch.

// Google has already confirmed that a Google account's email belongs to its
// owner, so Google users don't need our verification email. Checking the
// provider explicitly (not just emailVerified) records that decision in code.
export function isVerified(user) {
  return user.emailVerified || user.providerData.some((p) => p.providerId === 'google.com')
}

// Takes the values from useAuth(). `verified` comes from there (not from
// isVerified(user) again) because it's the value that updates after
// refreshUser() re-checks the user with Firebase.
// Returns 'loading' while a signed-in user's profile is still being fetched.
export function nextStep({ user, verified, profile }) {
  if (!user) return '/Login'
  if (!verified) return '/verify-email'
  if (profile === undefined) return 'loading'
  if (!profile) return '/choose-username'
  return null
}
